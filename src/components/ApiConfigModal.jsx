import React, { useState, useEffect } from 'react';
import {
  Database,
  Key,
  Map,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Megaphone,
  Plus,
  PauseCircle,
  PlayCircle,
  Eye,
  MousePointerClick,
  Upload,
  Star,
  Gift
} from 'lucide-react';
import { currentConfig, saveApiKeys, isSupabaseConfigured, EmmaService, uploadWastePhoto } from '../lib/supabaseClient';
import RewardCard from './rewards/RewardCard';

const CATEGORIES = [
  'Reuse',
  'Energy',
  'Fashion',
  'Food',
  'Electronics',
  'B2B EV',
  'Equipment',
  'Material Buyer',
  'Grants & Training'
];

export default function ApiConfigModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('db'); // 'db' | 'greenhub'
  const [supabaseUrl, setSupabaseUrl] = useState(currentConfig.url);
  const [supabaseKey, setSupabaseKey] = useState(currentConfig.key);
  const [googleMapsKey, setGoogleMapsKey] = useState(currentConfig.mapsKey);

  // Green Hub Admin V2 State
  const [campaigns, setCampaigns] = useState([]);
  const [brandName, setBrandName] = useState('');
  const [title, setTitle] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [targetRole, setTargetRole] = useState('user');
  const [category, setCategory] = useState('Reuse');
  const [description, setDescription] = useState('');
  const [requiredEgp, setRequiredEgp] = useState('100');
  const [totalVouchers, setTotalVouchers] = useState('');
  const [preloadedCodes, setPreloadedCodes] = useState('');
  const [redeemUrl, setRedeemUrl] = useState('');
  const [terms, setTerms] = useState('');
  const [featured, setFeatured] = useState(false);
  const [autoApprove, setAutoApprove] = useState(true);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [creatingCamp, setCreatingCamp] = useState(false);

  // Preview as user toggle
  const [previewEgp, setPreviewEgp] = useState(150);
  const [showPreview, setShowPreview] = useState(false);

  const loadCampaigns = async () => {
    const data = await EmmaService.getGreenHubCampaigns({ status: null, includeExpired: true });
    setCampaigns(data);
  };

  useEffect(() => {
    if (isOpen && activeTab === 'greenhub') {
      loadCampaigns();
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveApiKeys(supabaseUrl, supabaseKey, googleMapsKey);
  };

  const handleBannerSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    if (!brandName.trim() || !title.trim() || !discountText.trim()) return;
    setCreatingCamp(true);
    try {
      let bannerUrl = '';
      if (bannerFile) {
        bannerUrl = await uploadWastePhoto(bannerFile);
      }

      const codesArr = preloadedCodes
        ? preloadedCodes.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      await EmmaService.createGreenHubCampaign(
        {
          brand_name: brandName.trim(),
          title: title.trim(),
          discount_text: discountText.trim(),
          target_role: targetRole,
          category,
          description: description.trim(),
          required_egp: targetRole === 'collector' ? 0 : (Number(requiredEgp) || 0),
          total_vouchers: totalVouchers ? Number(totalVouchers) : null,
          redeem_url: redeemUrl.trim(),
          terms: terms.trim() || undefined,
          featured,
          banner_url: bannerUrl,
          valid_until: new Date(validUntil + 'T23:59:59').toISOString(),
          status: autoApprove ? 'active' : 'pending'
        },
        codesArr
      );

      setBrandName('');
      setTitle('');
      setDiscountText('');
      setDescription('');
      setTotalVouchers('');
      setPreloadedCodes('');
      setRedeemUrl('');
      setTerms('');
      setFeatured(false);
      setBannerFile(null);
      setBannerPreview(null);
      loadCampaigns();
    } finally {
      setCreatingCamp(false);
    }
  };

  const handleStatusChange = async (camp, nextStatus) => {
    await EmmaService.updateGreenHubCampaignStatus(camp.id, nextStatus);
    loadCampaigns();
  };

  const isConfigured = isSupabaseConfigured();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-slate-100 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              {activeTab === 'db' ? <Database className="w-5 h-5" /> : <Megaphone className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {activeTab === 'db' ? 'Backend & Cloud Integration' : 'EMMA Green Hub — Rewards & Ads Admin'}
              </h3>
              <p className="text-xs text-slate-500">
                {activeTab === 'db'
                  ? 'Supabase & Google Cloud Maps Configuration'
                  : 'Approve brands, set EGP thresholds, stock, voucher pools & view CTR/claim analytics'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 my-4 p-1 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('db')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'db' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Database & Maps</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('greenhub')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'greenhub' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Green Hub Admin</span>
          </button>
        </div>

        {activeTab === 'db' ? (
          <>
            <div className="mb-4 p-3 rounded-2xl flex items-center justify-between text-xs font-semibold bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2">
                {isConfigured ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                )}
                <span>
                  {isConfigured
                    ? 'Connected to Live Supabase Project'
                    : 'Using Local Persistent Storage (Full real functionality active)'}
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {isConfigured ? 'SUPABASE LIVE' : 'LOCAL REAL STORE'}
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supabase Project URL</label>
                <div className="relative">
                  <Database className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="url"
                    placeholder="https://xyzcompany.supabase.co"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supabase Anon Public API Key</label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Google Maps API Key (Optional)</label>
                <div className="relative">
                  <Map className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="AIzaSy..."
                    value={googleMapsKey}
                    onChange={(e) => setGoogleMapsKey(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs text-emerald-900 space-y-1.5">
                <div className="font-bold flex items-center justify-between">
                  <span>SQL Schema & Atomic Claim RPC:</span>
                  <span className="text-[11px] font-mono bg-emerald-200/60 px-1.5 py-0.5 rounded">supabase/schema.sql</span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  Run <code>supabase/schema.sql</code> in Supabase SQL Editor to create all tables and the <code>claim_green_hub_offer</code> RPC function.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Save & Connect</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="space-y-5 text-xs">
            {/* Create Campaign Form */}
            <form onSubmit={handleCreateCampaign} className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-700" />
                  <span>Create Green Hub Campaign</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showPreview ? 'Hide User Preview' : 'Preview as user'}</span>
                </button>
              </div>

              {showPreview && (
                <div className="p-4 rounded-2xl bg-white border border-emerald-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">Live Card Preview (Simulate EGP):</span>
                    <input
                      type="number"
                      value={previewEgp}
                      onChange={(e) => setPreviewEgp(Number(e.target.value) || 0)}
                      className="w-24 py-1 px-2 rounded-lg border border-slate-200 text-center font-bold"
                    />
                  </div>
                  <div className="max-w-xs mx-auto">
                    <RewardCard
                      campaign={{
                        id: 'preview',
                        brand_name: brandName || 'EcoBrand',
                        title: title || '20% off reusable bottles',
                        discount_text: discountText || '20% OFF',
                        category,
                        description: description || 'Sustainable refillable products for everyday living.',
                        required_egp: Number(requiredEgp) || 0,
                        banner_url: bannerPreview,
                        valid_until: validUntil,
                        featured
                      }}
                      userEgp={previewEgp}
                      onAction={() => {}}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Brand Name (e.g. Brown Living)"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Discount Text (e.g. 20% OFF)"
                  value={discountText}
                  onChange={(e) => setDiscountText(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Offer Title (e.g. Reusable Bottles)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                >
                  <option value="user">Audience: Households</option>
                  <option value="collector">Audience: Collectors</option>
                  <option value="both">Audience: Both</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="Required EGP (e.g. 500)"
                  value={requiredEgp}
                  onChange={(e) => setRequiredEgp(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Stock (blank = ∞)"
                  value={totalVouchers}
                  onChange={(e) => setTotalVouchers(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
              </div>

              <textarea
                rows="2"
                placeholder="One-line offer description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-emerald-200 bg-white outline-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Optional pre-loaded codes (comma-separated)"
                  value={preloadedCodes}
                  onChange={(e) => setPreloadedCodes(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Terms & conditions"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="url"
                  placeholder="Brand Redeem URL (https://...)"
                  value={redeemUrl}
                  onChange={(e) => setRedeemUrl(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white outline-none"
                />
                <input
                  type="date"
                  required
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-emerald-200 bg-white font-semibold outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-1.5 font-bold text-emerald-900 cursor-pointer">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span>Featured (Pin first)</span>
                </label>

                <label className="flex items-center gap-1.5 font-bold text-emerald-900 cursor-pointer">
                  <input type="checkbox" checked={autoApprove} onChange={(e) => setAutoApprove(e.target.checked)} />
                  <span>Approve immediately (Active)</span>
                </label>
              </div>

              <div className="border border-dashed border-emerald-300 rounded-xl p-2 text-center relative bg-white cursor-pointer">
                <input type="file" accept="image/*" onChange={handleBannerSelect} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                {bannerPreview ? (
                  <img src={bannerPreview} alt="Preview" className="h-20 w-full object-cover rounded-lg" />
                ) : (
                  <span className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1.5 py-1">
                    <Upload className="w-3.5 h-3.5" /> Upload Offer Banner Image
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={creatingCamp}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
              >
                {creatingCamp ? 'Saving...' : autoApprove ? 'Publish Active Campaign' : 'Submit as Pending Review'}
              </button>
            </form>

            {/* Managed Campaigns & Analytics */}
            <div className="space-y-2">
              <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                Campaigns, Approvals & Analytics ({campaigns.length})
              </h4>
              {campaigns.length === 0 ? (
                <p className="text-slate-400 text-center py-4">No Green Hub campaigns created yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {campaigns.map(c => {
                    const imps = c.impressions || 0;
                    const clks = c.clicks || 0;
                    const ctr = imps > 0 ? ((clks / imps) * 100).toFixed(1) : '0.0';
                    const claims = c.claimed_count || 0;

                    return (
                      <div key={c.id} className="p-3 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-900 truncate">{c.brand_name} — {c.title}</span>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              c.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}>{c.status}</span>
                            {c.featured && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">★ Featured</span>}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-3">
                            <span>Role: {c.target_role}</span>
                            <span>Min: {c.required_egp} EGP</span>
                            <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {imps}</span>
                            <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3" /> {clks} ({ctr}% CTR)</span>
                            <span className="flex items-center gap-1"><Gift className="w-3 h-3" /> {claims}{c.total_vouchers ? `/${c.total_vouchers}` : ''} claimed</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(c, 'active')}
                              className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          {c.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(c, 'paused')}
                              className="py-1 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>Pause</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
