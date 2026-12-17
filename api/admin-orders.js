/**
 * Admin orders API (list orders + set manual shipping progress). Logic: server/admin-orders.shared.js.
 * Env: ADMIN_PASSWORD, SHOPIFY_* (see track-order), SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 */

import { handleAdminOrdersRequest } from '../server/admin-orders.shared.js'

const getProcessEnv = (name) => process.env[name]?.trim() || ''

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body.' })
    }
  }

  const result = await handleAdminOrdersRequest(
    { method: req.method, headers: req.headers, query: req.query, body },
    getProcessEnv
  )
  return res.status(result.status).json(result.body)
}
