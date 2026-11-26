import React from 'react';
import { Leaf, ShieldCheck, Truck, Users, Award, Recycle, MapPin, HeartHandshake } from 'lucide-react';

export default function AboutUs({ onNavigate }) {
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="bg-white rounded-3xl border border-emerald-100/80 p-8 shadow-sm flex flex-col md:flex-row items-center gap-8">
        <div className="w-28 h-28 rounded-3xl bg-emerald-50/70 border border-emerald-100 p-3 shrink-0 flex items-center justify-center">
          <img src="/assets/emma-logo.jpg" alt="EMMA Logo" className="w-full h-full object-contain rounded-2xl" />
        </div>
        <div className="space-y-2.5 text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 uppercase tracking-wider">
            <Leaf className="w-3.5 h-3.5" />
            About EMMA
          </span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Expired Machine Management & Waste Ecosystem
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            EMMA connects households, schools, colleges, and residential societies directly with certified waste collectors and recyclers. Our goal is simple: make responsible e-waste and recyclable disposal effortless, transparent, and rewarding.
          </p>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900">Smart Doorstep & Drop-Off</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Book verified collectors to pick up sorted e-waste, plastics, glass, and cardboard at your preferred time slot, or navigate directly to permanent recycling hubs.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900">OR-Tools Route Optimization</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Collectors optimize pickup sequences using Google OR-Tools and real road-network matrices (OSRM), reducing fuel consumption and collection emissions.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/70 p-6 shadow-sm space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900">Community Waste Drives</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Schools, colleges, and societies host paid or social welfare drives with unique User QR verification and transparent weight-based payouts.
          </p>
        </div>
      </section>

      {/* EMMA Green Points & Sustainability Transparency */}
      <section className="bg-emerald-50/50 rounded-3xl border border-emerald-100 p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-white text-emerald-700 border border-emerald-100 shadow-sm">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-extrabold text-slate-900">
              EMMA Green Points (EGP) & Green Hub
            </h3>
            <p className="text-xs text-slate-500">Rewarding verified recycling actions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="bg-white rounded-2xl p-4 border border-emerald-100/80 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Server-Verified Impact Points</span>
            </p>
            <p>
              Households earn <strong>EMMA Green Points (EGP)</strong> automatically when a collector verifies and completes a pickup or when you participate in community drives. Points unlock exclusive discounts and eco-rewards from sustainability brands in the Green Hub.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-emerald-100/80 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <HeartHandshake className="w-4 h-4 text-emerald-600" />
              <span>Transparency & Privacy</span>
            </p>
            <p>
              EGP are EMMA platform reward points rather than certified carbon credits. Personal household data is never sold to third-party advertisers—brand partners only see aggregated campaign metrics.
            </p>
          </div>
        </div>

        {onNavigate && (
          <div className="pt-2">
            <button
              onClick={() => onNavigate('home')}
              className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
            >
              Back to Main Dashboard
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
