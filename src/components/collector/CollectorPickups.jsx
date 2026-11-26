import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import { Navigation, Phone, Clock, MapPin, CheckCircle2, ChevronRight, X, User, AlertCircle, Truck, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CollectorPickups() {
  const { currentUser } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const loadData = async (isInitial = false) => {
    if (!currentUser?.id) return;
    if (isInitial) setLoading(true);
    try {
      const data = await EmmaService.getPickups({ collector_id: currentUser.id });
      setPickups(data);
      if (selectedPickup) {
        const refreshed = data.find(p => p.id === selectedPickup.id);
        if (refreshed) setSelectedPickup(refreshed);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
    const interval = setInterval(() => loadData(false), 8000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const openGoogleMapsDirections = (lat, lng, label) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  const handleStartJourney = async (pickup) => {
    setUpdatingId(pickup.id);
    try {
      // Capture collector's current GPS location or set nearby offset to simulate real-time tracking
      let curLat = pickup.lat - 0.008;
      let curLng = pickup.lng - 0.008;

      if (navigator.geolocation) {
        try {
          const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 }));
          curLat = pos.coords.latitude;
          curLng = pos.coords.longitude;
        } catch (e) {
          // fallback to offset
        }
      }

      await EmmaService.updatePickup(pickup.id, {
        status: 'en_route',
        collector_current_lat: curLat,
        collector_current_lng: curLng
      });

      setToastMsg(`Status updated: On the way! User's live mini-map tracking is now active.`);
      setTimeout(() => setToastMsg(''), 5000);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkCompleted = async (pickup) => {
    setUpdatingId(pickup.id);
    try {
      await EmmaService.updatePickup(pickup.id, {
        status: 'completed'
      });
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      setToastMsg(`Pickup marked as completed! Great job recycling.`);
      setTimeout(() => setToastMsg(''), 5000);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to complete pickup');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="px-1">
        <h2 className="text-xl font-black text-gray-900">Accepted Pickups</h2>
        <p className="text-xs text-gray-500">Pickups scheduled for collection with verified timing</p>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : pickups.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 text-2xl">
            🚚
          </div>
          <h3 className="text-sm font-bold text-gray-800">No accepted pickups yet</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            Switch to the Radar Home tab to view open user requests on the map and accept pickups.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pickups.map((item) => {
            const isEnRoute = item.status === 'en_route';
            const isCompleted = item.status === 'completed';

            return (
              <div
                key={item.id}
                onClick={() => setSelectedPickup(item)}
                className={`bg-white rounded-3xl border p-4 shadow-sm hover:shadow-md transition cursor-pointer ${
                  selectedPickup?.id === item.id ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-gray-100'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    isEnRoute 
                      ? 'bg-blue-100 text-blue-700 animate-pulse' 
                      : isCompleted 
                      ? 'bg-gray-100 text-gray-600' 
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {isEnRoute ? '🚚 En Route (Live on User Map)' : item.status.toUpperCase()}
                  </span>

                  <span className="text-[11px] text-gray-400 font-medium">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex gap-3">
                  {item.photo_url ? (
                    <img src={item.photo_url} alt="Waste" className="w-16 h-16 rounded-2xl object-cover border border-gray-100 shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-2xl flex items-center justify-center shrink-0">
                      📦
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 truncate">
                      {item.user_name}
                    </h4>
                    <p className="text-[11px] text-emerald-700 font-bold truncate mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>Slot: {item.available_timing}</span>
                    </p>
                    <p className="text-[11px] text-gray-500 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-gray-400" />
                      <span>{item.address}</span>
                    </p>
                  </div>
                </div>

                {/* Quick actions on card */}
                <div className="mt-3 pt-2.5 border-t border-gray-50 flex items-center justify-between">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openGoogleMapsDirections(item.lat, item.lng, item.address);
                    }}
                    className="py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Take me here</span>
                  </button>

                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-0.5">
                    View Details →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EXTENDED DETAILS MODAL FOR COLLECTOR */}
      {selectedPickup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-gray-100 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {selectedPickup.status.toUpperCase()}
                </span>
                <h3 className="font-extrabold text-gray-900 text-base mt-1">Pickup Verification Details</h3>
              </div>
              <button
                onClick={() => setSelectedPickup(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Photo uploaded by user */}
              {selectedPickup.photo_url ? (
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    User Uploaded Waste Photo
                  </label>
                  <img
                    src={selectedPickup.photo_url}
                    alt="Waste photo"
                    className="w-full h-44 object-cover rounded-2xl border border-gray-200 shadow-sm"
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-2xl text-xs text-gray-400 text-center">
                  No photo attached by user
                </div>
              )}

              {/* User and Timing Information */}
              <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">User Name:</span>
                  <span className="font-bold text-gray-900 text-sm">{selectedPickup.user_name}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Phone Number:</span>
                  <a
                    href={`tel:${selectedPickup.user_phone}`}
                    className="font-bold text-emerald-700 underline flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{selectedPickup.user_phone || 'N/A'}</span>
                  </a>
                </div>

                {/* CRITICAL NOTE: Collector cannot go at random timing! */}
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Mandatory Available Timing Slot:</span>
                  </div>
                  <p className="text-xs font-bold text-gray-900">{selectedPickup.available_timing}</p>
                  <p className="text-[10px] text-amber-700 mt-0.5">
                    * Please collect waste during the requested time window only.
                  </p>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Waste Categories:</span>
                  <span className="font-bold text-emerald-800">
                    {Array.isArray(selectedPickup.categories) ? selectedPickup.categories.join(', ') : 'All categories'}
                  </span>
                </div>

                <div className="flex justify-between items-start">
                  <span className="text-gray-500 font-medium shrink-0">Pickup Address:</span>
                  <span className="font-bold text-gray-900 text-right ml-4">{selectedPickup.address}</span>
                </div>

                {selectedPickup.notes && (
                  <div className="flex justify-between items-start pt-1 border-t border-gray-200/50">
                    <span className="text-gray-500 font-medium">User Notes:</span>
                    <span className="font-medium text-gray-700 text-right ml-4">{selectedPickup.notes}</span>
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS: Take Me Here + Journey Progression */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => openGoogleMapsDirections(selectedPickup.lat, selectedPickup.lng, selectedPickup.address)}
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Navigation className="w-4 h-4 text-emerald-400" />
                  <span>Take Me Here (Google Maps Route Navigation)</span>
                </button>

                {selectedPickup.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleStartJourney(selectedPickup)}
                    disabled={updatingId === selectedPickup.id}
                    className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/25 transition disabled:opacity-50"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Start Journey / I'm On The Way (Activates User Live Map)</span>
                  </button>
                )}

                {selectedPickup.status === 'en_route' && (
                  <button
                    type="button"
                    onClick={() => handleMarkCompleted(selectedPickup)}
                    disabled={updatingId === selectedPickup.id}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition disabled:opacity-50"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Mark Waste Collection Completed</span>
                  </button>
                )}

                {selectedPickup.status === 'completed' && (
                  <div className="p-3 bg-gray-100 rounded-xl text-center text-xs font-bold text-gray-600">
                    Collection Completed & Archived
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
