import { createClient } from '@supabase/supabase-js';

// Get config from localStorage or env
const getStoredConfig = () => {
  let url = localStorage.getItem('emma_supabase_url') || import.meta.env.VITE_SUPABASE_URL || '';
  if (url) {
    url = url.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
  }
  const key = (localStorage.getItem('emma_supabase_anon_key') || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const mapsKey = (localStorage.getItem('emma_google_maps_key') || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  return { url, key, mapsKey };
};

export const currentConfig = getStoredConfig();

export const isSupabaseConfigured = () => {
  const { url, key } = getStoredConfig();
  return Boolean(url && key && url.startsWith('http') && !url.includes('your-supabase-project'));
};

let supabaseInstance = null;
if (isSupabaseConfigured()) {
  try {
    const { url, key } = getStoredConfig();
    supabaseInstance = createClient(url, key);
  } catch (err) {
    console.warn('Could not initialize Supabase client:', err);
    supabaseInstance = null;
  }
}

export const supabase = supabaseInstance;

// Helper to save connection keys dynamically
export const saveApiKeys = (url, anonKey, googleMapsKey) => {
  if (url) {
    const cleanUrl = url.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
    localStorage.setItem('emma_supabase_url', cleanUrl);
  }
  if (anonKey) localStorage.setItem('emma_supabase_anon_key', anonKey.trim());
  if (googleMapsKey !== undefined) localStorage.setItem('emma_google_maps_key', googleMapsKey.trim());
  window.location.reload();
};

// ============================================================================
// DYNAMIC DATA LAYER (Syncs with Supabase if configured, or uses LocalStore)
// ============================================================================

const STORAGE_KEYS = {
  PROFILES: 'emma_db_profiles',
  PICKUPS: 'emma_db_pickups',
  DRIVES: 'emma_db_drives',
  PARTICIPANTS: 'emma_db_drive_participants',
  NOTIFICATIONS: 'emma_db_notifications',
  CURRENT_USER: 'emma_current_user',
  AD_CAMPAIGNS: 'emma_db_ad_campaigns',
  AD_OFFERS: 'emma_db_ad_offers',
  USER_POINTS: 'emma_db_user_points',
  POINTS_TRANSACTIONS: 'emma_db_points_transactions',
  OFFER_REDEMPTIONS: 'emma_db_offer_redemptions',
  GREEN_HUB_CAMPAIGNS: 'emma_db_green_hub_campaigns',
  VOUCHER_CODES: 'emma_db_voucher_codes',
  VOUCHER_CLAIMS: 'emma_db_voucher_claims',
  OFFER_REPORTS: 'emma_db_offer_reports'
};

const getStoredArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading key', key, e);
    return [];
  }
};

const setStoredArray = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving key', key, e);
  }
};

// Real storage API for uploading photos
export const uploadWastePhoto = async (file) => {
  if (isSupabaseConfigured() && supabase) {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `waste-photos/${fileName}`;

      const { data, error } = await supabase.storage
        .from('emma-uploads')
        .upload(filePath, file);

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from('emma-uploads')
          .getPublicUrl(filePath);
        return publicUrlData.publicUrl;
      }
    } catch (err) {
      console.warn('Supabase storage upload failed, falling back to local image data:', err);
    }
  }

  // Base64 fallback for immediate offline/local reliability
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
};

// Data service layer
export const EmmaService = {
  // Profiles
  async getProfile(userId) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (!error && data) return data;
    }
    const profiles = getStoredArray(STORAGE_KEYS.PROFILES);
    return profiles.find(p => p.id === userId) || null;
  },

  async updateProfile(profileData) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('profiles').upsert(profileData).select().single();
      if (!error && data) return data;
    }
    const profiles = getStoredArray(STORAGE_KEYS.PROFILES);
    const index = profiles.findIndex(p => p.id === profileData.id);
    if (index >= 0) {
      profiles[index] = { ...profiles[index], ...profileData, updated_at: new Date().toISOString() };
    } else {
      profiles.push({ ...profileData, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    }
    setStoredArray(STORAGE_KEYS.PROFILES, profiles);
    return profileData;
  },

  async getCollectorsWithDropSites() {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('profiles').select('*').eq('role', 'collector').not('drop_address', 'is', null);
      if (!error && data) return data;
    }
    const profiles = getStoredArray(STORAGE_KEYS.PROFILES);
    return profiles.filter(p => p.role === 'collector' && p.drop_address);
  },

  // Pickups
  async getPickups(filter = {}) {
    if (isSupabaseConfigured() && supabase) {
      let query = supabase.from('pickups').select('*').order('created_at', { ascending: false });
      if (filter.user_id) query = query.eq('user_id', filter.user_id);
      if (filter.collector_id) query = query.eq('collector_id', filter.collector_id);
      if (filter.status) query = query.eq('status', filter.status);
      const { data, error } = await query;
      if (!error && data) return data;
    }
    let pickups = getStoredArray(STORAGE_KEYS.PICKUPS);
    if (filter.user_id) pickups = pickups.filter(p => p.user_id === filter.user_id);
    if (filter.collector_id) pickups = pickups.filter(p => p.collector_id === filter.collector_id);
    if (filter.status) pickups = pickups.filter(p => p.status === filter.status);
    return pickups.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async getPickupById(id) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('pickups').select('*').eq('id', id).single();
      if (!error && data) return data;
    }
    const pickups = getStoredArray(STORAGE_KEYS.PICKUPS);
    return pickups.find(p => p.id === id) || null;
  },

  async createPickup(pickupData) {
    const newPickup = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'pickup_' + Date.now(),
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...pickupData
    };

    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('pickups').insert(newPickup).select().single();
      if (!error && data) return data;
    }
    const pickups = getStoredArray(STORAGE_KEYS.PICKUPS);
    pickups.unshift(newPickup);
    setStoredArray(STORAGE_KEYS.PICKUPS, pickups);
    return newPickup;
  },

  async updatePickup(id, updates) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('pickups').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select().single();
      if (!error && data) return data;
    }
    const pickups = getStoredArray(STORAGE_KEYS.PICKUPS);
    const index = pickups.findIndex(p => p.id === id);
    if (index >= 0) {
      pickups[index] = { ...pickups[index], ...updates, updated_at: new Date().toISOString() };
      setStoredArray(STORAGE_KEYS.PICKUPS, pickups);

      // Trigger notification to user if status changed or accepted
      if (updates.status && pickups[index].user_id) {
        let msg = `Your pickup status changed to ${updates.status.toUpperCase()}`;
        if (updates.status === 'accepted') {
          msg = `Pickup accepted by ${updates.collector_name || 'Collector'}!`;
        } else if (updates.status === 'en_route') {
          msg = `Collector is on the way to your doorstep! Live tracking is active.`;
        } else if (updates.status === 'completed') {
          msg = `Waste collection completed successfully. You earned EMMA Green Points!`;
          // Award server-rule EGP for completed pickup
          const cats = Array.isArray(pickups[index].categories) ? pickups[index].categories : [];
          const hasEwaste = cats.some(c => c.toLowerCase().includes('ewaste') || c.toLowerCase().includes('appliance'));
          const pointsEarned = 50 + (hasEwaste ? 30 : 0) + (cats.length * 10);
          const kgAdded = Number(pickups[index].weight_estimate_kg) || 12;
          await this.awardPoints(
            pickups[index].user_id,
            pointsEarned,
            kgAdded,
            `Completed doorstep pickup (${cats.join(', ') || 'Waste'})`,
            'pickup_completed',
            id
          );
        }
        await this.addNotification({
          user_id: pickups[index].user_id,
          pickup_id: id,
          title: 'Pickup Update',
          message: msg,
          type: 'pickup_status',
          created_at: new Date().toISOString()
        });
      }
      return pickups[index];
    }
    return null;
  },

  // Drives
  async getDrives() {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drives').select('*').order('date', { ascending: true });
      if (!error && data) return data;
    }
    const drives = getStoredArray(STORAGE_KEYS.DRIVES);
    return drives.sort((a, b) => new Date(a.date) - new Date(b.date));
  },

  async getDriveById(id) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drives').select('*').eq('id', id).single();
      if (!error && data) return data;
    }
    const drives = getStoredArray(STORAGE_KEYS.DRIVES);
    return drives.find(d => d.id === id) || null;
  },

  async createDrive(driveData) {
    const newDrive = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'drive_' + Date.now(),
      status: 'upcoming',
      created_at: new Date().toISOString(),
      ...driveData
    };

    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drives').insert(newDrive).select().single();
      if (!error && data) return data;
    }
    const drives = getStoredArray(STORAGE_KEYS.DRIVES);
    drives.unshift(newDrive);
    setStoredArray(STORAGE_KEYS.DRIVES, drives);
    return newDrive;
  },

  // Drive Participants & Weight / Payout calculation
  async getDriveParticipants(driveId) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drive_participants').select('*').eq('drive_id', driveId).order('registered_at', { ascending: false });
      if (!error && data) return data;
    }
    const participants = getStoredArray(STORAGE_KEYS.PARTICIPANTS);
    return participants.filter(p => p.drive_id === driveId);
  },

  async registerForDrive(participantData) {
    const newParticipant = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'participant_' + Date.now(),
      waste_weight_kg: 0,
      payout_amount: 0,
      checked_in: false,
      registered_at: new Date().toISOString(),
      ...participantData
    };

    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drive_participants').insert(newParticipant).select().single();
      if (!error && data) return data;
    }
    const participants = getStoredArray(STORAGE_KEYS.PARTICIPANTS);
    // Avoid double registration
    const existing = participants.find(p => p.drive_id === participantData.drive_id && (p.user_id === participantData.user_id || (participantData.phone && p.phone === participantData.phone)));
    if (existing) return existing;

    participants.unshift(newParticipant);
    setStoredArray(STORAGE_KEYS.PARTICIPANTS, participants);
    if (participantData.user_id) {
      await this.awardPoints(
        participantData.user_id,
        40,
        0,
        'Registered for sustainability waste drive',
        'drive_participation',
        `${participantData.drive_id}_${participantData.user_id}`
      );
    }
    return newParticipant;
  },

  async updateParticipantWeight(participantId, weightKg, payoutAmount = 0) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('drive_participants').update({
        waste_weight_kg: Number(weightKg),
        payout_amount: Number(payoutAmount),
        checked_in: true
      }).eq('id', participantId).select().single();
      if (!error && data) return data;
    }
    const participants = getStoredArray(STORAGE_KEYS.PARTICIPANTS);
    const index = participants.findIndex(p => p.id === participantId);
    if (index >= 0) {
      participants[index] = {
        ...participants[index],
        waste_weight_kg: Number(weightKg),
        payout_amount: Number(payoutAmount),
        checked_in: true
      };
      setStoredArray(STORAGE_KEYS.PARTICIPANTS, participants);
      return participants[index];
    }
    return null;
  },

  // Distribute lump sum pool across all drive participants by their weight
  async distributeDriveBudget(driveId, totalBudget) {
    const participants = await this.getDriveParticipants(driveId);
    const totalWeight = participants.reduce((sum, p) => sum + (Number(p.waste_weight_kg) || 0), 0);
    if (totalWeight <= 0) return { success: false, message: 'Total weight collected is 0 kg. Add contributor weights first.' };

    const updatedList = participants.map(p => {
      const weight = Number(p.waste_weight_kg) || 0;
      const share = weight > 0 ? ((weight / totalWeight) * totalBudget) : 0;
      return {
        ...p,
        payout_amount: Math.round(share * 100) / 100,
        checked_in: true
      };
    });

    if (isSupabaseConfigured() && supabase) {
      for (const p of updatedList) {
        await supabase.from('drive_participants').update({ payout_amount: p.payout_amount, checked_in: true }).eq('id', p.id);
      }
    }
    const all = getStoredArray(STORAGE_KEYS.PARTICIPANTS);
    const others = all.filter(p => p.drive_id !== driveId);
    setStoredArray(STORAGE_KEYS.PARTICIPANTS, [...updatedList, ...others]);

    return { success: true, totalWeight, distributed: totalBudget };
  },

  // Notifications
  async getNotifications(userId) {
    const notifications = getStoredArray(STORAGE_KEYS.NOTIFICATIONS);
    return notifications.filter(n => n.user_id === userId).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async addNotification(notif) {
    const notifications = getStoredArray(STORAGE_KEYS.NOTIFICATIONS);
    const newNotif = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'notif_' + Date.now(),
      read: false,
      created_at: new Date().toISOString(),
      ...notif
    };
    notifications.unshift(newNotif);
    setStoredArray(STORAGE_KEYS.NOTIFICATIONS, notifications);
    return newNotif;
  },

  // ============================================================================
  // EMMA GREEN POINTS (EGP) & IMPACT SUMMARY
  // ============================================================================
  async getUserImpactSummary(userId) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('user_points').select('*').eq('user_id', userId).single();
      if (!error && data) {
        return {
          total_points: data.total_points || 0,
          total_recycled_kg: Number(data.total_recycled_kg) || 0,
          impact_level: (data.total_points || 0) >= 500 ? 'Eco Champion' : (data.total_points || 0) >= 100 ? 'Growing' : 'Starter'
        };
      }
    }
    const allPoints = getStoredArray(STORAGE_KEYS.USER_POINTS);
    const record = allPoints.find(u => u.user_id === userId) || { total_points: 0, total_recycled_kg: 0 };
    const pts = record.total_points || 0;
    return {
      total_points: pts,
      total_recycled_kg: Number(record.total_recycled_kg) || 0,
      impact_level: pts >= 500 ? 'Eco Champion' : pts >= 100 ? 'Growing' : 'Starter'
    };
  },

  async getPointsTransactions(userId) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase
        .from('points_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    const txs = getStoredArray(STORAGE_KEYS.POINTS_TRANSACTIONS);
    return txs.filter(t => t.user_id === userId).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async awardPoints(userId, pointsDelta, recycledKgDelta = 0, reason, sourceType, referenceId) {
    if (!userId) return null;
    const txs = getStoredArray(STORAGE_KEYS.POINTS_TRANSACTIONS);
    // Idempotency check for earned rewards (allow multiple redemptions)
    if (sourceType !== 'offer_redemption' && referenceId) {
      const already = txs.find(t => t.user_id === userId && t.source_type === sourceType && t.reference_id === referenceId);
      if (already) return null;
    }

    const newTx = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'tx_' + Date.now(),
      user_id: userId,
      points_delta: pointsDelta,
      reason,
      source_type: sourceType,
      reference_id: referenceId || null,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured() && supabase) {
      await supabase.from('points_transactions').insert(newTx);
      const current = await this.getUserImpactSummary(userId);
      await supabase.from('user_points').upsert({
        user_id: userId,
        total_points: Math.max(0, current.total_points + pointsDelta),
        total_recycled_kg: Number(current.total_recycled_kg) + Number(recycledKgDelta || 0),
        updated_at: new Date().toISOString()
      });
    }

    txs.unshift(newTx);
    setStoredArray(STORAGE_KEYS.POINTS_TRANSACTIONS, txs);

    const allPoints = getStoredArray(STORAGE_KEYS.USER_POINTS);
    const idx = allPoints.findIndex(u => u.user_id === userId);
    if (idx >= 0) {
      allPoints[idx].total_points = Math.max(0, (allPoints[idx].total_points || 0) + pointsDelta);
      allPoints[idx].total_recycled_kg = Number(allPoints[idx].total_recycled_kg || 0) + Number(recycledKgDelta || 0);
      allPoints[idx].updated_at = new Date().toISOString();
    } else {
      allPoints.push({
        user_id: userId,
        total_points: Math.max(0, pointsDelta),
        total_recycled_kg: Number(recycledKgDelta || 0),
        updated_at: new Date().toISOString()
      });
    }
    setStoredArray(STORAGE_KEYS.USER_POINTS, allPoints);
    return newTx;
  },

  // ============================================================================
  // GREEN HUB - ADVERTISERS, CAMPAIGNS, OFFERS & REDEMPTIONS
  // ============================================================================
  async getAdCampaigns({ targetRole = null, ownerId = null, status = 'approved' } = {}) {
    if (isSupabaseConfigured() && supabase) {
      let query = supabase.from('ad_campaigns').select('*, ad_offers(*)').order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);
      if (ownerId) query = query.eq('owner_id', ownerId);
      const { data, error } = await query;
      if (!error && data) {
        return targetRole
          ? data.filter(c => c.target_role === targetRole || c.target_role === 'both')
          : data;
      }
    }

    let campaigns = getStoredArray(STORAGE_KEYS.AD_CAMPAIGNS);
    const offers = getStoredArray(STORAGE_KEYS.AD_OFFERS);

    if (status) campaigns = campaigns.filter(c => c.status === status);
    if (ownerId) campaigns = campaigns.filter(c => c.owner_id === ownerId);
    if (targetRole) {
      campaigns = campaigns.filter(c => c.target_role === targetRole || c.target_role === 'both');
    }

    // Filter out expired campaigns for end users (when status === 'approved' and no ownerId)
    if (status === 'approved' && !ownerId) {
      const now = new Date();
      campaigns = campaigns.filter(c => !c.end_date || new Date(c.end_date) >= now);
    }

    return campaigns
      .map(c => ({
        ...c,
        ad_offers: offers.filter(o => o.campaign_id === c.id)
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async createAdCampaign(campaignData, offerData = null) {
    const campaignId = crypto.randomUUID ? crypto.randomUUID() : 'camp_' + Date.now();
    const newCampaign = {
      id: campaignId,
      status: 'approved',
      impressions_count: 0,
      clicks_count: 0,
      created_at: new Date().toISOString(),
      ...campaignData
    };

    let newOffer = null;
    if (offerData && offerData.title) {
      newOffer = {
        id: crypto.randomUUID ? crypto.randomUUID() : 'offer_' + Date.now(),
        campaign_id: campaignId,
        created_at: new Date().toISOString(),
        ...offerData
      };
    }

    if (isSupabaseConfigured() && supabase) {
      const { data: campRes, error: campErr } = await supabase.from('ad_campaigns').insert(newCampaign).select().single();
      if (!campErr && campRes && newOffer) {
        await supabase.from('ad_offers').insert(newOffer);
      }
    }

    const campaigns = getStoredArray(STORAGE_KEYS.AD_CAMPAIGNS);
    campaigns.unshift(newCampaign);
    setStoredArray(STORAGE_KEYS.AD_CAMPAIGNS, campaigns);

    if (newOffer) {
      const offers = getStoredArray(STORAGE_KEYS.AD_OFFERS);
      offers.unshift(newOffer);
      setStoredArray(STORAGE_KEYS.AD_OFFERS, offers);
    }

    return { ...newCampaign, ad_offers: newOffer ? [newOffer] : [] };
  },

  async updateAdCampaignStatus(campaignId, status) {
    if (isSupabaseConfigured() && supabase) {
      await supabase.from('ad_campaigns').update({ status }).eq('id', campaignId);
    }
    const campaigns = getStoredArray(STORAGE_KEYS.AD_CAMPAIGNS);
    const idx = campaigns.findIndex(c => c.id === campaignId);
    if (idx >= 0) {
      campaigns[idx].status = status;
      setStoredArray(STORAGE_KEYS.AD_CAMPAIGNS, campaigns);
    }
  },

  async trackAdClick(campaignId) {
    const campaigns = getStoredArray(STORAGE_KEYS.AD_CAMPAIGNS);
    const idx = campaigns.findIndex(c => c.id === campaignId);
    if (idx >= 0) {
      campaigns[idx].clicks_count = (campaigns[idx].clicks_count || 0) + 1;
      setStoredArray(STORAGE_KEYS.AD_CAMPAIGNS, campaigns);
      if (isSupabaseConfigured() && supabase) {
        await supabase.from('ad_campaigns').update({ clicks_count: campaigns[idx].clicks_count }).eq('id', campaignId);
      }
    }
  },

  async trackAdImpressions(campaignIds = []) {
    if (!campaignIds.length) return;
    const campaigns = getStoredArray(STORAGE_KEYS.AD_CAMPAIGNS);
    let changed = false;
    campaignIds.forEach(id => {
      const idx = campaigns.findIndex(c => c.id === id);
      if (idx >= 0) {
        campaigns[idx].impressions_count = (campaigns[idx].impressions_count || 0) + 1;
        changed = true;
      }
    });
    if (changed) setStoredArray(STORAGE_KEYS.AD_CAMPAIGNS, campaigns);
  },

  async getUserRedemptions(userId) {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.from('offer_redemptions').select('*').eq('user_id', userId).order('redeemed_at', { ascending: false });
      if (!error && data) return data;
    }
    const redemptions = getStoredArray(STORAGE_KEYS.OFFER_REDEMPTIONS);
    return redemptions.filter(r => r.user_id === userId).sort((a, b) => new Date(b.redeemed_at) - new Date(a.redeemed_at));
  },

  async redeemOffer(userId, campaign, offer) {
    const summary = await this.getUserImpactSummary(userId);
    const reqPoints = Number(offer.required_points) || 0;
    if (summary.total_points < reqPoints) {
      throw new Error(`You need ${reqPoints - summary.total_points} more EMMA Green Points to unlock this offer.`);
    }

    const voucherCode = `EMMA-${(campaign.brand_name || 'ECO').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const newRedemption = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'red_' + Date.now(),
      user_id: userId,
      offer_id: offer.id,
      campaign_id: campaign.id,
      brand_name: campaign.brand_name,
      offer_title: offer.title,
      points_spent: reqPoints,
      voucher_code: voucherCode,
      redeemed_at: new Date().toISOString()
    };

    if (reqPoints > 0) {
      await this.awardPoints(
        userId,
        -reqPoints,
        0,
        `Redeemed: ${offer.title} (${campaign.brand_name})`,
        'offer_redemption',
        newRedemption.id
      );
    }

    if (isSupabaseConfigured() && supabase) {
      await supabase.from('offer_redemptions').insert({
        id: newRedemption.id,
        user_id: userId,
        offer_id: offer.id,
        campaign_id: campaign.id,
        points_spent: reqPoints,
        voucher_code: voucherCode,
        redeemed_at: newRedemption.redeemed_at
      });
    }

    const redemptions = getStoredArray(STORAGE_KEYS.OFFER_REDEMPTIONS);
    redemptions.unshift(newRedemption);
    setStoredArray(STORAGE_KEYS.OFFER_REDEMPTIONS, redemptions);
    return newRedemption;
  },

  // ============================================================================
  // GREEN HUB REWARDS MARKETPLACE V2 (LIFETIME EGP, ATOMIC CLAIMS, VOUCHER POOL)
  // ============================================================================
  async getGreenHubCampaigns({ targetRole = null, status = null, includeExpired = false } = {}) {
    if (isSupabaseConfigured() && supabase) {
      let query = supabase.from('green_hub_campaigns').select('*').order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);
      const { data, error } = await query;
      if (!error && data) {
        let list = targetRole
          ? data.filter(c => c.target_role === targetRole || c.target_role === 'both')
          : data;
        if (!includeExpired) {
          const now = new Date();
          list = list.filter(c => !c.valid_until || new Date(c.valid_until) >= now);
        }
        return list;
      }
    }

    let campaigns = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    if (!localStorage.getItem('emma_green_hub_seeded_v3')) {
      const nextMonth = new Date();
      nextMonth.setDate(nextMonth.getDate() + 45);
      const validIso = nextMonth.toISOString();

      campaigns = [
        {
          id: 'ghc_alife_bottles',
          brand_name: 'ALife Sustainable Works',
          logo_url: '',
          banner_url: '',
          title: '25% off custom reusable steel bottles',
          description: 'Replace single-use plastic with food-grade insulated steel bottles & milk containers.',
          category: 'Reuse',
          discount_text: '25% OFF',
          required_egp: 0,
          target_role: 'user',
          total_vouchers: 200,
          claimed_count: 12,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'Valid on all reusable drinkware. One claim per verified EMMA household.',
          featured: true,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'ghc_botaone_skincare',
          brand_name: 'BOTAONE',
          logo_url: '',
          banner_url: '',
          title: '15% off zero-waste clean skincare',
          description: 'Refillable botanical skincare crafted in recyclable glass packaging for EMMA recyclers.',
          category: 'Lifestyle',
          discount_text: '15% OFF',
          required_egp: 0,
          target_role: 'user',
          total_vouchers: 150,
          claimed_count: 8,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'Applicable on orders above ₹799. Valid on refillable glass range.',
          featured: false,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'ghc_brownliving_hamper',
          brand_name: 'Brown Living™',
          logo_url: '',
          banner_url: '',
          title: 'Earthly Delights Eco Gift Hamper',
          description: 'Plastic-free curated sustainable gift hamper for EMMA eco-conscious households.',
          category: 'Food',
          discount_text: 'GIFT HAMPER',
          required_egp: 0,
          target_role: 'user',
          total_vouchers: 50,
          claimed_count: 3,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'Includes bamboo cutlery, organic tea, and zero-waste essentials.',
          featured: false,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'ghc_suncraft_solar',
          brand_name: 'SunCraft Eco Energy',
          logo_url: '',
          banner_url: '',
          title: '₹1,500 off portable solar charger kit',
          description: 'Clean solar charging solution for households recycling expired electronics.',
          category: 'Energy',
          discount_text: '₹1,500 OFF',
          required_egp: 0,
          target_role: 'user',
          total_vouchers: 40,
          claimed_count: 1,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'Ideal for e-waste contributors. Redeemable online at checkout.',
          featured: false,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'ghc_euler_ev',
          brand_name: 'Euler Electric Fleet',
          logo_url: '',
          banner_url: '',
          title: '₹25,000 commercial EV three-wheeler subsidy',
          description: 'Zero-emission cargo EV discount exclusively for EMMA verified waste collectors.',
          category: 'B2B EV',
          discount_text: '₹25,000 OFF',
          required_egp: 0,
          target_role: 'collector',
          total_vouchers: null,
          claimed_count: 0,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'For registered EMMA collector agencies.',
          featured: true,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'ghc_midcity_buyers',
          brand_name: 'PostPrime® Material Buyers',
          logo_url: '',
          banner_url: '',
          title: 'Direct Bulk Polymer & E-Waste Scrap Offtake',
          description: 'Guaranteed weekly procurement contracts for sorted HDPE, aluminum, and PCB scrap.',
          category: 'Material Buyer',
          discount_text: 'B2B PARTNERSHIP',
          required_egp: 0,
          target_role: 'collector',
          total_vouchers: null,
          claimed_count: 0,
          redeem_url: 'https://ecoswapmm.com',
          terms: 'Minimum 500 kg monthly supply.',
          featured: false,
          valid_from: new Date().toISOString(),
          valid_until: validIso,
          status: 'active',
          impressions: 0,
          clicks: 0,
          created_at: new Date().toISOString()
        }
      ];
      setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, campaigns);
      localStorage.setItem('emma_green_hub_seeded_v3', 'true');
    }

    if (status) campaigns = campaigns.filter(c => c.status === status);
    if (targetRole) {
      campaigns = campaigns.filter(c => c.target_role === targetRole || c.target_role === 'both');
    }
    if (!includeExpired) {
      const now = new Date();
      campaigns = campaigns.filter(c => !c.valid_until || new Date(c.valid_until) >= now);
    }
    return campaigns.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async createGreenHubCampaign(campaignData, preloadedCodes = []) {
    const campaignId = crypto.randomUUID ? crypto.randomUUID() : 'ghc_' + Date.now();
    const newCamp = {
      id: campaignId,
      brand_name: campaignData.brand_name,
      logo_url: campaignData.logo_url || '',
      banner_url: campaignData.banner_url || '',
      title: campaignData.title,
      description: campaignData.description || '',
      category: campaignData.category || 'Reuse',
      discount_text: campaignData.discount_text,
      required_egp: Number(campaignData.required_egp) || 0,
      target_role: campaignData.target_role || 'user',
      total_vouchers: campaignData.total_vouchers ? Number(campaignData.total_vouchers) : null,
      claimed_count: 0,
      redeem_url: campaignData.redeem_url || '',
      terms: campaignData.terms || 'Valid for verified EMMA members. One claim per user.',
      featured: Boolean(campaignData.featured),
      valid_from: campaignData.valid_from || new Date().toISOString(),
      valid_until: campaignData.valid_until || null,
      status: campaignData.status || 'pending',
      impressions: 0,
      clicks: 0,
      created_at: new Date().toISOString()
    };

    const codeRows = preloadedCodes
      .map(c => c.trim())
      .filter(Boolean)
      .map(code => ({
        id: crypto.randomUUID ? crypto.randomUUID() : 'vc_' + Math.random().toString(36).slice(2),
        campaign_id: campaignId,
        code,
        assigned_to: null
      }));

    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('green_hub_campaigns').insert(newCamp);
      if (!error && codeRows.length > 0) {
        await supabase.from('voucher_codes').insert(codeRows);
      }
    }

    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    camps.unshift(newCamp);
    setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, camps);

    if (codeRows.length > 0) {
      const pool = getStoredArray(STORAGE_KEYS.VOUCHER_CODES);
      setStoredArray(STORAGE_KEYS.VOUCHER_CODES, [...codeRows, ...pool]);
    }

    return newCamp;
  },

  async updateGreenHubCampaignStatus(campaignId, status) {
    if (isSupabaseConfigured() && supabase) {
      await supabase.from('green_hub_campaigns').update({ status }).eq('id', campaignId);
    }
    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    const idx = camps.findIndex(c => c.id === campaignId);
    if (idx >= 0) {
      camps[idx].status = status;
      setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, camps);
    }
  },

  async trackGreenHubImpressions(campaignIds = []) {
    if (!campaignIds.length) return;
    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    let changed = false;
    campaignIds.forEach(id => {
      const idx = camps.findIndex(c => c.id === id);
      if (idx >= 0) {
        camps[idx].impressions = (camps[idx].impressions || 0) + 1;
        changed = true;
      }
    });
    if (changed) setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, camps);
  },

  async trackGreenHubClick(campaignId) {
    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    const idx = camps.findIndex(c => c.id === campaignId);
    if (idx >= 0) {
      camps[idx].clicks = (camps[idx].clicks || 0) + 1;
      setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, camps);
      if (isSupabaseConfigured() && supabase) {
        await supabase.from('green_hub_campaigns').update({ clicks: camps[idx].clicks }).eq('id', campaignId);
      }
    }
  },

  async getUserVoucherClaims(userId) {
    if (!userId) return [];
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase
        .from('voucher_claims')
        .select('*, green_hub_campaigns(*)')
        .eq('user_id', userId)
        .order('claimed_at', { ascending: false });
      if (!error && data) return data;
    }
    const claims = getStoredArray(STORAGE_KEYS.VOUCHER_CLAIMS);
    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    return claims
      .filter(cl => cl.user_id === userId)
      .map(cl => ({
        ...cl,
        green_hub_campaigns: camps.find(c => c.id === cl.campaign_id) || null
      }))
      .sort((a, b) => new Date(b.claimed_at) - new Date(a.claimed_at));
  },

  async claimGreenHubOffer(userId, campaignId) {
    if (!userId || !campaignId) throw new Error('User and campaign are required.');

    // Try atomic Postgres RPC first when Supabase is live
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.rpc('claim_green_hub_offer', {
        p_user_id: userId,
        p_campaign_id: campaignId
      });
      if (error) throw new Error(error.message || 'Claim failed');
      if (data) return data;
    }

    // Local-storage fallback parity with full atomic validation
    const camps = getStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS);
    const campIdx = camps.findIndex(c => c.id === campaignId);
    if (campIdx < 0) throw new Error('Offer not found.');
    const camp = camps[campIdx];

    if (camp.status !== 'active') throw new Error('This offer is not currently active.');
    if (camp.valid_until && new Date(camp.valid_until) < new Date()) {
      throw new Error('This offer has expired.');
    }

    const claims = getStoredArray(STORAGE_KEYS.VOUCHER_CLAIMS);
    const existing = claims.find(cl => cl.user_id === userId && cl.campaign_id === campaignId);
    if (existing) {
      return { ...existing, already_claimed: true };
    }

    if (camp.total_vouchers !== null && camp.total_vouchers !== undefined && (camp.claimed_count || 0) >= camp.total_vouchers) {
      throw new Error('This offer is fully claimed.');
    }

    const summary = await this.getUserImpactSummary(userId);
    if ((summary.total_points || 0) < (camp.required_egp || 0)) {
      throw new Error(`You need ${camp.required_egp - summary.total_points} more EMMA Green Points to unlock this offer.`);
    }

    // Pull from preloaded voucher_codes pool or generate code
    const pool = getStoredArray(STORAGE_KEYS.VOUCHER_CODES);
    const poolIdx = pool.findIndex(vc => vc.campaign_id === campaignId && !vc.assigned_to);
    let finalCode = '';
    if (poolIdx >= 0) {
      pool[poolIdx].assigned_to = userId;
      finalCode = pool[poolIdx].code;
      setStoredArray(STORAGE_KEYS.VOUCHER_CODES, pool);
    } else {
      const prefix = (camp.brand_name || 'ECO').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase();
      finalCode = `EMMA-${prefix}-${Math.floor(10000 + Math.random() * 89999)}`;
    }

    const newClaim = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'clm_' + Date.now(),
      user_id: userId,
      campaign_id: campaignId,
      code: finalCode,
      claimed_at: new Date().toISOString(),
      redeemed: false
    };

    claims.unshift(newClaim);
    setStoredArray(STORAGE_KEYS.VOUCHER_CLAIMS, claims);

    camps[campIdx].claimed_count = (camps[campIdx].claimed_count || 0) + 1;
    setStoredArray(STORAGE_KEYS.GREEN_HUB_CAMPAIGNS, camps);

    return { ...newClaim, already_claimed: false };
  },

  async markVoucherRedeemed(claimId) {
    if (isSupabaseConfigured() && supabase) {
      await supabase.from('voucher_claims').update({ redeemed: true }).eq('id', claimId);
    }
    const claims = getStoredArray(STORAGE_KEYS.VOUCHER_CLAIMS);
    const idx = claims.findIndex(c => c.id === claimId);
    if (idx >= 0) {
      claims[idx].redeemed = true;
      setStoredArray(STORAGE_KEYS.VOUCHER_CLAIMS, claims);
    }
  },

  async reportGreenHubOffer(userId, campaignId, reason) {
    const newReport = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'rep_' + Date.now(),
      user_id: userId || null,
      campaign_id: campaignId,
      reason,
      created_at: new Date().toISOString()
    };
    if (isSupabaseConfigured() && supabase) {
      await supabase.from('offer_reports').insert(newReport);
    }
    const reports = getStoredArray(STORAGE_KEYS.OFFER_REPORTS);
    reports.unshift(newReport);
    setStoredArray(STORAGE_KEYS.OFFER_REPORTS, reports);
    return newReport;
  }
};
