-- Add optional contact_number column to corporate_profiles
ALTER TABLE corporate_profiles
    ADD COLUMN IF NOT EXISTS contact_number VARCHAR(50);
