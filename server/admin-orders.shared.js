/**
 * Admin API: list Shopify orders and set a manual shipping progress per order.
 *
 * Shared by api/admin-orders.js (Vercel) and the Vite dev middleware.
 * Protected by a single password (env ADMIN_PASSWORD) sent in the `x-admin-password` header.
 * Needs the same Shopify Admin credentials as track-order (read_orders) and Supabase
 * (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) for the order_shipping_progress table.
 *
 * NOTE: Shopify only returns the last 60 days of orders unless the app has `read_all_orders`.
 */

import { createHash, timingSafeEqual } from 'node:crypto'
import { adminGraphQL, getShopifyAdminAccessToken, readShopifyConfig } from './shopify-admin.shared.js'
import {
  PROGRESS_STAGES,
  clearProgress,
  getProgressMany,
  isProgressStorageConfigured,
  setProgress,
} from './order-progress.shared.js'

const PAGE_SIZE = 25
const ORDER_NAME_RE = /^#?[A-Za-z0-9-]{1,24}$/
const EMAIL_SEARCH_RE = /^[^\s"'\\:()<>,;]{1,64}@[^\s"'\\:()<>,;@]{1,255}$/
const CURSOR_RE = /^[A-Za-z0-9+/=_-]{1,500}$/

const ORDERS_QUERY = `
  query AdminOrders($first: Int!, $after: String, $search: String) {
    orders(first: $first, after: $after, sortKey: CREATED_AT, reverse: true, query: $search) {
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          name
          email
          createdAt
          cancelledAt
          displayFulfillmentStatus
          displayFinancialStatus
          currentTotalPriceSet { presentmentMoney { amount currencyCode } }
          shippingAddress { name address1 city country }
          lineItems(first: 5) { edges { node { title quantity } } }
        }
      }
    }
  }
`

function sha256(value) {
  return createHash('sha256').update(String(value)).digest()
}

/** Constant-time password check. */
function passwordMatches(provided, expected) {
  if (!provided || !expected) return false
  return timingSafeEqual(sha256(provided), sha256(expected))
}

/** Turn the admin's search box text into a Shopify order search string (or undefined for "all"). */
function buildSearch(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return undefined
  if (EMAIL_SEARCH_RE.test(text)) return `email:"${text.toLowerCase()}"`
  if (ORDER_NAME_RE.test(text)) return `name:"#${text.replace(/^#/, '')}"`
  return null // invalid -> caller returns 400
}

function toOrderRow(node, progress) {
  const total = node.currentTotalPriceSet?.presentmentMoney
  return {
    name: node.name,
    email: node.email,
    createdAt: node.createdAt,
    cancelled: Boolean(node.cancelledAt),
    fulfillmentStatus: node.displayFulfillmentStatus,
    financialStatus: node.displayFinancialStatus,
    total: total ? { amount: total.amount, currencyCode: total.currencyCode } : null,
    customerName: node.shippingAddress?.name || null,
    address1: node.shippingAddress?.address1 || null,
    city: node.shippingAddress?.city || null,
    country: node.shippingAddress?.country || null,
    items: (node.lineItems?.edges || []).map((e) => ({ title: e.node.title, quantity: e.node.quantity })),
    progress: progress
      ? {
          stage: progress.stage,
          estimatedDelivery: progress.estimated_delivery,
          notes: progress.notes && typeof progress.notes === 'object' ? progress.notes : {},
          updatedAt: progress.updated_at,
        }
      : null,
  }
}

async function listOrders(query, getEnv) {
  const search = buildSearch(query?.q)
  if (search === null) return { status: 400, body: { error: 'Search by order number or full email.' } }
  const after = query?.after ? String(query.after) : null
  if (after && !CURSOR_RE.test(after)) return { status: 400, body: { error: 'Invalid cursor.' } }

  const config = readShopifyConfig((name) => getEnv(name)?.trim?.() || '')
  if (!config.shopDomain) return { status: 500, body: { error: 'Missing SHOPIFY_STORE_DOMAIN.' } }
  let accessToken
  try {
    accessToken = await getShopifyAdminAccessToken(config)
  } catch {
    return { status: 500, body: { error: 'Could not authenticate with Shopify.' } }
  }
  if (!accessToken) return { status: 500, body: { error: 'Missing Shopify Admin credentials.' } }

  const data = await adminGraphQL({
    shopDomain: config.shopDomain,
    accessToken,
    query: ORDERS_QUERY,
    variables: { first: PAGE_SIZE, after, search },
  })
  if (data.errors || !data.data?.orders) {
    console.error('Admin orders Shopify errors:', JSON.stringify(data.errors || data))
    return { status: 500, body: { error: 'Failed to fetch orders from Shopify.' } }
  }

  const nodes = data.data.orders.edges.map((e) => e.node)
  const progressByName = await getProgressMany(getEnv, nodes.map((n) => n.name))
  return {
    status: 200,
    body: {
      orders: nodes.map((n) => toOrderRow(n, progressByName.get(n.name))),
      pageInfo: data.data.orders.pageInfo,
      progressStorage: isProgressStorageConfigured(getEnv),
    },
  }
}

async function updateProgress(body, getEnv) {
  const input = body && typeof body === 'object' ? body : {}
  const orderName = String(input.orderName ?? '').trim()
  if (!/^#[A-Za-z0-9-]{1,24}$/.test(orderName)) return { status: 400, body: { error: 'Invalid order name.' } }

  const stage = String(input.stage ?? '')
  if (stage === 'auto') {
    const result = await clearProgress(getEnv, orderName)
    return result.error ? { status: 500, body: { error: result.error } } : { status: 200, body: { ok: true, progress: null } }
  }
  if (!PROGRESS_STAGES.includes(stage)) return { status: 400, body: { error: 'Invalid stage.' } }

  const estimatedDelivery = String(input.estimatedDelivery ?? '').trim().slice(0, 80)
  const note = String(input.note ?? '')
  const result = await setProgress(getEnv, { orderName, stage, estimatedDelivery, note })
  if (result.error) return { status: 500, body: { error: result.error } }
  return {
    status: 200,
    body: { ok: true, progress: { stage, estimatedDelivery: estimatedDelivery || null, notes: result.notes } },
  }
}

/**
 * @param {{ method: string, headers: Record<string, string | undefined>, query?: object, body?: unknown }} req
 * @param {(name: string) => string | undefined} getEnv
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleAdminOrdersRequest(req, getEnv) {
  const expected = getEnv('ADMIN_PASSWORD')?.trim?.() || ''
  if (!expected) {
    return { status: 503, body: { error: 'Admin is not configured. Set ADMIN_PASSWORD on the server.' } }
  }

  const provided = req.headers?.['x-admin-password']
  if (!passwordMatches(Array.isArray(provided) ? provided[0] : provided, expected)) {
    await new Promise((resolve) => setTimeout(resolve, 400)) // slow down guessing
    return { status: 401, body: { error: 'Wrong password.' } }
  }

  try {
    if (req.method === 'GET') return await listOrders(req.query, getEnv)
    if (req.method === 'POST') return await updateProgress(req.body, getEnv)
    return { status: 405, body: { error: 'Method not allowed.' } }
  } catch (error) {
    console.error('admin-orders error:', error)
    return { status: 500, body: { error: 'Internal server error.' } }
  }
}
