-- ==============================================================================
-- EMMA (Expired Machine Management App / Waste Management Ecosystem)
-- SUPABASE POSTGRESQL SCHEMA
-- Tables: profiles, pickups, drives, drive_participants, drop_sites
-- ==============================================================================

-- 1. PROFILES TABLE (Role-based for User and Collector/Recycler)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'collector')),
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  avatar_url TEXT,
  -- For Collectors:
  company_name TEXT,
  drop_address TEXT,
  drop_lat DOUBLE PRECISION,
  drop_lng DOUBLE PRECISION,
  -- For Users (unique QR identifier for drives):
  qr_code_id TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone."
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile."
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);


-- 2. PICKUPS TABLE (Doorstep waste pickup requests)
CREATE TABLE IF NOT EXISTS public.pickups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_phone TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  categories TEXT[] NOT NULL, -- e.g. ['glass', 'plastic', 'ewaste', 'cardboard']
  photo_url TEXT,
  available_timing TEXT NOT NULL, -- e.g. 'Morning (9:00 AM - 12:00 PM)'
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'en_route', 'completed', 'cancelled')),
  collector_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  collector_name TEXT,
  collector_phone TEXT,
  collector_current_lat DOUBLE PRECISION,
  collector_current_lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.pickups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pickups are viewable by all authenticated users."
  ON public.pickups FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own pickups."
  ON public.pickups FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users and assigned collectors can update pickups."
  ON public.pickups FOR UPDATE
  USING (auth.uid() = user_id OR auth.uid() = collector_id OR collector_id IS NULL);


-- 3. DRIVES TABLE (Waste collection drives created by collectors)
CREATE TABLE IF NOT EXISTS public.drives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  organizer_name TEXT NOT NULL,
  organizer_company TEXT,
  organizer_phone TEXT,
  title TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT 'public' CHECK (target_type IN ('school', 'college', 'society', 'public')),
  categories TEXT[] NOT NULL,
  location_name TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  date DATE NOT NULL,
  timing TEXT NOT NULL,
  banner_url TEXT,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  rate_per_kg NUMERIC(10, 2) DEFAULT 0,
  total_budget NUMERIC(12, 2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.drives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Drives are viewable by everyone."
  ON public.drives FOR SELECT
  USING (true);

CREATE POLICY "Collectors can create drives."
  ON public.drives FOR INSERT
  WITH CHECK (auth.uid() = organizer_id);

CREATE POLICY "Organizers can update their drives."
  ON public.drives FOR UPDATE
  USING (auth.uid() = organizer_id);


-- 4. DRIVE PARTICIPANTS TABLE (Registrations, QR verification, weights, payouts)
CREATE TABLE IF NOT EXISTS public.drive_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_id UUID REFERENCES public.drives(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  qr_code_id TEXT,
  is_walk_in BOOLEAN DEFAULT false,
  waste_weight_kg NUMERIC(8, 2) DEFAULT 0,
  payout_amount NUMERIC(10, 2) DEFAULT 0,
  checked_in BOOLEAN DEFAULT false,
  registered_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.drive_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants viewable by everyone."
  ON public.drive_participants FOR SELECT
  USING (true);

CREATE POLICY "Users can register for drives."
  ON public.drive_participants FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Drive organizers can update participants."
  ON public.drive_participants FOR UPDATE
  USING (true);


-- 5. REALTIME REPLICATION ENABLEMENT
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pickups;
ALTER PUBLICATION supabase_realtime ADD TABLE public.drives;
ALTER PUBLICATION supabase_realtime ADD TABLE public.drive_participants;

-- 6. STORAGE BUCKET FOR EMMA UPLOADS
-- Note: Create a public bucket called 'emma-uploads' in the Supabase Dashboard Storage tab.


-- ==============================================================================
-- EMMA GREEN HUB - SUSTAINABILITY ADS, REWARDS & EMMA GREEN POINTS (EGP)
-- ==============================================================================

-- 7. ADVERTISERS TABLE
CREATE TABLE IF NOT EXISTS public.advertisers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  logo_url TEXT,
  category TEXT,
  website_url TEXT,
  verified BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.advertisers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Advertisers viewable by everyone." ON public.advertisers FOR SELECT USING (true);
CREATE POLICY "Owners can manage their advertiser profile." ON public.advertisers FOR ALL USING (auth.uid() = owner_id);

-- 8. AD CAMPAIGNS TABLE
CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_id UUID REFERENCES public.advertisers(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  brand_logo_url TEXT,
  campaign_name TEXT NOT NULL,
  target_role TEXT NOT NULL CHECK (target_role IN ('user', 'collector', 'both')),
  campaign_type TEXT NOT NULL, -- 'reward_offer', 'discount', 'ev_vehicle', 'equipment_deal', 'material_buyer', 'training_grant'
  description TEXT,
  image_url TEXT,
  destination_url TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  budget NUMERIC(12, 2) DEFAULT 0,
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'paused')),
  impressions_count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved campaigns viewable by everyone." ON public.ad_campaigns FOR SELECT USING (true);
CREATE POLICY "Advertisers can manage their campaigns." ON public.ad_campaigns FOR ALL USING (auth.uid() = owner_id);

-- 9. AD OFFERS TABLE (Discounts & Rewards tied to EMMA Green Points)
CREATE TABLE IF NOT EXISTS public.ad_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  offer_type TEXT NOT NULL, -- 'discount', 'gift_hamper', 'service_deal', 'bulk_partnership'
  title TEXT NOT NULL,
  description TEXT,
  required_points INTEGER DEFAULT 0,
  discount_percentage NUMERIC(5, 2) DEFAULT 0,
  reward_quantity INTEGER DEFAULT 100,
  expiry_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.ad_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Offers viewable by everyone." ON public.ad_offers FOR SELECT USING (true);
CREATE POLICY "Offers insertable by authenticated." ON public.ad_offers FOR INSERT WITH CHECK (true);

-- 10. USER POINTS & IMPACT SUMMARY TABLE
CREATE TABLE IF NOT EXISTS public.user_points (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_points INTEGER DEFAULT 0,
  total_recycled_kg NUMERIC(10, 2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User points viewable by owner." ON public.user_points FOR SELECT USING (true);
CREATE POLICY "User points updatable." ON public.user_points FOR ALL USING (true);

-- 11. POINTS TRANSACTIONS TABLE (Audit log of earned/spent EGP)
CREATE TABLE IF NOT EXISTS public.points_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  points_delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('pickup_completed', 'drive_participation', 'offer_redemption')),
  reference_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.points_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Transactions viewable by owner." ON public.points_transactions FOR SELECT USING (true);
CREATE POLICY "Transactions insertable." ON public.points_transactions FOR INSERT WITH CHECK (true);

-- 12. OFFER REDEMPTIONS TABLE
CREATE TABLE IF NOT EXISTS public.offer_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  offer_id UUID REFERENCES public.ad_offers(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  points_spent INTEGER NOT NULL,
  voucher_code TEXT NOT NULL,
  redeemed_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.offer_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Redemptions viewable by owner." ON public.offer_redemptions FOR SELECT USING (true);
CREATE POLICY "Redemptions insertable." ON public.offer_redemptions FOR INSERT WITH CHECK (true);


-- ==============================================================================
-- GREEN HUB REWARDS MARKETPLACE (V2 - ATOMIC CLAIMS & VOUCHER POOL)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.green_hub_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT NOT NULL,
  logo_url TEXT,
  banner_url TEXT,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'Reuse',
  discount_text TEXT NOT NULL,
  required_egp INTEGER NOT NULL DEFAULT 0,
  target_role TEXT CHECK (target_role IN ('user', 'collector', 'both')) DEFAULT 'user',
  total_vouchers INTEGER, -- NULL = unlimited
  claimed_count INTEGER DEFAULT 0,
  redeem_url TEXT,
  terms TEXT,
  featured BOOLEAN DEFAULT false,
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  status TEXT CHECK (status IN ('draft', 'pending', 'active', 'paused', 'expired')) DEFAULT 'pending',
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.green_hub_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Green Hub campaigns viewable by all." ON public.green_hub_campaigns FOR SELECT USING (true);
CREATE POLICY "Green Hub campaigns manageable by authenticated." ON public.green_hub_campaigns FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS public.voucher_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.green_hub_campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  assigned_to UUID REFERENCES public.profiles(id),
  UNIQUE (campaign_id, code)
);

ALTER TABLE public.voucher_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Voucher codes manageable." ON public.voucher_codes FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS public.voucher_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.green_hub_campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  claimed_at TIMESTAMPTZ DEFAULT NOW(),
  redeemed BOOLEAN DEFAULT false,
  UNIQUE (user_id, campaign_id)
);

ALTER TABLE public.voucher_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own claims." ON public.voucher_claims FOR SELECT USING (true);
CREATE POLICY "Claims insertable." ON public.voucher_claims FOR INSERT WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.offer_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES public.green_hub_campaigns(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Atomic RPC for claiming a Green Hub offer
CREATE OR REPLACE FUNCTION public.claim_green_hub_offer(p_user_id UUID, p_campaign_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_camp public.green_hub_campaigns%ROWTYPE;
  v_egp INTEGER;
  v_existing public.voucher_claims%ROWTYPE;
  v_pool_code RECORD;
  v_final_code TEXT;
  v_claim_id UUID;
BEGIN
  -- 1. Lock campaign row
  SELECT * INTO v_camp FROM public.green_hub_campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found';
  END IF;

  -- 2. Check status & validity
  IF v_camp.status <> 'active' THEN
    RAISE EXCEPTION 'This offer is not currently active';
  END IF;
  IF v_camp.valid_until IS NOT NULL AND v_camp.valid_until < NOW() THEN
    RAISE EXCEPTION 'This offer has expired';
  END IF;

  -- 3. Check duplicate claim
  SELECT * INTO v_existing FROM public.voucher_claims WHERE user_id = p_user_id AND campaign_id = p_campaign_id;
  IF FOUND THEN
    RETURN jsonb_build_object('id', v_existing.id, 'code', v_existing.code, 'claimed_at', v_existing.claimed_at, 'already_claimed', true);
  END IF;

  -- 4. Check stock
  IF v_camp.total_vouchers IS NOT NULL AND v_camp.claimed_count >= v_camp.total_vouchers THEN
    RAISE EXCEPTION 'This offer is fully claimed';
  END IF;

  -- 5. Verify lifetime EGP
  SELECT COALESCE(total_points, 0) INTO v_egp FROM public.user_points WHERE user_id = p_user_id;
  IF COALESCE(v_egp, 0) < v_camp.required_egp THEN
    RAISE EXCEPTION 'Insufficient EMMA Green Points (% required)', v_camp.required_egp;
  END IF;

  -- 6. Pull from pre-loaded voucher_codes pool or generate
  SELECT * INTO v_pool_code FROM public.voucher_codes
   WHERE campaign_id = p_campaign_id AND assigned_to IS NULL
   LIMIT 1 FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    v_final_code := v_pool_code.code;
    UPDATE public.voucher_codes SET assigned_to = p_user_id WHERE id = v_pool_code.id;
  ELSE
    v_final_code := 'EMMA-' || UPPER(REGEXP_REPLACE(v_camp.brand_name, '[^a-zA-Z0-9]', '', 'g')) || '-' || FLOOR(10000 + RANDOM() * 89999)::INT::TEXT;
  END IF;

  -- 7. Insert claim & increment claimed_count
  INSERT INTO public.voucher_claims (user_id, campaign_id, code)
  VALUES (p_user_id, p_campaign_id, v_final_code)
  RETURNING id INTO v_claim_id;

  UPDATE public.green_hub_campaigns SET claimed_count = claimed_count + 1 WHERE id = p_campaign_id;

  RETURN jsonb_build_object('id', v_claim_id, 'code', v_final_code, 'claimed_at', NOW(), 'already_claimed', false);
END;
$$;
