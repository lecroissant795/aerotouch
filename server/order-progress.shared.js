/**
 * Manual shipping-progress overrides, stored in Supabase (table: order_shipping_progress).
 * Written by the admin app, read by /api/track-order. All reads fail soft (return null/empty)
 * so a Supabase problem never breaks customer order tracking.
 *
 * Migration: utils/supabase/migrations/20261218_order_shipping_progress.sql
 */

import { createClient } from '@supabase/supabase-js'

const TABLE = 'order_shipping_progress'
export const NOTE_MAX_LENGTH = 140

/** Stages an admin can set. Same values as the `stage` returned by /api/track-order. */
export const PROGRESS_STAGES = ['processing', 'shipped', 'out_for_delivery', 'delivered']

/** Status label sent to the customer page for each manual stage. */
export const STAGE_STATUS = {
  processing: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
}

function getClient(getEnv) {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL')
  const key = getEnv('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export function isProgressStorageConfigured(getEnv) {
  return Boolean(getClient(getEnv))
}

/** @returns {Promise<{ order_name: string, stage: string, estimated_delivery: string|null, updated_at: string } | null>} */
export async function getProgress(getEnv, orderName) {
  const client = getClient(getEnv)
  if (!client || !orderName) return null
  const { data, error } = await client.from(TABLE).select('*').eq('order_name', orderName).maybeSingle()
  if (error) {
    console.error('order_shipping_progress select error:', error.message)
    return null
  }
  return data || null
}

/** @returns {Promise<Map<string, object>>} keyed by order_name */
export async function getProgressMany(getEnv, orderNames) {
  const result = new Map()
  const client = getClient(getEnv)
  if (!client || !orderNames.length) return result
  const { data, error } = await client.from(TABLE).select('*').in('order_name', orderNames)
  if (error) {
    console.error('order_shipping_progress list error:', error.message)
    return result
  }
  for (const row of data || []) result.set(row.order_name, row)
  return result
}

/**
 * Upsert a manual stage. `note` is the grey text shown under THIS stage on the customer timeline;
 * notes for other stages are kept, so earlier steps keep their note as the order moves forward.
 * @returns {Promise<{ ok: true, notes: Record<string, string> } | { error: string }>}
 */
export async function setProgress(getEnv, { orderName, stage, estimatedDelivery, note }) {
  const client = getClient(getEnv)
  if (!client) return { error: 'Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' }
  if (!PROGRESS_STAGES.includes(stage)) return { error: 'Invalid stage.' }

  const existing = await getProgress(getEnv, orderName)
  const notes = existing?.notes && typeof existing.notes === 'object' ? { ...existing.notes } : {}
  const trimmed = String(note ?? '').trim().slice(0, NOTE_MAX_LENGTH)
  if (trimmed) notes[stage] = trimmed
  else delete notes[stage]

  const row = {
    order_name: orderName,
    stage,
    estimated_delivery: estimatedDelivery || null,
    updated_at: new Date().toISOString(),
  }
  // Only write `notes` when there is something to store or the column exists, so saving without
  // notes still works before the notes migration has been run.
  if (Object.keys(notes).length || existing?.notes !== undefined) row.notes = notes

  const { error } = await client.from(TABLE).upsert(row, { onConflict: 'order_name' })
  if (error) {
    console.error('order_shipping_progress upsert error:', error.message)
    if (error.code === 'PGRST204' || /notes/i.test(error.message || '')) {
      return { error: 'Notes need the Supabase migration 20261225_order_shipping_progress_notes.sql.' }
    }
    return { error: 'Could not save progress.' }
  }
  return { ok: true, notes }
}

/** Remove the override so the order goes back to automatic (Shopify-derived) status. */
export async function clearProgress(getEnv, orderName) {
  const client = getClient(getEnv)
  if (!client) return { error: 'Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' }
  const { error } = await client.from(TABLE).delete().eq('order_name', orderName)
  if (error) {
    console.error('order_shipping_progress delete error:', error.message)
    return { error: 'Could not reset progress.' }
  }
  return { ok: true }
}
