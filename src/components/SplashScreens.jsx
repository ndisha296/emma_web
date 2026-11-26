import React from 'react';
import { ArrowRight, Recycle, MapPin, Users, Truck, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';

const FEATURES = [
  {
    icon: <Truck className="w-7 h-7 text-emerald-600" />,
    title: "Doorstep Waste Pickup",
    subtitle: "Book verified collectors",
    description: "Snap a photo of sorted e-waste, plastics, glass, or cardboard and schedule a doorstep pickup at your preferred time."
  },
  {
    icon: <MapPin className="w-7 h-7 text-emerald-600" />,
    title: "On-Site Drop Hubs",
    subtitle: "Locate verified centres",
    description: "Explore certified collection hubs near you with direct turn-by-turn navigation on Google Maps."
  },
  {
    icon: <Users className="w-7 h-7 text-emerald-600" />,
    title: "Community Waste Drives",
    subtitle: "Schools, Colleges & Societies",
    description: "Join local collection drives with QR pass check-ins and earn EMMA Green Points or weight-based payouts."
  },
  {
    icon: <Recycle className="w-7 h-7 text-emerald-600" />,
    title: "Green Hub Rewards",
    subtitle: "Earn EGP & unlock offers",
    description: "Redeem your verified EMMA Green Points for exclusive sustainable brand discounts and eco gift hampers."
  }
];

export default function SplashScreens({ onFinish }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50/30 to-white flex flex-col justify-between p-6 md:p-10 select-none">
      {/* Minimal Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white shadow-sm p-1.5 border border-emerald-100">
            <img src="/assets/emma-logo.jpg" alt="EMMA" className="w-full h-full object-contain rounded-xl" />
          </div>
          <div>
            <span className="font-black text-xl tracking-tight text-slate-900">EMMA</span>
            <p className="text-[11px] text-emerald-700 font-semibold">Expired Machine Management App</p>
          </div>
        </div>

        <button
          onClick={onFinish}
          className="text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50/80 hover:bg-emerald-100/80 px-4 py-2.5 rounded-xl border border-emerald-100 transition"
        >
          Sign In / Get Started
        </button>
      </header>

      {/* Clean Hero & Feature Grid */}
      <main className="max-w-6xl w-full mx-auto my-auto py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Responsible Waste Management Ecosystem</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Recycle Responsibly. <br />
              <span className="text-emerald-600">Earn Green Rewards.</span>
            </h1>

            <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-lg">
              EMMA connects households with certified waste collectors and recyclers. Book doorstep pickups, join community drives, optimize collection routes, and earn EMMA Green Points.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onFinish}
                className="py-3.5 px-7 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition"
              >
                <span>Enter EMMA Platform</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Verified Households & Collectors
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FEATURES.map((feat, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-5 border border-slate-200/70 shadow-sm hover:shadow-md hover:border-emerald-200 transition flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50/80 border border-emerald-100 flex items-center justify-center mb-3">
                    {feat.icon}
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900 mb-0.5">{feat.title}</h3>
                  <p className="text-[11px] font-bold text-emerald-700 mb-1.5">{feat.subtitle}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{feat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="max-w-6xl w-full mx-auto border-t border-slate-200/70 pt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
        <p>© 2026 EMMA — Expired Machine Management App</p>
        <div className="flex items-center gap-4 text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Green & White Clean UI
          </span>
          <span className="flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Supabase & OR-Tools Ready
          </span>
        </div>
      </footer>
    </div>
  );
}
