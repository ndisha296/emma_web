import React, { useState } from 'react';
import { X, CheckCircle2, Copy, Check, ExternalLink, Flag, ShieldCheck, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { EmmaService } from '../../lib/supabaseClient';
import confetti from 'canvas-confetti';

export default function ClaimOfferModal({
  campaign,
  existingClaim = null,
  userId,
  onClose,
  onClaimSuccess
}) {
  const [claim, setClaim] = useState(existingClaim);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reported, setReported] = useState(false);

  if (!campaign) return null;

  const handleConfirmClaim = async () => {
    setError('');
    setClaiming(true);
    try {
      const result = await EmmaService.claimGreenHubOffer(userId, campaign.id);
      setClaim(result);
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.65 } });
      if (onClaimSuccess) onClaimSuccess(result);
    } catch (err) {
      setError(err.message || 'Unable to claim offer.');
    } finally {
      setClaiming(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    await EmmaService.reportGreenHubOffer(userId, campaign.id, reportReason.trim());
    setReported(true);
    setShowReport(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 max-h-[92vh] overflow-y-auto">
        {/* Banner */}
        <div className="relative h-44 bg-emerald-50">
          {campaign.banner_url ? (
            <img src={campaign.banner_url} alt={campaign.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">🎁</div>
          )}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-700 font-bold text-xs flex items-center justify-center shadow"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-black/70 text-white">
            Sponsored • {campaign.brand_name}
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <span className="text-xs font-extrabold text-emerald-700">{campaign.discount_text}</span>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">{campaign.title}</h3>
            {campaign.description && (
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{campaign.description}</p>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {claim ? (
            /* CLAIMED VOUCHER STATE */
            <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Voucher Unlocked & Saved to My Vouchers</span>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-emerald-100 inline-block shadow-sm">
                <QRCodeSVG value={claim.code} size={120} fgColor="#064e3b" />
              </div>

              <div className="flex items-center justify-center gap-2 bg-white py-2.5 px-4 rounded-xl border border-emerald-200">
                <span className="font-mono font-black text-sm text-emerald-900 tracking-wider">{claim.code}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(claim.code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {campaign.redeem_url && (
                <a
                  href={campaign.redeem_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <span>Go to {campaign.brand_name}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ) : (
            /* CONFIRMATION & TERMS STEP */
            <>
              <div className="bg-slate-50 rounded-2xl p-4 text-xs space-y-2 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">Threshold (Lifetime EGP):</span>
                  <span className="font-extrabold text-emerald-800">{campaign.required_egp} EGP (No points deducted)</span>
                </div>
                {campaign.valid_until && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" /> Valid till:</span>
                    <span className="font-bold text-slate-800">{new Date(campaign.valid_until).toLocaleDateString()}</span>
                  </div>
                )}
                {campaign.total_vouchers !== null && campaign.total_vouchers !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Remaining Stock:</span>
                    <span className="font-bold text-slate-800">
                      {Math.max(0, campaign.total_vouchers - (campaign.claimed_count || 0))} / {campaign.total_vouchers}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200/70">
                  <span className="font-bold text-slate-700 block mb-0.5">Terms & Redemption:</span>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {campaign.terms || `Honored directly by ${campaign.brand_name}. Present the generated code or QR at checkout.`}
                  </p>
                </div>
              </div>

              <button
                onClick={handleConfirmClaim}
                disabled={claiming}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
              >
                {claiming ? 'Verifying & Issuing Voucher...' : 'Confirm & Claim Offer'}
              </button>
            </>
          )}

          {/* Trust & Report Footer */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Vetted Sustainability Partner
            </span>
            {reported ? (
              <span className="text-emerald-700 font-semibold">Report submitted. Thank you.</span>
            ) : (
              <button
                type="button"
                onClick={() => setShowReport(!showReport)}
                className="hover:text-red-600 flex items-center gap-1 font-medium"
              >
                <Flag className="w-3 h-3" />
                <span>Report this offer</span>
              </button>
            )}
          </div>

          {showReport && (
            <form onSubmit={handleReportSubmit} className="space-y-2 pt-1">
              <input
                type="text"
                required
                placeholder="Reason (e.g. broken link, misleading sustainability claim)..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-emerald-500"
              />
              <button type="submit" className="py-1.5 px-3 rounded-lg bg-red-600 text-white text-[11px] font-bold">
                Submit Report
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
