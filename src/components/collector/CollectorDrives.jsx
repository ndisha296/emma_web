import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EmmaService, uploadWastePhoto } from '../../lib/supabaseClient';
import QrScannerModal from './QrScannerModal';
import { Plus, Calendar, Clock, MapPin, Users, DollarSign, HeartHandshake, Upload, CheckCircle2, ChevronRight, X, QrCode, UserPlus, Scale, Calculator } from 'lucide-react';
import confetti from 'canvas-confetti';

const WASTE_CATEGORIES = [
  'E-Waste / Expired Machines',
  'Plastic Scrap & Bottles',
  'Glassware & Bottles',
  'Cardboard & Paper',
  'Metals & Copper Cables',
  'Large Home Appliances'
];

export default function CollectorDrives() {
  const { currentUser } = useAuth();
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal 1: Create Drive
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [driveTitle, setDriveTitle] = useState('');
  const [targetType, setTargetType] = useState('school'); // school, college, society, public
  const [selectedCategories, setSelectedCategories] = useState(['E-Waste / Expired Machines']);
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [driveLat, setDriveLat] = useState(28.6139);
  const [driveLng, setDriveLng] = useState(77.2090);
  const [driveDate, setDriveDate] = useState('');
  const [driveTiming, setDriveTiming] = useState('09:00 AM - 02:00 PM');
  const [isPaid, setIsPaid] = useState(false);
  const [ratePerKg, setRatePerKg] = useState('15');
  const [totalBudget, setTotalBudget] = useState('5000');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [creating, setCreating] = useState(false);

  // Modal 2: Drive Participants & Weight Distribution Manager
  const [activeDrive, setActiveDrive] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [distributeAmount, setDistributeAmount] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const loadDrives = async () => {
    setLoading(true);
    try {
      const allDrives = await EmmaService.getDrives();
      // Filter or sort
      setDrives(allDrives);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrives();
  }, [currentUser]);

  const loadDriveParticipants = async (driveId) => {
    setLoadingParticipants(true);
    try {
      const data = await EmmaService.getDriveParticipants(driveId);
      setParticipants(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingParticipants(false);
    }
  };

  const openDriveManager = (drive) => {
    setActiveDrive(drive);
    setDistributeAmount(drive.total_budget ? String(drive.total_budget) : '5000');
    loadDriveParticipants(drive.id);
  };

  const handleBannerSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const toggleCategory = (cat) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    if (!driveTitle || !locationName || !locationAddress || !driveDate) {
      alert('Please fill in all required fields.');
      return;
    }

    setCreating(true);
    try {
      let bannerUrl = '';
      if (bannerFile) {
        bannerUrl = await uploadWastePhoto(bannerFile);
      }

      await EmmaService.createDrive({
        organizer_id: currentUser?.id,
        organizer_name: currentUser?.full_name,
        organizer_company: currentUser?.company_name || currentUser?.full_name,
        organizer_phone: currentUser?.phone,
        title: driveTitle,
        target_type: targetType,
        categories: selectedCategories,
        location_name: locationName,
        address: locationAddress,
        lat: driveLat,
        lng: driveLng,
        date: driveDate,
        timing: driveTiming,
        banner_url: bannerUrl,
        is_paid: isPaid,
        rate_per_kg: isPaid ? Number(ratePerKg) : 0,
        total_budget: isPaid ? Number(totalBudget) : 0
      });

      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      setShowCreateModal(false);
      setToastMsg('Waste drive published successfully! It is now visible to all users.');
      setTimeout(() => setToastMsg(''), 5000);
      loadDrives();
    } catch (err) {
      alert(err.message || 'Failed to create drive');
    } finally {
      setCreating(false);
    }
  };

  // Add Walk-in participant
  const handleAddManualParticipant = async (e) => {
    e.preventDefault();
    if (!manualName.trim() || !activeDrive) return;

    try {
      await EmmaService.registerForDrive({
        drive_id: activeDrive.id,
        user_id: null,
        full_name: manualName.trim(),
        phone: manualPhone.trim() || 'N/A',
        qr_code_id: 'WALKIN-' + Math.floor(1000 + Math.random() * 9000),
        is_walk_in: true,
        waste_weight_kg: 0
      });
      setManualName('');
      setManualPhone('');
      setShowManualModal(false);
      loadDriveParticipants(activeDrive.id);
    } catch (err) {
      alert(err.message || 'Failed to add participant');
    }
  };

  // Handle QR scan success
  const handleQrScanned = async (scannedData) => {
    if (!activeDrive) return;
    try {
      // Find if already registered
      const existing = participants.find(p => p.qr_code_id === scannedData.qrCodeId || (scannedData.userId && p.user_id === scannedData.userId));
      if (existing) {
        alert(`User ${existing.full_name} is already registered! You can now record their weight.`);
        return;
      }

      await EmmaService.registerForDrive({
        drive_id: activeDrive.id,
        user_id: scannedData.userId || null,
        full_name: scannedData.fullName || 'Verified Contributor',
        phone: scannedData.phone || 'N/A',
        qr_code_id: scannedData.qrCodeId,
        is_walk_in: false,
        waste_weight_kg: 0
      });

      alert(`Scanned & Verified: ${scannedData.fullName} successfully added to this drive!`);
      loadDriveParticipants(activeDrive.id);
    } catch (err) {
      alert(err.message || 'Failed to register scanned participant');
    }
  };

  // Update contributor weight
  const handleWeightChange = async (participantId, weightVal) => {
    const numWeight = parseFloat(weightVal) || 0;
    // Calculate individual payout if rate per kg is configured
    const payout = (activeDrive?.is_paid && activeDrive.rate_per_kg) 
      ? numWeight * activeDrive.rate_per_kg 
      : 0;

    await EmmaService.updateParticipantWeight(participantId, numWeight, payout);
    // update local state
    setParticipants(prev => prev.map(p => p.id === participantId ? { ...p, waste_weight_kg: numWeight, payout_amount: payout } : p));
  };

  // Distribute lump sum pool across all participants by weight
  const handleDistributePool = async () => {
    if (!activeDrive) return;
    const pool = parseFloat(distributeAmount);
    if (isNaN(pool) || pool <= 0) {
      alert('Please enter a valid distribution amount.');
      return;
    }

    const res = await EmmaService.distributeDriveBudget(activeDrive.id, pool);
    if (!res.success) {
      alert(res.message);
      return;
    }

    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    alert(`Successfully distributed ₹${pool} across contributors proportional to their collected weight!`);
    loadDriveParticipants(activeDrive.id);
  };

  const totalCollectedWeight = participants.reduce((sum, p) => sum + (Number(p.waste_weight_kg) || 0), 0);
  const totalPaidOut = participants.reduce((sum, p) => sum + (Number(p.payout_amount) || 0), 0);

  return (
    <div className="space-y-4 pb-20">
      {/* Header with Create Drive button */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-xl font-black text-gray-900">Waste Drives Portal</h2>
          <p className="text-xs text-gray-500">Organize drives for schools, colleges & societies</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-700/20 transition"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Create Drive</span>
        </button>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Drives List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : drives.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 text-2xl">
            🌱
          </div>
          <h3 className="text-sm font-bold text-gray-800">No drives organized yet</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            Click "Create Drive" to host an e-waste or recycling drive for local schools, colleges, or residential societies!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {drives.map((drive) => (
            <div
              key={drive.id}
              onClick={() => openDriveManager(drive)}
              className="bg-white rounded-3xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                  drive.is_paid ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                }`}>
                  {drive.is_paid ? <DollarSign className="w-3 h-3" /> : <HeartHandshake className="w-3 h-3" />}
                  <span>{drive.is_paid ? 'Paid Drive (Weight Payout)' : 'Social Welfare Drive'}</span>
                </span>

                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                  {drive.target_type || 'Public'}
                </span>
              </div>

              <h3 className="text-sm font-extrabold text-gray-900 leading-snug">{drive.title}</h3>

              <div className="mt-2 space-y-1 text-xs text-gray-600">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{drive.date} • {drive.timing}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{drive.location_name} - {drive.address}</span>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-50 flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>Categories: {Array.isArray(drive.categories) ? drive.categories.join(', ') : 'All waste'}</span>
                <span className="flex items-center gap-1">
                  <span>Manage Contributors & Weight</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: CREATE A DRIVE */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-gray-100 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-extrabold text-gray-900 text-lg">Create a Waste Drive</h3>
                <p className="text-xs text-gray-500">Organize a community collection drive</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDrive} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-bold text-gray-800 mb-1">Drive Name / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Modern School Mega E-Waste Drive"
                  value={driveTitle}
                  onChange={(e) => setDriveTitle(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">Target Entity / Host *</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold bg-white"
                >
                  <option value="school">School Campus</option>
                  <option value="college">College / University</option>
                  <option value="society">Residential Society / Apartment Complex</option>
                  <option value="public">Public Community Center</option>
                </select>
              </div>

              {/* Categories */}
              <div>
                <label className="block font-bold text-gray-800 mb-1">Waste Categories Collected *</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {WASTE_CATEGORIES.map(cat => {
                    const sel = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`p-2 rounded-xl border text-left text-[11px] font-bold transition ${
                          sel ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-white border-gray-200 text-gray-600'
                        }`}
                      >
                        {sel ? '✓ ' : '+ '}{cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Location details */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Venue / Landmark Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DPS Main Auditorium"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Address *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sector 12, RK Puram"
                    value={locationAddress}
                    onChange={(e) => setLocationAddress(e.target.value)}
                    className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Date & Timing */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={driveDate}
                    onChange={(e) => setDriveDate(e.target.value)}
                    className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Timing Window *</label>
                  <input
                    type="text"
                    required
                    value={driveTiming}
                    onChange={(e) => setDriveTiming(e.target.value)}
                    placeholder="e.g. 10:00 AM - 04:00 PM"
                    className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold"
                  />
                </div>
              </div>

              {/* Banner Photo Upload */}
              <div>
                <label className="block font-bold text-gray-800 mb-1">Drive Picture / Banner</label>
                <div className="border border-dashed border-gray-300 rounded-xl p-2.5 text-center relative bg-slate-50 hover:bg-emerald-50 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerSelect}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  {bannerPreview ? (
                    <img src={bannerPreview} alt="Banner" className="h-24 w-full object-cover rounded-lg" />
                  ) : (
                    <div className="flex items-center justify-center gap-1.5 text-gray-500 font-semibold py-1">
                      <Upload className="w-4 h-4 text-emerald-600" />
                      <span>Upload Banner / Drive Poster</span>
                    </div>
                  )}
                </div>
              </div>

              {/* CRITICAL REQUIREMENT: Paid Drive vs Social Welfare Drive */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block font-extrabold text-gray-900">
                  Drive Compensation Model *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPaid(false)}
                    className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition ${
                      !isPaid ? 'bg-purple-600 text-white border-purple-600 shadow-sm' : 'bg-white text-gray-700 border-gray-200'
                    }`}
                  >
                    <HeartHandshake className="w-4 h-4" />
                    <span>Social Welfare (No Pay)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPaid(true)}
                    className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition ${
                      isPaid ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white text-gray-700 border-gray-200'
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>Paid (By Weight & Quality)</span>
                  </button>
                </div>

                {isPaid ? (
                  <div className="pt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block font-bold text-gray-700 mb-0.5">Rate per KG (₹)</label>
                      <input
                        type="number"
                        min="1"
                        value={ratePerKg}
                        onChange={(e) => setRatePerKg(e.target.value)}
                        className="w-full py-1.5 px-3 rounded-lg border border-gray-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-0.5">Total Sum Budget Pool (₹)</label>
                      <input
                        type="number"
                        min="100"
                        value={totalBudget}
                        onChange={(e) => setTotalBudget(e.target.value)}
                        className="w-full py-1.5 px-3 rounded-lg border border-gray-300 bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-gray-500 pt-1">
                    Users will contribute materials for environmental sustainability and zero-waste certificates.
                  </p>
                )}
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-700/20 flex items-center justify-center gap-1.5"
                >
                  {creating ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm & Publish Drive</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: MANAGE DRIVE PARTICIPANTS, QR SCANNING & WEIGHT PAYOUT */}
      {activeDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full max-h-[94vh] overflow-y-auto border border-gray-100 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                  activeDrive.is_paid ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                }`}>
                  {activeDrive.is_paid ? 'Paid Weight Drive' : 'Social Welfare'}
                </span>
                <h3 className="font-extrabold text-gray-900 text-base mt-1">{activeDrive.title}</h3>
                <p className="text-xs text-gray-500">{activeDrive.location_name} • {activeDrive.date}</p>
              </div>
              <button
                onClick={() => setActiveDrive(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-3 gap-2 my-4">
              <div className="bg-slate-50 p-2.5 rounded-2xl text-center border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Contributors</span>
                <span className="text-base font-black text-gray-900">{participants.length}</span>
              </div>
              <div className="bg-emerald-50 p-2.5 rounded-2xl text-center border border-emerald-100">
                <span className="text-[10px] uppercase font-bold text-emerald-700 block">Weight Collected</span>
                <span className="text-base font-black text-emerald-900">{totalCollectedWeight} kg</span>
              </div>
              <div className="bg-purple-50 p-2.5 rounded-2xl text-center border border-purple-100">
                <span className="text-[10px] uppercase font-bold text-purple-700 block">Total Payouts</span>
                <span className="text-base font-black text-purple-900">₹{totalPaidOut}</span>
              </div>
            </div>

            {/* Action Buttons for Adding Participants */}
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan User Profile QR</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualModal(true)}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Walk-in Person</span>
              </button>
            </div>

            {/* CRITICAL REQUIREMENT: Lump Sum Distribution Calculation Tool */}
            {activeDrive.is_paid && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-emerald-950">
                  <span className="flex items-center gap-1.5">
                    <Calculator className="w-4 h-4 text-emerald-700" />
                    <span>Distribute Total Sum Pool by Contributed Weight</span>
                  </span>
                </div>
                <p className="text-[11px] text-gray-600">
                  Enter total sum amount to automatically distribute across all contributors based on their weight ratio.
                </p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2 text-gray-500 font-bold">₹</span>
                    <input
                      type="number"
                      placeholder="e.g. 5000"
                      value={distributeAmount}
                      onChange={(e) => setDistributeAmount(e.target.value)}
                      className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-emerald-300 bg-white font-bold text-xs outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleDistributePool}
                    className="py-1.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center gap-1"
                  >
                    <span>Distribute Now</span>
                  </button>
                </div>
              </div>
            )}

            {/* Participants list */}
            <div>
              <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                Drive Participants & Weight Contributions
              </h4>

              {loadingParticipants ? (
                <div className="py-6 text-center text-xs text-gray-400">Loading contributors...</div>
              ) : participants.length === 0 ? (
                <div className="p-6 text-center bg-gray-50 rounded-2xl text-xs text-gray-500 border border-gray-100">
                  No contributors registered or scanned yet. Click "Scan User Profile QR" or "+ Walk-in Person" above!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl border border-gray-200 bg-white flex items-center justify-between gap-3 text-xs shadow-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-gray-900 truncate">{p.full_name}</span>
                          {p.is_walk_in ? (
                            <span className="text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded font-bold uppercase">Walk-in</span>
                          ) : (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold uppercase">App Verified</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">{p.phone} • {p.qr_code_id}</p>
                        {activeDrive.is_paid && (
                          <p className="text-[11px] text-emerald-700 font-bold mt-0.5">
                            Payout Share: ₹{p.payout_amount || 0}
                          </p>
                        )}
                      </div>

                      {/* Weight input */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Scale className="w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          placeholder="0.0"
                          value={p.waste_weight_kg || ''}
                          onChange={(e) => handleWeightChange(p.id, e.target.value)}
                          className="w-16 py-1 px-2 rounded-lg border border-gray-300 text-center font-bold text-xs bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                        />
                        <span className="text-gray-500 font-bold text-[11px]">kg</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 mt-4">
              <button
                type="button"
                onClick={() => setActiveDrive(null)}
                className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs"
              >
                Done / Close Manager
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: MANUAL WALK-IN REGISTRATION */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full border border-gray-100 p-6">
            <h3 className="font-extrabold text-gray-900 text-base mb-1">Add Walk-in Contributor</h3>
            <p className="text-xs text-gray-500 mb-4">For participants not yet registered on EMMA app</p>

            <form onSubmit={handleAddManualParticipant} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Participant Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Verma"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Phone Number (Optional)</label>
                <input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none font-semibold"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-700/20"
                >
                  Add Contributor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR SCANNER MODAL */}
      <QrScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={handleQrScanned}
      />
    </div>
  );
}
