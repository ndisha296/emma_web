import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import InteractiveMap from '../InteractiveMap';
import { Clock, MapPin, Phone, CheckCircle2, ChevronRight, X, AlertTriangle, User, Navigation, Truck, RefreshCw } from 'lucide-react';

export default function UserPickups() {
  const { currentUser } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPickup, setSelectedPickup] = useState(null);

  const fetchPickups = async () => {
    if (!currentUser?.id) return;
    try {
      const data = await EmmaService.getPickups({ user_id: currentUser.id });
      setPickups(data);
      if (selectedPickup) {
        const refreshed = data.find(p => p.id === selectedPickup.id);
        if (refreshed) setSelectedPickup(refreshed);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickups();
    const interval = setInterval(fetchPickups, 4000); // Polling for real-time status updates
    return () => clearInterval(interval);
  }, [currentUser]);

  const openGoogleMaps = (lat, lng, label) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-xl font-black text-gray-900">Your Pickups</h2>
          <p className="text-xs text-gray-500">Track and manage your waste collection requests</p>
        </div>
        <button
          onClick={fetchPickups}
          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : pickups.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 text-2xl">
            📦
          </div>
          <h3 className="text-sm font-bold text-gray-800">No pickups placed yet</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            Go to the Home tab and tap "Request a pickup" to schedule your first waste pickup.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pickups.map((item) => {
            const isEnRoute = item.status === 'en_route';
            const isAccepted = item.status === 'accepted';
            const isCompleted = item.status === 'completed';

            return (
              <div
                key={item.id}
                onClick={() => setSelectedPickup(item)}
                className={`bg-white rounded-3xl border p-4 shadow-sm hover:shadow-md transition cursor-pointer ${
                  selectedPickup?.id === item.id 
                    ? 'border-emerald-500 ring-2 ring-emerald-100' 
                    : 'border-gray-100'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                      isEnRoute
                        ? 'bg-blue-100 text-blue-700 animate-pulse'
                        : isAccepted
                        ? 'bg-emerald-100 text-emerald-800'
                        : isCompleted
                        ? 'bg-gray-100 text-gray-600'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {isEnRoute ? '🚚 Collector On The Way' : item.status.toUpperCase()}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">
                      Placing: {new Date(item.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>

                <div className="flex gap-3">
                  {item.photo_url ? (
                    <img src={item.photo_url} alt="Waste" className="w-16 h-16 rounded-2xl object-cover border border-gray-100 shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-2xl flex items-center justify-center shrink-0">
                      ♻️
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 truncate">
                      Categories: {Array.isArray(item.categories) ? item.categories.join(', ') : 'Waste'}
                    </h4>
                    <p className="text-[11px] text-gray-500 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-gray-400" />
                      <span>{item.address}</span>
                    </p>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{item.available_timing}</span>
                    </p>
                  </div>
                </div>

                {/* Status bar */}
                <div className="mt-3 pt-2.5 border-t border-gray-50 flex items-center justify-between text-xs">
                  {item.collector_name ? (
                    <span className="font-semibold text-emerald-900 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Collector: {item.collector_name}</span>
                    </span>
                  ) : (
                    <span className="text-gray-400 text-[11px]">Awaiting collector acceptance...</span>
                  )}

                  <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-0.5">
                    View Details →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EXTENDED DETAILS MODAL */}
      {selectedPickup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-gray-100 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                  selectedPickup.status === 'en_route'
                    ? 'bg-blue-100 text-blue-700 animate-pulse'
                    : selectedPickup.status === 'accepted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selectedPickup.status === 'completed'
                    ? 'bg-gray-100 text-gray-600'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {selectedPickup.status === 'en_route' ? 'Collector On The Way' : selectedPickup.status.toUpperCase()}
                </span>
                <h3 className="font-extrabold text-gray-900 text-base mt-1">Extended Pickup Details</h3>
              </div>
              <button
                onClick={() => setSelectedPickup(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Photo preview */}
              {selectedPickup.photo_url && (
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                    Systematic Waste Photo
                  </label>
                  <img
                    src={selectedPickup.photo_url}
                    alt="Uploaded waste"
                    className="w-full h-48 object-cover rounded-2xl border border-gray-200 shadow-sm"
                  />
                </div>
              )}

              {/* Grid details */}
              <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Date & Time Placed:</span>
                  <span className="font-bold text-gray-800">{new Date(selectedPickup.created_at).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Selected Categories:</span>
                  <span className="font-bold text-emerald-800">
                    {Array.isArray(selectedPickup.categories) ? selectedPickup.categories.join(', ') : 'All waste'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Available Timing Slot:</span>
                  <span className="font-bold text-emerald-800">{selectedPickup.available_timing}</span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-gray-500 font-medium shrink-0">Pickup Address:</span>
                  <span className="font-bold text-gray-800 text-right ml-4">{selectedPickup.address}</span>
                </div>
                {selectedPickup.notes && (
                  <div className="flex justify-between items-start pt-1 border-t border-gray-200/50">
                    <span className="text-gray-500 font-medium">User Notes:</span>
                    <span className="font-medium text-gray-700 text-right ml-4">{selectedPickup.notes}</span>
                  </div>
                )}
              </div>

              {/* Collector Details Card if accepted */}
              {selectedPickup.collector_id ? (
                <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
                  <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-emerald-700" />
                    <span>Assigned Recycler / Collector</span>
                  </h4>
                  <div className="space-y-1 text-xs">
                    <p className="font-extrabold text-gray-900 text-sm">{selectedPickup.collector_name || 'Verified Collector'}</p>
                    {selectedPickup.collector_phone && (
                      <p className="text-emerald-800 font-semibold flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        <a href={`tel:${selectedPickup.collector_phone}`} className="underline">
                          {selectedPickup.collector_phone}
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  Your request is listed for nearby collectors. You will receive an instant notification as soon as a collector accepts your order!
                </div>
              )}

              {/* CRITICAL USER REQUIREMENT:
                  "In this section below a map will appear showing the live location of the collector in its way on a mini map when and only when the collector is coming to pick up his waste."
              */}
              {selectedPickup.status === 'en_route' ? (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-800">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping inline-block" />
                      <span>Live Collector Mini Map Tracking</span>
                    </div>
                    <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      On the way
                    </span>
                  </div>

                  <InteractiveMap
                    center={[
                      selectedPickup.collector_current_lat || selectedPickup.lat - 0.008,
                      selectedPickup.collector_current_lng || selectedPickup.lng - 0.008
                    ]}
                    zoom={14}
                    activePickup={selectedPickup}
                    collectorLiveLocation={{
                      lat: selectedPickup.collector_current_lat || selectedPickup.lat - 0.008,
                      lng: selectedPickup.collector_current_lng || selectedPickup.lng - 0.008
                    }}
                    className="h-64 w-full rounded-2xl border border-blue-200 shadow-md"
                  />

                  <p className="text-[11px] text-gray-500 text-center">
                    The collector is approaching your doorstep. Please keep the waste items ready!
                  </p>
                </div>
              ) : selectedPickup.status === 'accepted' ? (
                <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs text-emerald-800 text-center font-medium">
                  Pickup scheduled! The live tracking mini-map will automatically appear here once the collector clicks "On the way".
                </div>
              ) : null}

              <button
                onClick={() => setSelectedPickup(null)}
                className="w-full py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs transition"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
