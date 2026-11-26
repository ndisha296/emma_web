import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Building2, Phone, Mail, MapPin, Save, CheckCircle2, Navigation } from 'lucide-react';

export default function CollectorProfile() {
  const { currentUser, updateCurrentUser } = useAuth();

  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [companyName, setCompanyName] = useState(currentUser?.company_name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [dropAddress, setDropAddress] = useState(currentUser?.drop_address || '');
  const [dropLat, setDropLat] = useState(currentUser?.drop_lat || 28.6139);
  const [dropLng, setDropLng] = useState(currentUser?.drop_lng || 77.2090);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  // Auto-detect GPS for collector permanent drop center
  const handleDetectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDropLat(pos.coords.latitude);
          setDropLng(pos.coords.longitude);
          if (!dropAddress) {
            setDropAddress(`Drop Center Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}`);
          }
        },
        () => {
          alert('Could not access current location. You can enter address manually.');
        }
      );
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCurrentUser({
        full_name: fullName,
        company_name: companyName,
        phone: phone,
        email: email,
        drop_address: dropAddress,
        drop_lat: Number(dropLat),
        drop_lng: Number(dropLng)
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="px-1">
        <h2 className="text-xl font-black text-gray-900">Collector / Recycler Profile</h2>
        <p className="text-xs text-gray-500">Manage business details and permanent on-site drop location</p>
      </div>

      {success && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Profile details & drop location updated in database!</span>
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Company / Recycling Agency Name *</label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 font-semibold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Owner / Manager Full Name *</label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 font-semibold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Contact Phone Number *</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 font-semibold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 font-semibold outline-none"
              />
            </div>
          </div>

          {/* PERMANENT DROP LOCATION */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex justify-between items-center mb-1">
              <label className="font-extrabold text-gray-900">
                Permanent On-Site Drop Location *
              </label>
              <button
                type="button"
                onClick={handleDetectLocation}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
              >
                <MapPin className="w-3 h-3 text-emerald-600" />
                <span>Auto-detect GPS</span>
              </button>
            </div>
            <p className="text-[11px] text-gray-500 mb-2">
              This permanent address will appear in household users' "On Site Drop Section" and interactive maps for direct drop-offs.
            </p>

            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                placeholder="e.g. EcoCenter Shed 12, Phase 4 Industrial Area"
                value={dropAddress}
                onChange={(e) => setDropAddress(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 font-semibold outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={dropLat}
                  onChange={(e) => setDropLat(parseFloat(e.target.value))}
                  className="w-full py-1.5 px-3 rounded-lg border border-gray-200 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={dropLng}
                  onChange={(e) => setDropLng(parseFloat(e.target.value))}
                  className="w-full py-1.5 px-3 rounded-lg border border-gray-200 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full mt-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Collector Profile</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
