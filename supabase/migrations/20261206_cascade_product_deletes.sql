-- ============================================================================
-- Migration: Allow deleting products & bulk enquiries by cascading child items
-- Fixes:
--   "Unable to delete rows as one of them is currently referenced by a
--    foreign key constraint from the table retail_order_items
--    DETAIL: Key (id)=(...) is still referenced from table retail_order_items."
--
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

BEGIN;

-- 1. retail_order_items -> products(id)
ALTER TABLE public.retail_order_items
  DROP CONSTRAINT IF EXISTS retail_order_items_product_id_fkey;

ALTER TABLE public.retail_order_items
  ADD CONSTRAINT retail_order_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

-- 2. bulk_enquiry_items -> products(id)
ALTER TABLE public.bulk_enquiry_items
  DROP CONSTRAINT IF EXISTS bulk_enquiry_items_product_id_fkey;

ALTER TABLE public.bulk_enquiry_items
  ADD CONSTRAINT bulk_enquiry_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

-- 3. quotation_items -> products(id)
ALTER TABLE public.quotation_items
  DROP CONSTRAINT IF EXISTS quotation_items_product_id_fkey;

ALTER TABLE public.quotation_items
  ADD CONSTRAINT quotation_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

-- 4. wholesale_order_items -> products(id)
ALTER TABLE public.wholesale_order_items
  DROP CONSTRAINT IF EXISTS wholesale_order_items_product_id_fkey;

ALTER TABLE public.wholesale_order_items
  ADD CONSTRAINT wholesale_order_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

-- 5. quotations -> bulk_enquiries(id)
ALTER TABLE public.quotations
  DROP CONSTRAINT IF EXISTS quotations_enquiry_id_fkey;

ALTER TABLE public.quotations
  ADD CONSTRAINT quotations_enquiry_id_fkey
  FOREIGN KEY (enquiry_id) REFERENCES public.bulk_enquiries(id) ON DELETE CASCADE;

COMMIT;
