/**
 * Track-order lookup via Shopify Admin GraphQL.
 *
 * Shared by api/track-order.js (Vercel) and the Vite dev middleware.
 * Auth/env: see server/shopify-admin.shared.js (SHOPIFY_STORE_DOMAIN + Admin token or client credentials).
 *
 * NOTE: Admin `orders` only returns the last 60 days unless the app has the
 * `read_all_orders` scope. Add it in the Shopify app config for older orders.
 */

import {
  adminGraphQL,
  getShopifyAdminAccessToken,
  readShopifyConfig,
} from './shopify-admin.shared.js'
import { STAGE_STATUS, getProgress } from './order-progress.shared.js'

const ORDER_NUMBER_RE = /^[A-Za-z0-9-]{1,24}$/
const EMAIL_RE = /^[^\s"'\\:()<>,;]{1,64}@[^\s"'\\:()<>,;@]{1,255}$/

const ORDER_QUERY = `
  query TrackOrder($search: String!) {
    orders(first: 1, query: $search) {
      edges {
        node {
          name
          email
          createdAt
          cancelledAt
          displayFulfillmentStatus
          displayFinancialStatus
          currentTotalPriceSet {
            shopMoney { amount currencyCode }
            presentmentMoney { amount currencyCode }
          }
          currentSubtotalPriceSet {
            shopMoney { amount currencyCode }
            presentmentMoney { amount currencyCode }
          }
          totalShippingPriceSet {
            shopMoney { amount currencyCode }
            presentmentMoney { amount currencyCode }
          }
          currentTotalTaxSet {
            shopMoney { amount currencyCode }
            presentmentMoney { amount currencyCode }
          }
          currentTotalDiscountsSet {
            shopMoney { amount currencyCode }
            presentmentMoney { amount currencyCode }
          }
          lineItems(first: 20) {
            edges {
              node {
                title
                variantTitle
                quantity
                originalUnitPriceSet {
                  shopMoney { amount currencyCode }
                  presentmentMoney { amount currencyCode }
                }
                image { url altText }
              }
            }
          }
          shippingAddress {
            name
            address1
            address2
            city
            province
            zip
            country
          }
          fulfillments(first: 10) {
            status
            displayStatus
            createdAt
            inTransitAt
            estimatedDeliveryAt
            deliveredAt
            trackingInfo { number url company }
            events(first: 20) {
              edges { node { status happenedAt message } }
            }
          }
        }
      }
    }
  }
`

function formatDate(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

const DELIVERED_STATUSES = new Set(['DELIVERED', 'PICKED_UP'])

/** Fulfillments that still count: cancelled ones (e.g. voided labels) must not drive status. */
function activeFulfillments(order) {
  const list = Array.isArray(order.fulfillments) ? order.fulfillments : []
  return list.filter((f) => f.status !== 'CANCELLED' && f.displayStatus !== 'CANCELED')
}

/**
 * Derive a customer-facing status from the order + its fulfillments.
 * Returns the display label and a stable `stage` for clients to key off:
 * processing | shipped | out_for_delivery | delivered | cancelled | refunded
 */
export function deriveStatusDetail(order) {
  if (order.cancelledAt) return { status: 'Cancelled', stage: 'cancelled' }
  if (order.displayFinancialStatus === 'REFUNDED') return { status: 'Refunded', stage: 'refunded' }

  const fulfillments = activeFulfillments(order)
  const display = fulfillments.map((f) => f.displayStatus)
  const partial = order.displayFulfillmentStatus === 'PARTIALLY_FULFILLED'

  // Exceptions first: the customer should know when something went wrong.
  if (display.includes('ATTEMPTED_DELIVERY')) return { status: 'Delivery Attempted', stage: 'out_for_delivery' }
  if (display.includes('FAILURE') || display.includes('NOT_DELIVERED')) {
    return { status: 'Delivery Issue', stage: 'shipped' }
  }

  const allDelivered = fulfillments.length > 0 && display.every((s) => DELIVERED_STATUSES.has(s))
  if (allDelivered) {
    // Some parcels arrived but part of the order has not shipped yet.
    return partial ? { status: 'Partially Shipped', stage: 'shipped' } : { status: 'Delivered', stage: 'delivered' }
  }
  if (display.includes('OUT_FOR_DELIVERY')) return { status: 'Out for Delivery', stage: 'out_for_delivery' }
  if (display.includes('READY_FOR_PICKUP')) return { status: 'Ready for Pickup', stage: 'out_for_delivery' }
  if (display.includes('DELAYED')) return { status: 'Delayed', stage: 'shipped' }
  if (partial) return { status: 'Partially Shipped', stage: 'shipped' }

  // FULFILLED only means a label exists or goods left the warehouse.
  if (fulfillments.length > 0 || order.displayFulfillmentStatus === 'FULFILLED') {
    return { status: 'Shipped', stage: 'shipped' }
  }
  return { status: 'Processing', stage: 'processing' }
}

export function deriveStatus(order) {
  return deriveStatusDetail(order).status
}

function deriveEstimate(status, order) {
  if (status === 'Delivered') return 'Delivered'
  if (status === 'Cancelled' || status === 'Refunded') return status
  const estimates = activeFulfillments(order)
    .map((f) => f.estimatedDeliveryAt)
    .filter(Boolean)
    .sort()
  if (estimates.length) return formatDate(estimates[estimates.length - 1]) || 'Updates coming soon'
  return status === 'Processing' ? 'Provided once your order ships' : 'Updates coming soon'
}

/**
 * @param {unknown} body parsed JSON body
 * @param {(name: string) => string | undefined} getEnv
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleTrackOrderRequest(body, getEnv) {
  const input = body && typeof body === 'object' ? body : {}
  const orderNumber = String(input.orderNumber ?? '').replace(/#/g, '').trim()
  const email = String(input.email ?? '').trim().toLowerCase()

  if (!orderNumber || !email) {
    return { status: 400, body: { error: 'Order number and email are required.' } }
  }
  if (!ORDER_NUMBER_RE.test(orderNumber) || !EMAIL_RE.test(email)) {
    return { status: 400, body: { error: 'Please enter a valid order number and email address.' } }
  }

  const config = readShopifyConfig((name) => getEnv(name)?.trim?.() || '')
  if (!config.shopDomain) {
    console.error('Missing SHOPIFY_STORE_DOMAIN')
    return { status: 500, body: { error: 'Server configuration error.' } }
  }

  let accessToken
  try {
    accessToken = await getShopifyAdminAccessToken(config)
  } catch {
    return { status: 500, body: { error: 'Server configuration error.' } }
  }
  if (!accessToken) {
    console.error('Missing Shopify auth: set SHOPIFY_ADMIN_ACCESS_TOKEN or SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET')
    return { status: 500, body: { error: 'Server configuration error.' } }
  }

  try {
    // Both values are validated above to contain no quotes/whitespace, and are quoted here.
    const search = `name:"#${orderNumber}" email:"${email}"`
    const data = await adminGraphQL({
      shopDomain: config.shopDomain,
      accessToken,
      query: ORDER_QUERY,
      variables: { search },
    })

    // Optional fields (e.g. images) can be access-denied without invalidating the order data.
    // Only fail hard when the order itself didn't come back or an error isn't an ACCESS_DENIED.
    if (data.errors) {
      console.error('Shopify API Errors:', JSON.stringify(data.errors))
      const onlyAccessDenied = data.errors.every((e) => e?.extensions?.code === 'ACCESS_DENIED')
      if (!data.data?.orders || !onlyAccessDenied) {
        return { status: 500, body: { error: 'Failed to fetch order.' } }
      }
    }

    const order = data.data?.orders?.edges?.[0]?.node
    // Defence in depth: never return an order whose email doesn't match exactly.
    if (!order || String(order.email || '').trim().toLowerCase() !== email) {
      return { status: 404, body: { error: 'Order not found. Please check your details.' } }
    }

    let { status, stage } = deriveStatusDetail(order)

    // Manual progress set from the admin app wins over Shopify's fulfillment data,
    // except for cancelled/refunded orders. Fails soft: no override if Supabase is unavailable.
    let manualEstimate = null
    let manualNotes = null
    if (stage !== 'cancelled' && stage !== 'refunded') {
      const manual = await getProgress(getEnv, order.name)
      if (manual && STAGE_STATUS[manual.stage]) {
        stage = manual.stage
        status = STAGE_STATUS[manual.stage]
        manualEstimate = manual.estimated_delivery || null
        manualNotes = manual.notes && typeof manual.notes === 'object' ? manual.notes : null
      }
    }
    // Status is derived above from the full data; strip carrier/tracking before it leaves the server
    // so it can't be read from the network tab. Remove this to expose tracking again.
    const publicOrder = {
      ...order,
      fulfillments: (order.fulfillments || []).map(({ trackingInfo, events, ...rest }) => rest),
    }
    return {
      status: 200,
      body: {
        orderNumber: order.name,
        email: order.email,
        status,
        stage,
        notes: manualNotes || {},
        estimatedDelivery: stage === 'delivered' ? 'Delivered' : manualEstimate || deriveEstimate(status, order),
        rawData: publicOrder,
      },
    }
  } catch (error) {
    console.error('Server Error:', error)
    return { status: 500, body: { error: 'Internal server error.' } }
  }
}
