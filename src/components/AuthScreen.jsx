import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Truck, Mail, Lock, Phone, Building2, MapPin, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';

export default function AuthScreen({ onLoginSuccess }) {
  const { login, register } = useAuth();
  const [role, setRole] = useState('user'); // 'user' or 'collector'
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [dropAddress, setDropAddress] = useState('');
  const [dropLat, setDropLat] = useState(28.6139);
  const [dropLng, setDropLng] = useState(77.2090);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      if (isSignUp) {
        if (!fullName || !email || !password || !phone) {
          throw new Error('Please fill all required fields');
        }
        if (role === 'collector' && (!companyName || !dropAddress)) {
          throw new Error('Please provide company name and permanent drop address');
        }

        await register({
          fullName,
          phone,
          email,
          password,
          role,
          companyName,
          dropAddress,
          dropLat,
          dropLng
        });
      } else {
        if (!email || !password) {
          throw new Error('Please enter both email and password');
        }
        await login(email, password, role);
      }
      onLoginSuccess();
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        {/* App Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white shadow-xl shadow-emerald-900/10 p-2 border border-emerald-200 mb-3">
            <img src="/assets/emma-logo.jpg" alt="EMMA" className="w-full h-full object-contain rounded-2xl" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">EMMA ECOSYSTEM</h2>
          <p className="text-xs font-semibold text-emerald-700 tracking-wider uppercase mt-0.5">
            Expired Machine & Waste Management
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="bg-emerald-950/5 p-1 rounded-2xl flex mb-6 border border-emerald-200/50">
          <button
            type="button"
            onClick={() => { setRole('user'); setErrorMessage(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${
              role === 'user'
                ? 'bg-white text-emerald-800 shadow-md shadow-emerald-900/10 border border-emerald-100'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <User className="w-4 h-4 text-emerald-600" />
            <span>Household User</span>
          </button>

          <button
            type="button"
            onClick={() => { setRole('collector'); setErrorMessage(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${
              role === 'collector'
                ? 'bg-white text-emerald-800 shadow-md shadow-emerald-900/10 border border-emerald-100'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Truck className="w-4 h-4 text-emerald-600" />
            <span>Collector / Recycler</span>
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-6 sm:p-8">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-900">
              {isSignUp ? `Register as ${role === 'user' ? 'Household User' : 'Collector'}` : `Welcome Back, ${role === 'user' ? 'User' : 'Collector'}`}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {isSignUp
                ? 'Create a clean account to start recycling responsibly'
                : 'Sign in to access your scheduled pickups, drives & routes'}
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {role === 'collector' ? 'Owner / Manager Full Name' : 'Full Name'} *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      placeholder={role === 'collector' ? "e.g. Rajesh Kumar" : "e.g. John Doe"}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                    />
                  </div>
                </div>

                {role === 'collector' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Company / Recycling Agency Name *</label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. EcoCycle Green Recyclers Ltd."
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-bold text-gray-700">Permanent Drop Site Address *</label>
                        <button
                          type="button"
                          onClick={handleDetectLocation}
                          className="text-[11px] font-bold text-emerald-600 hover:text-emerald-800 flex items-center gap-1"
                        >
                          <MapPin className="w-3 h-3" />
                          GPS
                        </button>
                      </div>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Shed 4, Okhla Industrial Area Phase 3"
                          value={dropAddress}
                          onChange={(e) => setDropAddress(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 text-sm outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isSignUp ? 'Create Account' : 'Sign In to Portal'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle Sign Up / Sign In */}
          <div className="mt-6 text-center border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setErrorMessage(''); }}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              {isSignUp ? 'Already registered? Sign In instead' : "Don't have an account? Sign Up now"}
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-gray-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Real-time Supabase Database & QR verification active</span>
        </div>
      </div>
    </div>
  );
}
