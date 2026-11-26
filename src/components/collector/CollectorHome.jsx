import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import InteractiveMap from '../InteractiveMap';
import { optimizeRouteWithOrTools } from '../../lib/optimizationService';
import {
  MapPin,
  Clock,
  CheckCircle2,
  ChevronRight,
  Navigation,
  Layers,
  RefreshCw,
  Zap,
  Truck,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Sliders,
  CheckSquare,
  Square
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CollectorHome({ onNavigateToPickups }) {
  const { currentUser } = useAuth();
  const [availablePickups, setAvailablePickups] = useState([]);
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');

  // OR-Tools Optimization State
  const [selectedPickupIds, setSelectedPickupIds] = useState([]);
  const [optimizing, setOptimizing] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState(null);
  const [vehicleCapacity, setVehicleCapacity] = useState('500');
  const [startPointMode, setStartPointMode] = useState('drop_site'); // 'drop_site' or 'gps'
  const [collectorGps, setCollectorGps] = useState({ lat: 28.6139, lng: 77.2090 });

  const loadData = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const pickups = await EmmaService.getPickups({ status: 'pending' });
      setAvailablePickups(pickups);
      if (isInitial) {
        setSelectedPickupIds(pickups.map(p => p.id));
      }
      if (selectedPickup) {
        const stillOpen = pickups.find(p => p.id === selectedPickup.id);
        setSelectedPickup(stillOpen || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setCollectorGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      });
    }
    const interval = setInterval(() => loadData(false), 15000);
    return () => clearInterval(interval);
  }, []);

  const toggleSelectPickupForRoute = (id, e) => {
    e.stopPropagation();
    setSelectedPickupIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const selectAllPickups = () => {
    setSelectedPickupIds(availablePickups.map(p => p.id));
  };

  const handleRunOrToolsOptimization = async () => {
    const subset = availablePickups.filter(p => selectedPickupIds.includes(p.id));
    if (subset.length === 0) {
      alert('Please check at least one pickup to optimize.');
      return;
    }

    setOptimizing(true);
    try {
      const startLat = startPointMode === 'gps' 
        ? collectorGps.lat 
        : (currentUser?.drop_lat || 28.6139);
      const startLng = startPointMode === 'gps' 
        ? collectorGps.lng 
        : (currentUser?.drop_lng || 77.2090);

      const collectorConfig = {
        id: currentUser?.id,
        company_name: currentUser?.company_name || currentUser?.full_name,
        start_lat: startLat,
        start_lng: startLng,
        drop_address: currentUser?.drop_address
      };

      const result = await optimizeRouteWithOrTools({
        collector: collectorConfig,
        pickups: subset,
        vehicleCapacityKg: Number(vehicleCapacity)
      });

      setOptimizedResult(result);
      confetti({ particleCount: 75, spread: 65, origin: { y: 0.7 } });
    } catch (err) {
      alert(err.message || 'Route optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  const handleAcceptPickup = async (pickup) => {
    if (!currentUser) return;
    setAcceptingId(pickup.id);
    try {
      await EmmaService.updatePickup(pickup.id, {
        status: 'accepted',
        collector_id: currentUser.id,
        collector_name: currentUser.company_name || currentUser.full_name,
        collector_phone: currentUser.phone || ''
      });

      setActionSuccess(`Pickup from ${pickup.user_name} accepted! Redirecting to Accepted Pickups...`);
      setTimeout(() => {
        setActionSuccess('');
        onNavigateToPickups();
      }, 1500);
    } catch (err) {
      alert(err.message || 'Failed to accept pickup');
    } finally {
      setAcceptingId(null);
    }
  };

  const openGoogleMapsDirections = (lat, lng, label) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-gray-200 gap-3">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200 inline-block mb-1">
            Collector Dispatch & Map Radar
          </span>
          <h2 className="text-xl md:text-2xl font-black text-gray-900">
            Smart Route Radar ({availablePickups.length} Open Requests)
          </h2>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 transition flex items-center gap-1.5 text-xs font-bold shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Map</span>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs md:text-sm font-bold flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* ======================================================================= */}
      {/* GOOGLE OR-TOOLS SMART ROUTE OPTIMIZATION ENGINE CONTROL PANEL          */}
      {/* ======================================================================= */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 rounded-3xl p-5 md:p-6 text-white shadow-xl shadow-black/10 border border-emerald-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-emerald-800/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <Zap className="w-4 h-4 fill-emerald-400" />
              </span>
              <h3 className="font-black text-base md:text-lg text-white">
                Google OR-Tools Route Optimisation Engine
              </h3>
            </div>
            <p className="text-xs text-emerald-200/80 mt-1 max-w-xl">
              Solve the Vehicle Routing Problem (VRP) using road network distance matrices (OSRM), capacity constraints, and timing windows to minimize travel distance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRunOrToolsOptimization}
              disabled={optimizing || availablePickups.length === 0}
              className="py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-emerald-950 font-black text-xs md:text-sm shadow-lg shadow-emerald-500/25 flex items-center gap-2 transition disabled:opacity-50"
            >
              {optimizing ? (
                <div className="w-4 h-4 border-2 border-emerald-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-emerald-950" />
                  <span>Optimise Route Now</span>
                </>
              )}
            </button>

            {optimizedResult && (
              <button
                onClick={() => setOptimizedResult(null)}
                className="py-3 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition"
                title="Reset Route"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear Route</span>
              </button>
            )}
          </div>
        </div>

        {/* Optimisation Config Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
          <div>
            <label className="block text-emerald-200 font-bold mb-1">Starting Depot / Location</label>
            <select
              value={startPointMode}
              onChange={(e) => setStartPointMode(e.target.value)}
              className="w-full py-2 px-3 rounded-xl bg-emerald-900/60 border border-emerald-700/60 text-white font-semibold outline-none"
            >
              <option value="drop_site">Permanent Facility: {currentUser?.drop_address || 'Collector Hub'}</option>
              <option value="gps">Current GPS Location</option>
            </select>
          </div>

          <div>
            <label className="block text-emerald-200 font-bold mb-1">Vehicle Payload Capacity</label>
            <select
              value={vehicleCapacity}
              onChange={(e) => setVehicleCapacity(e.target.value)}
              className="w-full py-2 px-3 rounded-xl bg-emerald-900/60 border border-emerald-700/60 text-white font-semibold outline-none"
            >
              <option value="300">Small Van (300 kg)</option>
              <option value="500">Standard Truck (500 kg)</option>
              <option value="1000">Heavy Truck (1,000 kg)</option>
              <option value="2000">Multi-Axle Carrier (2,000 kg)</option>
            </select>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <span className="block text-emerald-200 font-bold mb-1">Pickups in Batch</span>
              <span className="font-extrabold text-white text-sm">
                {selectedPickupIds.length} of {availablePickups.length} selected
              </span>
            </div>
            <button
              onClick={selectAllPickups}
              className="text-xs font-bold text-emerald-300 hover:text-white underline pb-1"
            >
              Select All
            </button>
          </div>
        </div>

        {/* Optimized Output Summary Card */}
        {optimizedResult && (
          <div className="mt-4 pt-4 border-t border-emerald-800/60 animate-fade-in space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-white/10 p-3 rounded-2xl text-center border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-bold block">Optimized Stops</span>
                <span className="text-lg font-black text-white">{optimizedResult.total_stops} Stoppages</span>
              </div>
              <div className="bg-white/10 p-3 rounded-2xl text-center border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-bold block">Total Distance</span>
                <span className="text-lg font-black text-white">{optimizedResult.total_distance_km} km</span>
              </div>
              <div className="bg-white/10 p-3 rounded-2xl text-center border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-bold block">Est. Drive Time</span>
                <span className="text-lg font-black text-white">{optimizedResult.total_duration_minutes} mins</span>
              </div>
              <div className="bg-white/10 p-3 rounded-2xl text-center border border-white/10">
                <span className="text-[10px] text-emerald-200 uppercase font-bold block">Estimated Load</span>
                <span className="text-lg font-black text-white">{optimizedResult.total_waste_collected_kg} kg</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-emerald-900/60 p-3 rounded-2xl border border-emerald-700/60 text-xs">
              <span className="text-emerald-100 font-medium">
                Engine: <strong className="text-white">{optimizedResult.engine}</strong>. Numbered waypoints and real road polylines are plotted on the interactive map below.
              </span>
              {optimizedResult.google_maps_url && (
                <a
                  href={optimizedResult.google_maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-4 rounded-xl bg-white text-emerald-950 font-bold hover:bg-emerald-50 shrink-0 flex items-center gap-1.5 shadow-md"
                >
                  <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Open Full Route in Google Maps</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================================= */}
      {/* MAIN TWO-COLUMN WORKSPACE: MAP (LEFT) & PICKUP ACTIONS (RIGHT)         */}
      {/* ======================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: LARGE MAP (lg:col-span-8) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-4 border border-gray-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-extrabold text-gray-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>Collector Dispatch Radar (Map View)</span>
            </span>
            <span className="text-gray-500 font-medium">
              {optimizedResult ? 'Showing OR-Tools Route' : 'Tap any pin to inspect details'}
            </span>
          </div>

          <InteractiveMap
            center={[28.6139, 77.2090]}
            zoom={12}
            pickups={availablePickups}
            activePickup={selectedPickup}
            optimizedRoute={optimizedResult}
            onSelectPickup={(p) => setSelectedPickup(p)}
            className="h-[520px] w-full rounded-2xl border border-gray-200 shadow-inner"
          />

          {/* Sequential Stoppages Bar if route is active */}
          {optimizedResult && (
            <div className="pt-2">
              <h4 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider mb-2">
                Optimal Stop Sequence:
              </h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {optimizedResult.stops.map((stop, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-2.5 rounded-xl bg-slate-50 border border-gray-200 shrink-0 min-w-[140px] text-xs"
                  >
                    <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white ${stop.stop_number === 0 ? 'bg-slate-900' : 'bg-emerald-700'}`}>
                      {stop.stop_number === 0 ? 'START DEPOT' : `STOP #${stop.stop_number}`}
                    </span>
                    <p className="font-bold text-gray-900 mt-1 truncate">{stop.name}</p>
                    <p className="text-[10px] text-gray-500 truncate">{stop.address}</p>
                    <p className="text-[10px] text-emerald-700 font-bold mt-0.5">+{stop.estimated_arrival_minutes} mins</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: INSPECTOR & PICKUPS QUEUE (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-4">
          {/* INSPECTOR CARD IF PICKUP IS SELECTED */}
          {selectedPickup ? (
            <div className="bg-white rounded-3xl border-2 border-emerald-500 p-5 shadow-lg shadow-emerald-900/10 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Ready for Collection
                  </span>
                  <h4 className="text-base font-extrabold text-gray-900 mt-1">{selectedPickup.user_name}</h4>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    <span>{selectedPickup.address}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedPickup(null)}
                  className="text-gray-400 hover:text-gray-600 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {selectedPickup.photo_url && (
                <div className="relative">
                  <img
                    src={selectedPickup.photo_url}
                    alt="Waste to pick up"
                    className="w-full h-36 object-cover rounded-2xl border border-gray-100 shadow-sm"
                  />
                  <span className="absolute bottom-2 left-2 text-[10px] bg-black/70 text-white font-bold px-2 py-0.5 rounded-md backdrop-blur-sm">
                    User Waste Photo
                  </span>
                </div>
              )}

              <div className="bg-slate-50 rounded-2xl p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Categories:</span>
                  <span className="font-bold text-emerald-800">
                    {Array.isArray(selectedPickup.categories) ? selectedPickup.categories.join(', ') : 'All categories'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Available Timing:</span>
                  <span className="font-bold text-gray-900">{selectedPickup.available_timing}</span>
                </div>
                {selectedPickup.notes && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Notes:</span>
                    <span className="font-medium text-gray-800">{selectedPickup.notes}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => openGoogleMapsDirections(selectedPickup.lat, selectedPickup.lng, selectedPickup.address)}
                  className="py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Map Route</span>
                </button>

                <button
                  onClick={() => handleAcceptPickup(selectedPickup)}
                  disabled={acceptingId === selectedPickup.id}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {acceptingId === selectedPickup.id ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Accept Pickup</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs text-emerald-900">
              <p className="font-bold">Tip for Recyclers:</p>
              <p className="text-gray-600 mt-0.5">
                Click any pickup pin on the map or check items from the list below to run Google OR-Tools route calculation.
              </p>
            </div>
          )}

          {/* LIST OF AVAILABLE PICKUPS FOR ROUTING */}
          <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="text-xs font-black text-gray-900 uppercase tracking-wider">
                Available Requests Queue
              </h4>
              <span className="text-[11px] text-gray-400">{availablePickups.length} Available</span>
            </div>

            {availablePickups.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">No pending pickup requests</p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {availablePickups.map((item) => {
                  const isChecked = selectedPickupIds.includes(item.id);
                  const isInspected = selectedPickup?.id === item.id;

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedPickup(item)}
                      className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-2.5 ${
                        isInspected
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-gray-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      {/* Checkbox for route inclusion */}
                      <button
                        type="button"
                        onClick={(e) => toggleSelectPickupForRoute(item.id, e)}
                        className="text-emerald-700 hover:text-emerald-900 shrink-0 p-1"
                        title={isChecked ? 'Included in OR-Tools Route' : 'Excluded from Route'}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-300" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-xs text-gray-900 truncate">
                            {item.user_name}
                          </span>
                          <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                            {Array.isArray(item.categories) ? item.categories[0] : 'Waste'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">{item.address}</p>
                        <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{item.available_timing}</span>
                        </p>
                      </div>

                      <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
