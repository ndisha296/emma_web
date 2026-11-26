import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import { User, Phone, Mail, Save, CheckCircle2, Shield, Copy, Check, Gift, ExternalLink } from 'lucide-react';

export default function UserProfile() {
  const { currentUser, updateCurrentUser } = useAuth();

  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedVoucherId, setCopiedVoucherId] = useState(null);
  const [success, setSuccess] = useState(false);
  const [vouchers, setVouchers] = useState([]);

  const loadVouchers = async () => {
    if (currentUser?.id) {
      const claims = await EmmaService.getUserVoucherClaims(currentUser.id);
      setVouchers(claims);
    }
  };

  useEffect(() => {
    loadVouchers();
  }, [currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCurrentUser({
        full_name: fullName,
        phone: phone,
        email: email
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyQrId = () => {
    if (currentUser?.qr_code_id) {
      navigator.clipboard.writeText(currentUser.qr_code_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const qrPayload = JSON.stringify({
    type: 'EMMA_USER_PASS',
    userId: currentUser?.id,
    qrId: currentUser?.qr_code_id,
    name: currentUser?.full_name,
    phone: currentUser?.phone
  });

  return (
    <div className="space-y-8 pb-10">
      <div className="px-1">
        <h2 className="text-xl md:text-2xl font-black text-slate-900">Profile, QR Pass & My Vouchers</h2>
        <p className="text-xs text-slate-500">Your digital recycling identity and claimed Green Hub rewards</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: UNIQUE USER QR CODE CARD */}
        <div className="lg:col-span-5 bg-gradient-to-br from-emerald-800 to-emerald-950 rounded-3xl p-6 text-white text-center shadow-lg shadow-emerald-900/15 relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-[10px] font-bold uppercase tracking-wider mb-4 border border-emerald-600/40">
              <Shield className="w-3 h-3" />
              Official EMMA Contributor QR Pass
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-xl shadow-black/20 border-4 border-white mb-3">
              <QRCodeSVG
                value={qrPayload}
                size={170}
                level="H"
                includeMargin={false}
                fgColor="#064e3b"
              />
            </div>

            <h3 className="text-base font-extrabold">{currentUser?.full_name}</h3>

            <div className="mt-2 flex items-center gap-2 bg-emerald-900/80 px-3 py-1.5 rounded-xl border border-emerald-700/50">
              <span className="font-mono text-xs text-emerald-200 font-bold tracking-wider">
                {currentUser?.qr_code_id}
              </span>
              <button
                onClick={handleCopyQrId}
                className="text-emerald-300 hover:text-white p-1"
                title="Copy QR ID"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <p className="text-[11px] text-emerald-200/80 mt-3 max-w-xs leading-relaxed">
              Show this QR code to the drive organizer at schools, colleges, or community drives to check in and record your waste weight.
            </p>
          </div>
        </div>

        {/* RIGHT: EDITABLE PROFILE FORM */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-600" />
            <span>Editable User Details</span>
          </h3>

          {success && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Profile saved to database successfully!</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 font-semibold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 font-semibold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 font-semibold outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {saving ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Profile Changes</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* MY VOUCHERS SECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Gift className="w-5 h-5 text-emerald-600" />
              <span>My Vouchers ({vouchers.length})</span>
            </h3>
            <p className="text-xs text-slate-500">Rewards you have claimed from the EMMA Green Hub</p>
          </div>
        </div>

        {vouchers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
            You haven't claimed any Green Hub vouchers yet. Earn EMMA Green Points by recycling and claim rewards on your Main Dashboard!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vouchers.map((v) => {
              const camp = v.green_hub_campaigns || {};
              return (
                <div key={v.id} className="bg-white rounded-3xl border border-emerald-200/80 p-5 shadow-sm flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {camp.brand_name || 'Partner'}
                      </span>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-1.5">
                        {camp.title || 'Green Hub Reward'}
                      </h4>
                      <p className="text-xs font-bold text-emerald-700">{camp.discount_text}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Claimed {new Date(v.claimed_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="bg-emerald-50 p-1.5 rounded-xl border border-emerald-100 shrink-0">
                      <QRCodeSVG value={v.code} size={56} fgColor="#064e3b" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
                    <span className="font-mono font-black text-xs text-slate-900">{v.code}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(v.code);
                        setCopiedVoucherId(v.id);
                        setTimeout(() => setCopiedVoucherId(null), 2000);
                      }}
                      className="text-emerald-700 hover:text-emerald-900 text-xs font-bold flex items-center gap-1"
                    >
                      {copiedVoucherId === v.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedVoucherId === v.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {camp.redeem_url && (
                    <a
                      href={camp.redeem_url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <span>Use on Brand Site</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
