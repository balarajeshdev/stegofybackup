/*
  # QR Code Scan Analytics Tracking

  1. New Tables
    - `qr_code_scans`
      - `id` (uuid, primary key) - Unique scan event ID
      - `qr_code_id` (uuid, foreign key) - Links to qr_codes table
      - `scanned_at` (timestamptz) - Timestamp of scan event
      - `session_id` (text) - Browser session identifier for tracking unique scanners
      - `ip_address` (inet) - IP address (privacy-limited, can be anonymized)
      - `device_id` (text) - Device fingerprint or identifier
      - `user_agent` (text) - Browser/device user agent string
      - `referrer` (text) - HTTP referrer URL
      - `country` (text) - Geographic country (optional)
      - `city` (text) - Geographic city (optional)
      - `is_first_scan` (boolean) - Whether this is user's first scan of this QR
      - `mobile_number` (text) - Mobile number (for future stage, nullable)
      
  2. Indexes
    - Index on qr_code_id for fast lookups
    - Index on scanned_at for time-based queries
    - Index on session_id for unique scanner counts
    - Composite index on (qr_code_id, session_id) for repeat scan analysis
    
  3. Security
    - Enable RLS on qr_code_scans table
    - Authenticated users can view all scan data (simplified for MVP)
    - Anonymous users can create scan records (needed for tracking)
    - All users can read scan analytics

  4. Performance
    - Partitioning considerations for large datasets (future)
    - Indexes optimized for common analytics queries
*/

-- Create qr_code_scans table
CREATE TABLE IF NOT EXISTS qr_code_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id uuid NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
  scanned_at timestamptz DEFAULT now(),
  session_id text,
  ip_address inet,
  device_id text,
  user_agent text,
  referrer text,
  country text,
  city text,
  is_first_scan boolean DEFAULT false,
  mobile_number text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_code_id ON qr_code_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_scanned_at ON qr_code_scans(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_session_id ON qr_code_scans(session_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_session ON qr_code_scans(qr_code_id, session_id);

-- Enable Row Level Security
ALTER TABLE qr_code_scans ENABLE ROW LEVEL SECURITY;

-- Policy: Allow anonymous users to insert scan records (needed for tracking)
CREATE POLICY "Allow anonymous scan tracking"
  ON qr_code_scans
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Policy: Allow authenticated users to insert scan records
CREATE POLICY "Allow authenticated scan tracking"
  ON qr_code_scans
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Allow authenticated users to view all scans (simplified for MVP)
CREATE POLICY "Authenticated users can view scans"
  ON qr_code_scans
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Allow anonymous users to view scans (for public analytics)
CREATE POLICY "Allow anonymous to view scans"
  ON qr_code_scans
  FOR SELECT
  TO anon
  USING (true);

-- Create function to get QR analytics summary
CREATE OR REPLACE FUNCTION get_qr_analytics(p_qr_code_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result jsonb;
  v_total_scans bigint;
  v_unique_scanners bigint;
  v_first_time_scans bigint;
  v_repeat_scans bigint;
  v_scan_frequency numeric;
BEGIN
  -- Total scans
  SELECT COUNT(*)
  INTO v_total_scans
  FROM qr_code_scans
  WHERE qr_code_id = p_qr_code_id;

  -- Unique scanners (distinct session_ids)
  SELECT COUNT(DISTINCT session_id)
  INTO v_unique_scanners
  FROM qr_code_scans
  WHERE qr_code_id = p_qr_code_id
  AND session_id IS NOT NULL;

  -- First-time scans
  SELECT COUNT(*)
  INTO v_first_time_scans
  FROM qr_code_scans
  WHERE qr_code_id = p_qr_code_id
  AND is_first_scan = true;

  -- Repeat scans
  v_repeat_scans := v_total_scans - v_first_time_scans;

  -- Scan frequency (average scans per unique user)
  IF v_unique_scanners > 0 THEN
    v_scan_frequency := ROUND(v_total_scans::numeric / v_unique_scanners::numeric, 2);
  ELSE
    v_scan_frequency := 0;
  END IF;

  -- Build result JSON
  v_result := jsonb_build_object(
    'total_scans', v_total_scans,
    'unique_scanners', v_unique_scanners,
    'first_time_scans', v_first_time_scans,
    'repeat_scans', v_repeat_scans,
    'scan_frequency', v_scan_frequency,
    'frequency_bucket', 
      CASE 
        WHEN v_scan_frequency <= 1.0 THEN 'one-time'
        WHEN v_scan_frequency <= 2.0 THEN 'low-repeat'
        WHEN v_scan_frequency <= 3.5 THEN 'medium-repeat'
        ELSE 'high-repeat'
      END
  );

  RETURN v_result;
END;
$$;

-- Create function to track a scan event
CREATE OR REPLACE FUNCTION track_qr_scan(
  p_qr_code_id uuid,
  p_session_id text,
  p_ip_address inet DEFAULT NULL,
  p_device_id text DEFAULT NULL,
  p_user_agent text DEFAULT NULL,
  p_referrer text DEFAULT NULL,
  p_country text DEFAULT NULL,
  p_city text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_scan_id uuid;
  v_is_first_scan boolean;
  v_existing_scans bigint;
BEGIN
  -- Check if this session has scanned this QR before
  SELECT COUNT(*)
  INTO v_existing_scans
  FROM qr_code_scans
  WHERE qr_code_id = p_qr_code_id
  AND session_id = p_session_id;

  -- Mark as first scan if no previous scans from this session
  v_is_first_scan := (v_existing_scans = 0);

  -- Insert scan record
  INSERT INTO qr_code_scans (
    qr_code_id,
    session_id,
    ip_address,
    device_id,
    user_agent,
    referrer,
    country,
    city,
    is_first_scan
  ) VALUES (
    p_qr_code_id,
    p_session_id,
    p_ip_address,
    p_device_id,
    p_user_agent,
    p_referrer,
    p_country,
    p_city,
    v_is_first_scan
  )
  RETURNING id INTO v_scan_id;

  -- Also increment the legacy total_scans counter
  UPDATE qr_codes
  SET total_scans = total_scans + 1
  WHERE id = p_qr_code_id;

  RETURN v_scan_id;
END;
$$;

-- Create function to get scan timeline data
CREATE OR REPLACE FUNCTION get_qr_scan_timeline(
  p_qr_code_id uuid,
  p_days integer DEFAULT 30
)
RETURNS TABLE (
  scan_date date,
  total_scans bigint,
  first_time_scans bigint,
  repeat_scans bigint,
  unique_scanners bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    DATE(scanned_at) as scan_date,
    COUNT(*) as total_scans,
    COUNT(*) FILTER (WHERE is_first_scan = true) as first_time_scans,
    COUNT(*) FILTER (WHERE is_first_scan = false) as repeat_scans,
    COUNT(DISTINCT session_id) as unique_scanners
  FROM qr_code_scans
  WHERE qr_code_id = p_qr_code_id
  AND scanned_at >= CURRENT_DATE - p_days
  GROUP BY DATE(scanned_at)
  ORDER BY scan_date DESC;
END;
$$;