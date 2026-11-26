import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService } from '../../lib/supabaseClient';
import { Calendar, Clock, MapPin, Building, Users, CheckCircle2, Navigation, ArrowRight, Sparkles, DollarSign, HeartHandshake } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function UserDrives() {
  const { currentUser } = useAuth();
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDrive, setSelectedDrive] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [registeredDrives, setRegisteredDrives] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  const loadDrives = async () => {
    setLoading(true);
    try {
      const data = await EmmaService.getDrives();
      setDrives(data);

      // Check which drives the user is registered for
      if (currentUser?.id) {
        const userRegistrations = [];
        for (const drive of data) {
          const participants = await EmmaService.getDriveParticipants(drive.id);
          const found = participants.some(p => p.user_id === currentUser.id || p.qr_code_id === currentUser.qr_code_id);
          if (found) userRegistrations.push(drive.id);
        }
        setRegisteredDrives(userRegistrations);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrives();
  }, [currentUser]);

  const openGoogleMaps = (lat, lng, label) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(label)}`;
    window.open(url, '_blank');
  };

  const handleRegister = async (drive) => {
    if (!currentUser) return;
    setRegistering(true);
    try {
      await EmmaService.registerForDrive({
        drive_id: drive.id,
        user_id: currentUser.id,
        full_name: currentUser.full_name,
        phone: currentUser.phone,
        qr_code_id: currentUser.qr_code_id,
        is_walk_in: false
      });

      confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });
      setRegisteredDrives(prev => [...prev, drive.id]);
      setToastMessage(`Successfully registered for ${drive.title}! Bring your User QR code to the drive.`);
      setTimeout(() => setToastMessage(''), 6000);
    } catch (err) {
      alert(err.message || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="px-1">
        <h2 className="text-xl font-black text-gray-900">Community Waste Drives</h2>
        <p className="text-xs text-gray-500">Join drives for schools, colleges & societies</p>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : drives.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3 text-2xl">
            🌱
          </div>
          <h3 className="text-sm font-bold text-gray-800">No active drives right now</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            Collectors regularly organize drives for schools, colleges and local societies. Check back soon!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {drives.map((drive) => {
            const isRegistered = registeredDrives.includes(drive.id);
            return (
              <div
                key={drive.id}
                onClick={() => setSelectedDrive(drive)}
                className="bg-white rounded-3xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      drive.is_paid
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {drive.is_paid ? <DollarSign className="w-3 h-3" /> : <HeartHandshake className="w-3 h-3" />}
                      <span>{drive.is_paid ? 'Paid Drive (Weight based)' : 'Social Welfare Drive'}</span>
                    </span>

                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {drive.target_type || 'Public'}
                    </span>
                  </div>

                  {isRegistered && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Registered
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-extrabold text-gray-900 leading-snug">{drive.title}</h3>
                
                <div className="mt-2 space-y-1 text-xs text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{drive.date} • {drive.timing}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>Organized by: <strong className="text-gray-800">{drive.organizer_company || drive.organizer_name}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{drive.location_name} - {drive.address}</span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-50 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>Categories: {Array.isArray(drive.categories) ? drive.categories.join(', ') : 'All waste'}</span>
                  <span>View Details & Register →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DRIVE EXTENDED DETAILS MODAL */}
      {selectedDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-gray-100 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                  selectedDrive.is_paid ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                }`}>
                  {selectedDrive.is_paid ? 'Paid Drive' : 'Social Welfare'}
                </span>
                <h3 className="font-extrabold text-gray-900 text-base mt-1">{selectedDrive.title}</h3>
              </div>
              <button
                onClick={() => setSelectedDrive(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {selectedDrive.banner_url && (
                <img
                  src={selectedDrive.banner_url}
                  alt="Drive banner"
                  className="w-full h-44 object-cover rounded-2xl border border-gray-200 shadow-sm"
                />
              )}

              <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Date:</span>
                  <span className="font-bold text-gray-900">{selectedDrive.date}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Timing:</span>
                  <span className="font-bold text-emerald-800">{selectedDrive.timing}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Organizer:</span>
                  <span className="font-bold text-gray-900">{selectedDrive.organizer_company || selectedDrive.organizer_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Drive Type:</span>
                  <span className="font-bold text-gray-900 capitalize">{selectedDrive.target_type || 'Public'} community drive</span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-gray-500 font-medium shrink-0">Location:</span>
                  <span className="font-bold text-gray-900 text-right ml-4">{selectedDrive.location_name}, {selectedDrive.address}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">Accepted Categories:</span>
                  <span className="font-bold text-emerald-800">
                    {Array.isArray(selectedDrive.categories) ? selectedDrive.categories.join(', ') : 'All categories'}
                  </span>
                </div>
              </div>

              {selectedDrive.is_paid ? (
                <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950">
                  <div className="font-extrabold flex items-center gap-1 text-emerald-800 mb-1">
                    <DollarSign className="w-4 h-4" />
                    <span>Weight-Based Payout Drive</span>
                  </div>
                  <p className="text-gray-600">
                    Participants will be paid according to the weight and quality of waste brought to the drive. Total pool: ₹{selectedDrive.total_budget || 0} (or ₹{selectedDrive.rate_per_kg || 0}/kg).
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-xs text-purple-950">
                  <div className="font-extrabold flex items-center gap-1 text-purple-800 mb-1">
                    <HeartHandshake className="w-4 h-4" />
                    <span>Social Welfare Drive</span>
                  </div>
                  <p className="text-gray-600">
                    This is a community welfare recycling drive. All proceeds and materials go towards sustainable waste management and zero-landfill initiatives.
                  </p>
                </div>
              )}

              {/* ACTION BUTTONS: Go to Location on Google Maps + Register */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => openGoogleMaps(selectedDrive.lat || 28.6139, selectedDrive.lng || 77.2090, selectedDrive.location_name)}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Navigation className="w-4 h-4 text-emerald-400" />
                  <span>Go to Location (Google Maps)</span>
                </button>

                {registeredDrives.includes(selectedDrive.id) ? (
                  <div className="w-full py-3 px-4 rounded-xl bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center justify-center gap-2 border border-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>You are Registered! Show your QR code at the drive.</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRegister(selectedDrive)}
                    disabled={registering}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/25 transition disabled:opacity-50"
                  >
                    {registering ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Register for this Drive</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
