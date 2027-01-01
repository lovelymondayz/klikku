-- Mail limits count the recent deliveries per address, whatever its upper and lower case.
CREATE INDEX IF NOT EXISTS idx_email_deliveries_address ON email_deliveries (LOWER(email), created_at);
