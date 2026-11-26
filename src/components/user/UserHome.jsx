import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  MapPin,
  CheckCircle2,
  ChevronRight,
  Navigation,
  Upload,
  Sparkles,
  Award,
  Recycle,
  TrendingUp,
  Gift,
  Lock,
  Unlock,
  Calendar,
  Activity,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService, uploadWastePhoto } from '../../lib/supabaseClient';
import RewardsSection from '../rewards/RewardsSection';
import confetti from 'canvas-confetti';

const WASTE_CATEGORIES = [
  { id: 'ewaste', label: 'E-Waste / Machines', icon: '💻', desc: 'Expired laptops, mobiles, wires, boards' },
  { id: 'plastic', label: 'Plastic Scrap', icon: '🧴', desc: 'Bottles, rigid plastic, containers' },
  { id: 'glass', label: 'Glass Material', icon: '🍾', desc: 'Bottles, jars, broken glass' },
  { id: 'cardboard', label: 'Cardboard & Paper', icon: '📦', desc: 'Cartons, newspapers, office paper' },
  { id: 'metal', label: 'Metals & Cables', icon: '🔩', desc: 'Iron, aluminum, copper coils' },
  { id: 'appliances', label: 'Heavy Appliances', icon: '🔌', desc: 'Microwaves, TVs, refrigerators' }
];

const TIMING_SLOTS = [
  'Morning (09:00 AM - 12:00 PM)',
  'Afternoon (12:00 PM - 03:00 PM)',
  'Evening (03:00 PM - 06:00 PM)',
  'Weekend Special (10:00 AM - 02:00 PM)'
];

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning!';
  if (hr < 17) return 'Good afternoon!';
  return 'Good evening!';
}

export default function UserHome({ onNavigateToPickups, onNavigateToDrives }) {
  const { currentUser } = useAuth();
  const dropCentresRef = useRef(null);

  const [pickups, setPickups] = useState([]);
  const [dropSites, setDropSites] = useState([]);
  const [drives, setDrives] = useState([]);
  const [registeredDriveIds, setRegisteredDriveIds] = useState([]);
  const [impact, setImpact] = useState({ total_points: 0, total_recycled_kg: 0, impact_level: 'Starter' });
  const [transactions, setTransactions] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [adCampaigns, setAdCampaigns] = useState([]);

  // Offer Detail & Redemption Modal
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemedVoucher, setRedeemedVoucher] = useState(null);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  // Request Pickup Modal
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState(['ewaste']);
  const [availableTiming, setAvailableTiming] = useState(TIMING_SLOTS[0]);
  const [pickupAddress, setPickupAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [pickupLat, setPickupLat] = useState(28.6139);
  const [pickupLng, setPickupLng] = useState(77.2090);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const loadData = async () => {
    try {
      if (currentUser?.id) {
        const [userPickups, userImpact, userTxs, userClaims] = await Promise.all([
          EmmaService.getPickups({ user_id: currentUser.id }),
          EmmaService.getUserImpactSummary(currentUser.id),
          EmmaService.getPointsTransactions(currentUser.id),
          EmmaService.getUserVoucherClaims(currentUser.id)
        ]);
        setPickups(userPickups);
        setImpact(userImpact);
        setTransactions(userTxs);
        setRedemptions(userClaims);
      }

      const [sites, allDrives, campaigns] = await Promise.all([
        EmmaService.getCollectorsWithDropSites(),
        EmmaService.getDrives(),
        EmmaService.getGreenHubCampaigns({ targetRole: 'user', status: 'active', includeExpired: true })
      ]);

      setDropSites(sites);
      setDrives(allDrives);
      setAdCampaigns(campaigns);

      if (campaigns.length > 0) {
        EmmaService.trackGreenHubImpressions(campaigns.map(c => c.id));
      }

      if (currentUser?.id && allDrives.length > 0) {
        const regIds = [];
        for (const d of allDrives.slice(0, 4)) {
          const parts = await EmmaService.getDriveParticipants(d.id);
          if (parts.some(p => p.user_id === currentUser.id || p.qr_code_id === currentUser.qr_code_id)) {
            regIds.push(d.id);
          }
        }
        setRegisteredDriveIds(regIds);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  const handleDetectAddress = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setPickupLat(pos.coords.latitude);
        setPickupLng(pos.coords.longitude);
        setPickupAddress(`Current GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
      }, () => {
        alert('Could not get GPS location. Please enter your pickup address.');
      });
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const toggleCategory = (catId) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  const handleSubmitPickup = async (e) => {
    e.preventDefault();
    if (selectedCategories.length === 0) {
      alert('Please select at least one waste category.');
      return;
    }
    if (!pickupAddress.trim()) {
      alert('Please enter your pickup address.');
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl = '';
      if (photoFile) {
        photoUrl = await uploadWastePhoto(photoFile);
      }

      await EmmaService.createPickup({
        user_id: currentUser.id,
        user_name: currentUser.full_name || 'Household User',
        user_phone: currentUser.phone || '',
        address: pickupAddress,
        lat: pickupLat,
        lng: pickupLng,
        categories: selectedCategories,
        photo_url: photoUrl,
        available_timing: availableTiming,
        notes: notes
      });

      setShowRequestModal(false);
      setSuccessMessage('Pickup request submitted! You will earn EMMA Green Points once collected.');
      setTimeout(() => setSuccessMessage(''), 5000);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to submit pickup request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRegisterDrive = async (drive) => {
    if (!currentUser) return;
    try {
      await EmmaService.registerForDrive({
        drive_id: drive.id,
        user_id: currentUser.id,
        full_name: currentUser.full_name,
        phone: currentUser.phone,
        qr_code_id: currentUser.qr_code_id,
        is_walk_in: false
      });
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
      setSuccessMessage(`Registered for ${drive.title}! +40 EMMA Green Points earned.`);
      setTimeout(() => setSuccessMessage(''), 5000);
      loadData();
    } catch (err) {
      alert(err.message || 'Could not register');
    }
  };

  const handleOpenOffer = async (camp) => {
    await EmmaService.trackAdClick(camp.id);
    setRedeemedVoucher(null);
    setSelectedCampaign(camp);
  };

  const handleRedeemOffer = async (camp, offer) => {
    if (!currentUser?.id || !offer) return;
    setRedeeming(true);
    try {
      const redemption = await EmmaService.redeemOffer(currentUser.id, camp, offer);
      confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 } });
      setRedeemedVoucher(redemption);
      loadData();
    } catch (err) {
      alert(err.message || 'Redemption failed');
    } finally {
      setRedeeming(false);
    }
  };

  const openGoogleMaps = (lat, lng, label) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-8">
      {/* A. WELCOME AND IMPACT SUMMARY (CLEAN WHITE & SAGE) */}
      <section className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 uppercase tracking-wider border border-emerald-100">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              {getTimeGreeting()} Your impact matters 🌱
            </span>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900">
              Welcome back, {currentUser?.full_name?.split(' ')[0] || 'Recycler'}!
            </h2>
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
              Earn verified <strong>EMMA Green Points (EGP)</strong> from completed pickups and community drives, and unlock exclusive rewards from sustainability brands in the Green Hub.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-100 text-center min-w-[115px]">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-700 uppercase">
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                <span>Green Points</span>
              </div>
              <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                {impact.total_points} <span className="text-xs font-bold text-emerald-700">EGP</span>
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-center min-w-[115px]">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                <Recycle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Recycled</span>
              </div>
              <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                {impact.total_recycled_kg} <span className="text-xs font-bold text-slate-500">kg</span>
              </p>
            </div>

            <div className="bg-emerald-50/40 rounded-2xl p-4 border border-emerald-100 text-center min-w-[115px]">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-700 uppercase">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Impact Score</span>
              </div>
              <p className="text-base md:text-lg font-black text-emerald-700 mt-1.5">{impact.impact_level}</p>
            </div>
          </div>
        </div>
      </section>

      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs md:text-sm font-bold flex items-center gap-2.5 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* B. QUICK ACTIONS */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => setShowRequestModal(true)}
          className="bg-white hover:bg-emerald-50/70 border border-emerald-200 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 group-hover:scale-105 transition">
              <Plus className="w-6 h-6 stroke-[3]" />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-black text-gray-900">Request Pickup</h3>
              <p className="text-xs text-emerald-700 font-semibold">Doorstep collection</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-600" />
        </button>

        <button
          onClick={() => dropCentresRef.current?.scrollIntoView({ behavior: 'smooth' })}
          className="bg-white hover:bg-amber-50/50 border border-gray-200 hover:border-amber-300 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center group-hover:scale-105 transition">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-black text-gray-900">Find Centre</h3>
              <p className="text-xs text-amber-700 font-semibold">Drop waste on-site ({dropSites.length})</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-amber-600" />
        </button>

        <button
          onClick={onNavigateToDrives}
          className="bg-white hover:bg-purple-50/50 border border-gray-200 hover:border-purple-300 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center group-hover:scale-105 transition">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-black text-gray-900">Join Drive</h3>
              <p className="text-xs text-purple-700 font-semibold">Nearby drives ({drives.length})</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-purple-600" />
        </button>
      </section>

      {/* C. REWARDS MARKETPLACE SECTION */}
      <RewardsSection
        campaigns={adCampaigns}
        claims={redemptions}
        userEgp={impact.total_points}
        userId={currentUser?.id}
        userCategories={pickups.flatMap(p => Array.isArray(p.categories) ? p.categories : [])}
        onClaimUpdated={loadData}
      />

      {/* D. NEARBY SUSTAINABILITY DRIVES & E. RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
            <div>
              <h3 className="text-base md:text-lg font-black text-gray-900">Nearby Sustainability Drives</h3>
              <p className="text-xs text-gray-500">Upcoming school, college & society drives</p>
            </div>
            <button onClick={onNavigateToDrives} className="text-xs font-bold text-emerald-700 hover:underline">
              See all →
            </button>
          </div>

          {drives.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500">
              No upcoming drives posted yet. Check the Drives tab later!
            </div>
          ) : (
            <div className="space-y-3">
              {drives.slice(0, 3).map((d) => {
                const isReg = registeredDriveIds.includes(d.id);
                return (
                  <div key={d.id} className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          d.is_paid ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {d.is_paid ? 'Paid Drive' : 'Social Welfare'}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-500">{d.date} • {d.timing}</span>
                      </div>
                      <h4 className="text-sm font-extrabold text-gray-900">{d.title}</h4>
                      <p className="text-xs text-gray-600">
                        Organizer: <strong>{d.organizer_company || d.organizer_name}</strong> • {d.location_name}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        Categories: {Array.isArray(d.categories) ? d.categories.join(', ') : 'Recyclables'}
                      </p>
                    </div>

                    {isReg ? (
                      <span className="py-2 px-3.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 text-center">
                        ✓ Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => handleQuickRegisterDrive(d)}
                        className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 shadow-sm"
                      >
                        Register
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="pb-2 border-b border-gray-200">
            <h3 className="text-base md:text-lg font-black text-gray-900">Recent Activity</h3>
            <p className="text-xs text-gray-500">Pickups, Green Points earned & rewards redeemed</p>
          </div>

          {transactions.length === 0 && pickups.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500">
              <Activity className="w-7 h-7 text-emerald-600 mx-auto mb-2 opacity-50" />
              Your recycling activity, earned Green Points, and redeemed rewards will appear here.
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-200/80 p-4 shadow-sm space-y-2.5 max-h-[340px] overflow-y-auto">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-gray-900">{tx.reason}</p>
                    <span className="text-[10px] text-gray-400">
                      {new Date(tx.created_at).toLocaleDateString()} • {tx.source_type.replace('_', ' ')}
                    </span>
                  </div>
                  <span className={`font-black text-xs px-2.5 py-1 rounded-full shrink-0 ${
                    tx.points_delta >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {tx.points_delta >= 0 ? `+${tx.points_delta}` : tx.points_delta} EGP
                  </span>
                </div>
              ))}

              {redemptions.map((red) => (
                <div key={red.id} className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-emerald-950">Voucher: {red.green_hub_campaigns?.title || red.offer_title || 'Green Hub Reward'}</p>
                    <p className="text-[11px] font-mono font-bold text-emerald-700">{red.code || red.voucher_code}</p>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 uppercase">Claimed</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* DOORSTEP PICKUPS & ON-SITE DROP CENTRES */}
      <div ref={dropCentresRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
            <h3 className="text-base font-black text-gray-900">Your Doorstep Pickups</h3>
            <button onClick={onNavigateToPickups} className="text-xs font-bold text-emerald-700 hover:underline">
              Manage all ({pickups.length}) →
            </button>
          </div>
          {pickups.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center text-xs text-gray-500">
              No doorstep pickups requested yet. Click "Request Pickup" above to book one.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pickups.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  onClick={onNavigateToPickups}
                  className="bg-white rounded-2xl border border-gray-200/80 p-3.5 shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.photo_url ? (
                      <img src={item.photo_url} alt="Waste" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-xl shrink-0">♻️</div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {item.status.toUpperCase()}
                      </span>
                      <h4 className="text-xs font-bold text-gray-900 truncate mt-1">
                        {Array.isArray(item.categories) ? item.categories.join(', ') : 'Recyclables'}
                      </h4>
                      <p className="text-[11px] text-gray-500 truncate">{item.available_timing}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="pb-2 border-b border-gray-200">
            <h3 className="text-base font-black text-gray-900">On-Site Drop Centres</h3>
          </div>
          {dropSites.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center text-xs text-gray-500">
              No permanent collector drop centres registered yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {dropSites.map((site) => (
                <div key={site.id} className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm space-y-2">
                  <h4 className="text-sm font-extrabold text-gray-900">{site.company_name || site.full_name}</h4>
                  <p className="text-xs text-gray-600 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{site.drop_address}</span>
                  </p>
                  <button
                    onClick={() => openGoogleMaps(site.drop_lat || 28.6139, site.drop_lng || 77.2090, site.drop_address)}
                    className="w-full py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Navigate on Google Maps</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* GREEN HUB OFFER DETAIL & REDEMPTION MODAL */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100">
            <div className="relative h-44 bg-emerald-50">
              {selectedCampaign.image_url ? (
                <img src={selectedCampaign.image_url} alt={selectedCampaign.campaign_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-5xl">🎁</div>
              )}
              <button
                onClick={() => setSelectedCampaign(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-gray-700 font-bold text-xs flex items-center justify-center shadow"
              >
                ✕
              </button>
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-black/70 text-white">
                Sponsored • {selectedCampaign.brand_name}
              </span>
            </div>

            <div className="p-6 space-y-4">
              {(() => {
                const offer = selectedCampaign.ad_offers && selectedCampaign.ad_offers[0];
                const reqPoints = Number(offer?.required_points) || 0;
                const isEligible = impact.total_points >= reqPoints;

                return (
                  <>
                    <div>
                      <h3 className="text-lg font-black text-gray-900">{offer?.title || selectedCampaign.campaign_name}</h3>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">{selectedCampaign.description}</p>
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-3.5 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Required Points:</span>
                        <span className="font-extrabold text-emerald-800">{reqPoints} EGP</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Your Current Balance:</span>
                        <span className="font-extrabold text-gray-900">{impact.total_points} EGP</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Offer Expiry:</span>
                        <span className="font-bold text-gray-700">
                          {new Date(offer?.expiry_date || selectedCampaign.end_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {redeemedVoucher ? (
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-center space-y-2">
                        <p className="text-xs font-extrabold text-emerald-900">🎉 Reward Unlocked!</p>
                        <div className="flex items-center justify-center gap-2 bg-white py-2 px-3 rounded-xl border border-emerald-200">
                          <span className="font-mono font-black text-sm text-emerald-800">{redeemedVoucher.voucher_code}</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(redeemedVoucher.voucher_code);
                              setCopiedVoucher(true);
                              setTimeout(() => setCopiedVoucher(false), 2000);
                            }}
                            className="text-emerald-700"
                          >
                            {copiedVoucher ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                        {selectedCampaign.destination_url && (
                          <a
                            href={selectedCampaign.destination_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 underline"
                          >
                            Visit {selectedCampaign.brand_name} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          disabled={!isEligible || redeeming}
                          onClick={() => handleRedeemOffer(selectedCampaign, offer || { id: selectedCampaign.id, title: selectedCampaign.campaign_name, required_points: 0 })}
                          className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-500 text-white font-bold text-xs shadow-md transition"
                        >
                          {redeeming
                            ? 'Generating Voucher...'
                            : isEligible
                            ? `Redeem for ${reqPoints} EGP`
                            : `Locked — Earn ${reqPoints - impact.total_points} more EGP`}
                        </button>
                        {selectedCampaign.destination_url && (
                          <a
                            href={selectedCampaign.destination_url}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-gray-50"
                          >
                            <span>Learn More on Brand Site</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* REQUEST A PICKUP MODAL */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-gray-100 p-6 md:p-8">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-extrabold text-gray-900 text-lg">Request Doorstep Pickup</h3>
                <p className="text-xs text-gray-500">Provide waste details for collectors near you</p>
              </div>
              <button
                onClick={() => setShowRequestModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitPickup} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  1. Upload Picture of Sorted Waste *
                </label>
                <div className="border-2 border-dashed border-emerald-300 rounded-2xl p-4 bg-emerald-50/40 text-center relative hover:bg-emerald-50 transition cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  {photoPreview ? (
                    <div className="relative">
                      <img src={photoPreview} alt="Waste Preview" className="h-40 w-full object-cover rounded-xl shadow-sm" />
                      <span className="text-xs font-bold text-emerald-800 mt-2 block">Tap to change image</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-2">
                      <div className="w-10 h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-sm mb-2">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-gray-800">Upload or snap photo of waste</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Keep machines and materials systematically stacked</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  2. Select Waste Categories (Multiple Allowed) *
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {WASTE_CATEGORIES.map(cat => {
                    const isSelected = selectedCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2 ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-lg">{cat.icon}</span>
                        <div>
                          <p className="text-xs font-bold leading-tight">{cat.label}</p>
                          <p className="text-[10px] text-gray-500 line-clamp-1">{cat.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  3. Select Your Available Timing Slot *
                </label>
                <select
                  value={availableTiming}
                  onChange={(e) => setAvailableTiming(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 text-xs font-semibold bg-white outline-none"
                >
                  {TIMING_SLOTS.map(slot => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-gray-800">4. Pickup Address & Location *</label>
                  <button
                    type="button"
                    onClick={handleDetectAddress}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Auto-detect GPS</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 402, Green Valley Apts, Sector 62"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 text-xs font-medium outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">Additional Notes (Optional)</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Call before coming, gate passcode #1234"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-emerald-700/20 flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Pickup</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
