-- Add explicit buyer Reconcile button confirmation tracking column
ALTER TABLE reconciliations
    ADD COLUMN IF NOT EXISTS reconcile_confirmed BOOLEAN NOT NULL DEFAULT FALSE;

-- Clean up any existing payment records whose Purchase Orders do not have an explicit buyer-confirmed 4-way MATCHED reconciliation
DELETE FROM payments
WHERE requisition_id IS NULL
   OR NOT EXISTS (
       SELECT 1
       FROM reconciliations r
       WHERE r.requisition_id = payments.requisition_id
         AND r.reconcile_confirmed = TRUE
         AND UPPER(COALESCE(r.quantity_match_status, '')) = 'MATCHED'
         AND UPPER(COALESCE(r.price_match_status, '')) = 'MATCHED'
         AND UPPER(COALESCE(r.amount_match_status, '')) = 'MATCHED'
         AND UPPER(COALESCE(r.tax_match_status, '')) = 'MATCHED'
         AND UPPER(COALESCE(r.overall_result, '')) = 'MATCHED'
   );
