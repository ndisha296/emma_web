import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import {
  Truck,
  MapPin,
  Zap,
  Calendar,
  Briefcase,
  ExternalLink,
  Megaphone,
  ChevronRight,
  Building2
} from 'lucide-react';

export default function CollectorDashboardHome({ onNavigate }) {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    completedCount: 0,
    activeCount: 0,
    pendingNearbyCount: 0,
    totalWasteKg: 0,
    upcomingDrivesCount: 0
  });
  const [adCampaigns, setAdCampaigns] = useState([]);
  const [drives, setDrives] = useState([]);
  const [selectedAd, setSelectedAd] = useState(null);

  const loadDashboard = async () => {
    try {
      const [myPickups, pendingPickups, allDrives, b2bCampaigns] = await Promise.all([
        currentUser?.id ? EmmaService.getPickups({ collector_id: currentUser.id }) : [],
        EmmaService.getPickups({ status: 'pending' }),
        EmmaService.getDrives(),
        EmmaService.getGreenHubCampaigns({ targetRole: 'collector', status: 'active' })
      ]);

      const completed = Array.isArray(myPickups) ? myPickups.filter(p => p.status === 'completed') : [];
      const active = Array.isArray(myPickups) ? myPickups.filter(p => p.status === 'accepted' || p.status === 'en_route') : [];

      let totalKg = completed.reduce((sum, p) => sum + (Number(p.weight_estimate_kg) || 12), 0);
      const myDrives = Array.isArray(allDrives) ? allDrives.filter(d => d.organizer_id === currentUser?.id) : [];
      if (myDrives.length > 0) {
        const allParts = await Promise.all(myDrives.map(d => EmmaService.getDriveParticipants(d.id)));
        allParts.forEach(parts => {
          if (Array.isArray(parts)) {
            totalKg += parts.reduce((s, pt) => s + (Number(pt.waste_weight_kg) || 0), 0);
          }
        });
      }

      setStats({
        completedCount: completed.length,
        activeCount: active.length,
        pendingNearbyCount: Array.isArray(pendingPickups) ? pendingPickups.length : 0,
        totalWasteKg: Math.round(totalKg * 10) / 10,
        upcomingDrivesCount: Array.isArray(allDrives) ? allDrives.length : 0
      });

      setDrives(Array.isArray(allDrives) ? allDrives : []);
      setAdCampaigns(Array.isArray(b2bCampaigns) ? b2bCampaigns : []);

      if (Array.isArray(b2bCampaigns) && b2bCampaigns.length > 0) {
        EmmaService.trackGreenHubImpressions(b2bCampaigns.map(c => c.id));
      }
    } catch (e) {
      console.error('Error loading collector dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [currentUser]);

  const handleOpenB2BAd = async (camp) => {
    await EmmaService.trackGreenHubClick(camp.id);
    setSelectedAd(camp);
  };

  const b2bOpportunities = adCampaigns.filter(c =>
    c.category === 'Material Buyer' ||
    c.category === 'Grants & Training' ||
    c.category === 'B2B' ||
    c.category === 'B2B EV' ||
    c.target_role === 'collector'
  );

  return (
    <div className="space-y-8">
      {/* A. BUSINESS OVERVIEW (CLEAN WHITE & SAGE) */}
      <section className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 uppercase tracking-wider border border-emerald-100">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              Collector Business Operations
            </span>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900">
              Welcome, {currentUser?.company_name || currentUser?.full_name}
            </h2>
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
              Monitor your collection fleet performance, discover nearby pickup requests, run Google OR-Tools route optimization, and explore B2B recycling partner deals.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Completed</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.completedCount}</span>
            </div>
            <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-100 text-center">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Waste Collected</span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">{stats.totalWasteKg} kg</span>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Active Pickups</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.activeCount}</span>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Open Drives</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.upcomingDrivesCount}</span>
            </div>
          </div>
        </div>
      </section>

      {/* B. QUICK ACTIONS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('radar')}
          className="bg-white hover:bg-emerald-50/70 border border-emerald-200 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">Nearby Requests</h3>
              <p className="text-xs text-emerald-700 font-semibold">{stats.pendingNearbyCount} open pickups</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600" />
        </button>

        <button
          onClick={() => onNavigate('radar')}
          className="bg-white hover:bg-slate-50 border border-gray-200 hover:border-emerald-300 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center shadow-sm">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">Optimise Route</h3>
              <p className="text-xs text-gray-500 font-semibold">Google OR-Tools VRP</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600" />
        </button>

        <button
          onClick={() => onNavigate('drives')}
          className="bg-white hover:bg-purple-50/40 border border-gray-200 hover:border-purple-300 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">Create Waste Drive</h3>
              <p className="text-xs text-purple-700 font-semibold">Schools & Societies</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600" />
        </button>

        <button
          onClick={() => onNavigate('pickups')}
          className="bg-white hover:bg-blue-50/40 border border-gray-200 hover:border-blue-300 rounded-3xl p-5 text-left shadow-sm hover:shadow-md transition group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900">Accepted Pickups</h3>
              <p className="text-xs text-blue-700 font-semibold">{stats.activeCount} scheduled</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
        </button>
      </section>

      {/* C. SPONSORED BUSINESS ADVERTISEMENTS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-gray-900">Sponsored Business Deals</h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                Sponsored B2B
              </span>
            </div>
            <p className="text-xs text-gray-500">Electric collection vehicles, recycling machinery, material buyers & grants</p>
          </div>
        </div>

        {adCampaigns.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 text-center">
            <Megaphone className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-60" />
            <h4 className="text-sm font-bold text-gray-800">No B2B sponsored offers active yet</h4>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              Approved EV, equipment, and material buyer campaigns from Green Hub Admin or Supabase will appear dynamically here.
            </p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-3 snap-x">
            {adCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="min-w-[300px] max-w-[340px] snap-start bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between shrink-0"
              >
                <div>
                  <div className="relative h-36 bg-slate-100">
                    {camp.banner_url ? (
                      <img src={camp.banner_url} alt={camp.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">⚡</div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-black/75 text-white backdrop-blur-sm">
                      Sponsored
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-600 text-white">
                      {camp.category || 'B2B'}
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 uppercase">
                      <span>{camp.brand_name}</span>
                      {camp.valid_until && (
                        <span className="text-slate-400">Exp {new Date(camp.valid_until).toLocaleDateString()}</span>
                      )}
                    </div>
                    <p className="text-xs font-extrabold text-emerald-700">{camp.discount_text}</p>
                    <h4 className="font-extrabold text-sm text-slate-900 line-clamp-1">{camp.title}</h4>
                    <p className="text-xs text-slate-600 line-clamp-2">{camp.description}</p>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <button
                    onClick={() => handleOpenB2BAd(camp)}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs transition"
                  >
                    View Business Offer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* D. BUSINESS OPPORTUNITIES & PARTNERSHIPS */}
      <section className="space-y-4">
        <div className="pb-2 border-b border-gray-200">
          <h3 className="text-lg font-black text-gray-900">Business Opportunities & Partnerships</h3>
          <p className="text-xs text-gray-500">Bulk waste requirements, raw material buyers & institutional drive partnerships</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {b2bOpportunities.map((opp) => {
            const displayCategory = opp.category || opp.campaign_type || 'B2B Partner';
            const displayTitle = opp.title || opp.campaign_name || `${opp.brand_name || 'B2B'} Opportunity`;
            return (
              <div key={opp.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {String(displayCategory).replace('_', ' ')} • Sponsored
                    </span>
                    {opp.discount_text && (
                      <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                        {opp.discount_text}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-extrabold text-gray-900 mt-1">{displayTitle}</h4>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed line-clamp-2">{opp.description}</p>
                </div>
                <button
                  onClick={() => handleOpenB2BAd(opp)}
                  className="self-start py-2 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition"
                >
                  Explore Opportunity →
                </button>
              </div>
            );
          })}

          {drives.slice(0, 2).map((d) => (
            <div key={d.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
                  Institutional Drive • {d.target_type}
                </span>
                <h4 className="text-sm font-extrabold text-gray-900 mt-2">{d.title}</h4>
                <p className="text-xs text-gray-600 mt-1">
                  {d.location_name} • {d.date} ({d.timing})
                </p>
              </div>
              <button
                onClick={() => onNavigate('drives')}
                className="self-start py-2 px-4 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold text-xs border border-purple-200"
              >
                Manage Drive Contributors →
              </button>
            </div>
          ))}

          {b2bOpportunities.length === 0 && drives.length === 0 && (
            <div className="md:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 text-center text-xs text-gray-500">
              <Briefcase className="w-7 h-7 text-emerald-600 mx-auto mb-2 opacity-50" />
              Material buyer partnerships, grants, and institutional drives will appear here as partners publish opportunities.
            </div>
          )}
        </div>
      </section>

      {/* B2B AD DETAIL MODAL */}
      {selectedAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100">
            <div className="relative h-44 bg-slate-100">
              {selectedAd.banner_url ? (
                <img src={selectedAd.banner_url} alt={selectedAd.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-5xl">🚚</div>
              )}
              <button
                onClick={() => setSelectedAd(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-gray-700 font-bold text-xs flex items-center justify-center shadow"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-emerald-700">
                  Sponsored by {selectedAd.brand_name}
                </span>
                <p className="text-xs font-extrabold text-emerald-700 mt-1">{selectedAd.discount_text}</p>
                <h3 className="text-lg font-black text-gray-900 mt-0.5">
                  {selectedAd.title}
                </h3>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{selectedAd.description}</p>
              </div>
              {selectedAd.redeem_url && (
                <a
                  href={selectedAd.redeem_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md"
                >
                  <span>Visit Partner Website</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                onClick={() => setSelectedAd(null)}
                className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
