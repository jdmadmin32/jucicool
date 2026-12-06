-- ============================================================================
-- Migration: Add Qty Per Case, MRP Per Piece, and Box Rate columns to products
-- Run in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS qty_per_case INTEGER,
  ADD COLUMN IF NOT EXISTS mrp_per_piece NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS box_rate NUMERIC(10, 2);

COMMIT;
