import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, ExternalLink, Clock, Tag, ArrowUpRight, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function RewardCard({
  campaign,
  claim = null,
  onAction
}) {
  const [copied, setCopied] = useState(false);

  const now = new Date();
  const isExpired = campaign.valid_until && new Date(campaign.valid_until) < now;
  const isSoldOut =
    campaign.total_vouchers !== null &&
    campaign.total_vouchers !== undefined &&
    (campaign.claimed_count || 0) >= campaign.total_vouchers;

  const isUnavailable = (isExpired || isSoldOut) && !claim;

  const handleCopyCode = (e) => {
    e.stopPropagation();
    if (claim?.code) {
      navigator.clipboard.writeText(claim.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`min-w-[290px] md:min-w-0 snap-start bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shrink-0 ${
        isUnavailable
          ? 'border-slate-200 opacity-60'
          : claim
          ? 'border-emerald-300 shadow-sm hover:shadow-md'
          : 'border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-emerald-200'
      }`}
    >
      <div>
        {/* Banner Image */}
        <div className="relative h-40 bg-slate-100 overflow-hidden">
          {campaign.banner_url ? (
            <img
              src={campaign.banner_url}
              alt={campaign.title}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100">
              <Tag className="w-8 h-8 text-emerald-600/60" />
            </div>
          )}

          {/* Subtle Professional Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider bg-white/90 text-slate-700 backdrop-blur-md shadow-sm border border-white/60">
              Sponsored
            </span>

            {isUnavailable ? (
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-slate-800/90 text-white backdrop-blur-md">
                {isExpired ? 'Expired' : 'Fully Claimed'}
              </span>
            ) : claim ? (
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-emerald-600 text-white flex items-center gap-1 shadow-sm">
                <CheckCircle2 className="w-3 h-3" /> Claimed
              </span>
            ) : campaign.featured ? (
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-emerald-600/95 text-white flex items-center gap-1 shadow-sm backdrop-blur-md">
                <Sparkles className="w-3 h-3" /> Featured
              </span>
            ) : null}
          </div>
        </div>

        {/* Card Content */}
        <div className="p-5 space-y-3">
          {/* Brand + Category */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {campaign.logo_url ? (
                <img src={campaign.logo_url} alt={campaign.brand_name} className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {campaign.brand_name?.charAt(0) || 'B'}
                </div>
              )}
              <span className="text-xs font-semibold text-slate-700 truncate">{campaign.brand_name}</span>
            </div>
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60 shrink-0">
              {campaign.category || 'Sustainability'}
            </span>
          </div>

          {/* Discount & Headline */}
          <div>
            <span className="inline-block text-[11px] font-extrabold tracking-wide text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mb-1.5">
              {campaign.discount_text}
            </span>
            <h4 className="font-bold text-sm text-slate-900 leading-snug line-clamp-1">
              {campaign.title}
            </h4>
            {campaign.description && (
              <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">{campaign.description}</p>
            )}
          </div>

          {/* Validity & Voucher / Availability */}
          {claim ? (
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase text-emerald-700 block">Voucher Code</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono font-bold text-xs text-slate-900 truncate">{claim.code}</span>
                  <button onClick={handleCopyCode} className="text-emerald-700 hover:text-emerald-900" title="Copy code">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="bg-white p-1 rounded-lg border border-emerald-100 shrink-0">
                <QRCodeSVG value={claim.code} size={36} fgColor="#064e3b" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {campaign.valid_until
                  ? `Valid till ${new Date(campaign.valid_until).toLocaleDateString([], { day: 'numeric', month: 'short' })}`
                  : 'Ongoing offer'}
              </span>
              <span className="font-semibold text-emerald-700">Available Now</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-5 pb-5">
        {isUnavailable ? (
          <button
            disabled
            className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 font-semibold text-xs cursor-not-allowed"
          >
            {isExpired ? 'Offer Expired' : 'Fully Claimed'}
          </button>
        ) : claim ? (
          <div className="flex gap-2">
            <button
              onClick={() => onAction(campaign, claim)}
              className="flex-1 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs transition"
            >
              View Voucher
            </button>
            {campaign.redeem_url && (
              <a
                href={campaign.redeem_url}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1 transition"
              >
                <span>Visit</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        ) : (
          <button
            onClick={() => onAction(campaign, null)}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-1.5 transition"
          >
            <span>Claim Offer</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
