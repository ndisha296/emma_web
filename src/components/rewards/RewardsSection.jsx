import React, { useState } from 'react';
import { Gift, ShieldCheck, X, ArrowRight } from 'lucide-react';
import RewardCard from './RewardCard';
import ClaimOfferModal from './ClaimOfferModal';
import { EmmaService } from '../../lib/supabaseClient';

function isRelevantToHistory(campaign, userCategories = []) {
  const cat = (campaign.category || '').toLowerCase();
  const joined = userCategories.join(',').toLowerCase();
  if ((joined.includes('ewaste') || joined.includes('appliance')) && (cat.includes('energy') || cat.includes('electronic') || cat.includes('reuse'))) {
    return true;
  }
  if (joined.includes('plastic') && cat.includes('reuse')) return true;
  return false;
}

export default function RewardsSection({
  campaigns = [],
  claims = [],
  userEgp = 0,
  userId,
  userCategories = [],
  onClaimUpdated
}) {
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [showAllModal, setShowAllModal] = useState(false);
  const [showVettingModal, setShowVettingModal] = useState(false);

  const now = new Date();

  const sortedCampaigns = [...campaigns].sort((a, b) => {
    const claimA = claims.find(c => c.campaign_id === a.id);
    const claimB = claims.find(c => c.campaign_id === b.id);

    const expA = (a.valid_until && new Date(a.valid_until) < now) || (a.total_vouchers != null && (a.claimed_count || 0) >= a.total_vouchers);
    const expB = (b.valid_until && new Date(b.valid_until) < now) || (b.total_vouchers != null && (b.claimed_count || 0) >= b.total_vouchers);

    if (expA !== expB) return expA ? 1 : -1;
    if (Boolean(claimA) !== Boolean(claimB)) return claimA ? 1 : -1;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;

    const relA = isRelevantToHistory(a, userCategories) ? 0 : 1;
    const relB = isRelevantToHistory(b, userCategories) ? 0 : 1;
    return relA - relB;
  });

  const activeOffersCount = campaigns.filter(c => {
    const isExp = (c.valid_until && new Date(c.valid_until) < now) || (c.total_vouchers != null && (c.claimed_count || 0) >= c.total_vouchers);
    return !isExp;
  }).length;

  const handleCardAction = async (campaign, claim) => {
    await EmmaService.trackGreenHubClick(campaign.id);
    setSelectedCampaign(campaign);
    setSelectedClaim(claim);
  };

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-extrabold tracking-tight text-slate-900">
              Green Hub — Partner Offers & Rewards
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              Sponsored
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {activeOffersCount} active sustainability partner offer{activeOffersCount === 1 ? '' : 's'} available • Your balance: <strong className="text-emerald-700">{userEgp} EGP</strong>
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <button
            onClick={() => setShowVettingModal(true)}
            className="text-slate-500 hover:text-emerald-700 font-medium flex items-center gap-1.5 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Why we recommend these brands</span>
          </button>
          {sortedCampaigns.length > 3 && (
            <button
              onClick={() => setShowAllModal(true)}
              className="font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 transition"
            >
              <span>View all ({sortedCampaigns.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Empty State or Responsive Grid / Mobile Swipe Carousel */}
      {sortedCampaigns.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <Gift className="w-9 h-9 text-emerald-600 mx-auto mb-2 opacity-60" />
          <h4 className="text-sm font-bold text-slate-800">New partner offers coming soon</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Vetted sustainability brand offers added via Green Hub Admin will appear here.
          </p>
        </div>
      ) : (
        <div className="flex gap-5 overflow-x-auto pb-2 snap-x md:grid md:grid-cols-3 md:overflow-visible">
          {sortedCampaigns.slice(0, 6).map((camp) => (
            <RewardCard
              key={camp.id}
              campaign={camp}
              claim={claims.find(cl => cl.campaign_id === camp.id) || null}
              onAction={handleCardAction}
            />
          ))}
        </div>
      )}

      {/* Claim Modal */}
      {selectedCampaign && (
        <ClaimOfferModal
          campaign={selectedCampaign}
          existingClaim={selectedClaim}
          userId={userId}
          onClose={() => {
            setSelectedCampaign(null);
            setSelectedClaim(null);
          }}
          onClaimSuccess={() => {
            if (onClaimUpdated) onClaimUpdated();
          }}
        />
      )}

      {/* View All Offers Modal */}
      {showAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-slate-50 rounded-3xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">All Green Hub Partner Offers</h3>
                <p className="text-xs text-slate-500">{activeOffersCount} active offers • Your EGP balance: {userEgp} EGP</p>
              </div>
              <button
                onClick={() => setShowAllModal(false)}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {sortedCampaigns.map((camp) => (
                <RewardCard
                  key={camp.id}
                  campaign={camp}
                  claim={claims.find(cl => cl.campaign_id === camp.id) || null}
                  onAction={(c, cl) => {
                    setShowAllModal(false);
                    handleCardAction(c, cl);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vetting Policy Modal */}
      {showVettingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Why We Recommend These Brands</span>
              </h3>
              <button onClick={() => setShowVettingModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-slate-600 space-y-2.5 leading-relaxed">
              <p>
                Every brand in the EMMA Green Hub goes through a manual review before approval to ensure genuine sustainability alignment (refill stores, reusable products, repair, clean energy, or circular materials).
              </p>
              <p>
                <strong>Your Privacy:</strong> Paid offers are always labeled <em>Sponsored</em>. EMMA never sells personal household data—partners only receive aggregated impression, click, and redemption counts.
              </p>
            </div>
            <button
              onClick={() => setShowVettingModal(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
