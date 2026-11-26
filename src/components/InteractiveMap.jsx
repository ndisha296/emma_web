import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, ExternalLink, MapPin } from 'lucide-react';

// Custom SVG Icons for Leaflet markers
const createEcoIcon = (color, label) => {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 34px;
        height: 34px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      ">
        <div style="
          transform: rotate(45deg);
          color: white;
          font-size: 11px;
          font-weight: bold;
          text-align: center;
        ">
          ${label || '●'}
        </div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -30]
  });
};

const createNumberedStopIcon = (num, isDepot = false) => {
  return L.divIcon({
    className: 'numbered-stop-marker',
    html: `
      <div style="
        background-color: ${isDepot ? '#0f172a' : '#059669'};
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 13px;
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      ">
        ${isDepot ? '🚚' : num}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
};

const collectorLiveIcon = L.divIcon({
  className: 'live-collector-marker',
  html: `
    <div style="position: relative; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
      <div style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background: #10b981; opacity: 0.4; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
      <div style="background: #065f46; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">
        🚚
      </div>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 20]
});

// Component to dynamically recenter the map when points change
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, zoom || 13);
    }
  }, [center, zoom, map]);
  return null;
}

export default function InteractiveMap({
  center = [28.6139, 77.2090],
  zoom = 13,
  pickups = [],
  collectors = [],
  drives = [],
  activePickup = null,
  collectorLiveLocation = null,
  optimizedRoute = null, // Holds Google OR-Tools optimization result
  onSelectPickup = null,
  className = "h-96 w-full rounded-2xl overflow-hidden shadow-inner border border-gray-200"
}) {
  const resolvedCenter = (activePickup && activePickup.lat && activePickup.lng)
    ? [activePickup.lat, activePickup.lng]
    : center;

  const openGoogleMapsDirections = (lat, lng, label = 'Destination') => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={resolvedCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <ChangeView center={resolvedCenter} zoom={zoom} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 1. Pickups Markers */}
        {pickups.map((pickup) => {
          if (!pickup.lat || !pickup.lng) return null;
          const isSelected = activePickup && activePickup.id === pickup.id;
          const isAccepted = pickup.status === 'accepted' || pickup.status === 'en_route';
          const iconColor = isSelected ? '#047857' : (isAccepted ? '#2563eb' : '#10b981');

          return (
            <Marker
              key={pickup.id}
              position={[pickup.lat, pickup.lng]}
              icon={createEcoIcon(iconColor, '📦')}
              eventHandlers={{
                click: () => onSelectPickup && onSelectPickup(pickup)
              }}
            >
              <Popup>
                <div className="p-1 min-w-[190px]">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded text-white ${isAccepted ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                      {pickup.status.toUpperCase()}
                    </span>
                    <span className="text-xs font-bold text-gray-800">{pickup.user_name || 'Pickup'}</span>
                  </div>
                  <p className="text-xs text-gray-600 mb-1 line-clamp-2">{pickup.address}</p>
                  <p className="text-[11px] text-gray-500 font-medium">Categories: {Array.isArray(pickup.categories) ? pickup.categories.join(', ') : 'Waste'}</p>
                  <p className="text-[11px] text-emerald-700 font-semibold mb-2">Timing: {pickup.available_timing}</p>

                  <button
                    onClick={() => openGoogleMapsDirections(pickup.lat, pickup.lng, pickup.address)}
                    className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 shadow-sm"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Navigate (Google Maps)</span>
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 2. Permanent Collector Drop Sites */}
        {collectors.map((collector) => {
          if (!collector.drop_lat || !collector.drop_lng) return null;
          return (
            <Marker
              key={collector.id}
              position={[collector.drop_lat, collector.drop_lng]}
              icon={createEcoIcon('#f59e0b', '🏭')}
            >
              <Popup>
                <div className="p-1 min-w-[180px]">
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                    Drop Center
                  </span>
                  <h4 className="text-xs font-bold text-gray-900 mt-1">{collector.company_name || collector.full_name}</h4>
                  <p className="text-xs text-gray-600 mb-2">{collector.drop_address}</p>
                  <button
                    onClick={() => openGoogleMapsDirections(collector.drop_lat, collector.drop_lng, collector.drop_address)}
                    className="w-full py-1 px-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Drop Off Here (Google Maps)</span>
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 3. Community Drives */}
        {drives.map((drive) => {
          if (!drive.lat || !drive.lng) return null;
          return (
            <Marker
              key={drive.id}
              position={[drive.lat, drive.lng]}
              icon={createEcoIcon('#8b5cf6', '🌱')}
            >
              <Popup>
                <div className="p-1 min-w-[180px]">
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-purple-600 text-white">
                    {drive.is_paid ? 'Paid Drive' : 'Social Welfare'}
                  </span>
                  <h4 className="text-xs font-bold text-gray-900 mt-1">{drive.title}</h4>
                  <p className="text-[11px] text-gray-500">{drive.date} • {drive.timing}</p>
                  <p className="text-xs text-gray-600 mb-2">{drive.address}</p>
                  <button
                    onClick={() => openGoogleMapsDirections(drive.lat, drive.lng, drive.location_name)}
                    className="w-full py-1 px-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Get Route (Google Maps)</span>
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 4. Live Collector Marker when en route */}
        {collectorLiveLocation && (
          <Marker
            position={[collectorLiveLocation.lat, collectorLiveLocation.lng]}
            icon={collectorLiveIcon}
          >
            <Popup>
              <div className="text-xs font-bold text-emerald-800">
                🚚 Collector Live Location (On the way!)
              </div>
            </Popup>
          </Marker>
        )}

        {/* 5. GOOGLE OR-TOOLS OPTIMIZED ROUTE DISPLAY */}
        {optimizedRoute && optimizedRoute.stops && (
          <>
            {/* Draw Real Road Polyline Geometry */}
            {optimizedRoute.route_geometry && optimizedRoute.route_geometry.length > 1 && (
              <Polyline
                positions={optimizedRoute.route_geometry}
                color="#059669"
                weight={5}
                opacity={0.85}
              />
            )}

            {/* Draw Numbered Stop Waypoints */}
            {optimizedRoute.stops.map((stop, idx) => (
              <Marker
                key={`opt_stop_${idx}`}
                position={[stop.lat, stop.lng]}
                icon={createNumberedStopIcon(stop.stop_number, stop.stop_number === 0)}
              >
                <Popup>
                  <div className="p-1 min-w-[180px]">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded text-white ${stop.stop_number === 0 ? 'bg-slate-900' : 'bg-emerald-700'}`}>
                        {stop.stop_number === 0 ? 'START DEPOT' : `STOP #${stop.stop_number}`}
                      </span>
                      <span className="text-xs font-bold text-gray-900">{stop.name}</span>
                    </div>
                    <p className="text-xs text-gray-600 mb-1">{stop.address}</p>
                    <p className="text-[11px] text-emerald-800 font-bold">
                      Est. Arrival: +{stop.estimated_arrival_minutes} mins ({stop.cumulative_distance_km} km)
                    </p>
                    {stop.cumulative_load_kg > 0 && (
                      <p className="text-[10px] text-gray-500 font-medium">
                        Vehicle Load: {stop.cumulative_load_kg} kg
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </>
        )}
      </MapContainer>

      {/* Map Legend Overlay */}
      <div className="absolute bottom-2 left-2 z-[400] bg-white/95 backdrop-blur-sm p-2 rounded-xl border border-gray-200 shadow-md text-[10px] flex items-center gap-3">
        <span className="flex items-center gap-1 font-semibold text-emerald-800">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Pickup
        </span>
        <span className="flex items-center gap-1 font-semibold text-amber-800">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Drop Hub
        </span>
        <span className="flex items-center gap-1 font-semibold text-purple-800">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span> Drive
        </span>
        {optimizedRoute && (
          <span className="flex items-center gap-1 font-extrabold text-emerald-700 border-l border-gray-200 pl-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block animate-pulse"></span> OR-Tools Route Active
          </span>
        )}
      </div>
    </div>
  );
}
