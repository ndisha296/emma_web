import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useAuth } from './context/AuthContext';
import SplashScreens from './components/SplashScreens';
import AuthScreen from './components/AuthScreen';
import { EmmaService } from './lib/supabaseClient';

// Eagerly load main landing dashboards for instant render after login
import UserHome from './components/user/UserHome';
import CollectorDashboardHome from './components/collector/CollectorDashboardHome';

// Lazy-loaded secondary views
const ApiConfigModal = lazy(() => import('./components/ApiConfigModal'));
const AboutUs = lazy(() => import('./components/AboutUs'));
const UserPickups = lazy(() => import('./components/user/UserPickups'));
const UserDrives = lazy(() => import('./components/user/UserDrives'));
const UserProfile = lazy(() => import('./components/user/UserProfile'));
const CollectorHome = lazy(() => import('./components/collector/CollectorHome'));
const CollectorPickups = lazy(() => import('./components/collector/CollectorPickups'));
const CollectorDrives = lazy(() => import('./components/collector/CollectorDrives'));
const CollectorProfile = lazy(() => import('./components/collector/CollectorProfile'));

import {
  Home,
  Package,
  Calendar,
  User,
  Map as MapIcon,
  Truck,
  Bell,
  Settings,
  LogOut,
  CheckCircle2,
  Menu,
  X,
  Info,
  Leaf
} from 'lucide-react';

export default function App() {
  const { currentUser, loading, logout } = useAuth();

  // Brief launch splash only when unauthenticated/first load, 300ms for instant feel
  const [showBootSplash, setShowBootSplash] = useState(false);
  const [hasSeenSplash, setHasSeenSplash] = useState(() => {
    return localStorage.getItem('emma_has_seen_splash') === 'true';
  });

  const [activeTab, setActiveTab] = useState('home');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const loadNotifications = async () => {
    if (currentUser?.id) {
      const notifs = await EmmaService.getNotifications(currentUser.id);
      setNotifications(notifs);
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 12000);
    return () => clearInterval(timer);
  }, [currentUser]);

  const handleFinishSplash = () => {
    localStorage.setItem('emma_has_seen_splash', 'true');
    setHasSeenSplash(true);
  };

  // 1. Animated Splash Screen on App Launch
  if (loading || showBootSplash) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-24 h-24 rounded-3xl bg-white p-2 shadow-xl shadow-emerald-900/10 border border-emerald-100 animate-pulse mb-5">
          <img src="/assets/emma-logo.jpg" alt="EMMA" className="w-full h-full object-contain rounded-2xl" />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">EMMA</h1>
        <p className="text-xs font-bold text-emerald-700 tracking-widest uppercase mt-1">
          Expired Machine Management App
        </p>
      </div>
    );
  }

  // 2. Onboarding Welcome Screen
  if (!hasSeenSplash) {
    return <SplashScreens onFinish={handleFinishSplash} />;
  }

  // 3. Role-based Login / Register
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={() => setActiveTab('home')} />;
  }

  const isCollector = currentUser.role === 'collector';
  const unreadCount = notifications.filter(n => !n.read).length;

  const userNavTabs = [
    { id: 'home', label: 'Main Dashboard', icon: <Home className="w-4 h-4" /> },
    { id: 'pickups', label: 'My Pickups', icon: <Package className="w-4 h-4" /> },
    { id: 'drives', label: 'Community Drives', icon: <Calendar className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & QR Pass', icon: <User className="w-4 h-4" /> },
    { id: 'about', label: 'About Us', icon: <Info className="w-4 h-4" /> }
  ];

  const collectorNavTabs = [
    { id: 'home', label: 'Business Home', icon: <Home className="w-4 h-4" /> },
    { id: 'radar', label: 'Map & OR-Tools', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'pickups', label: 'Accepted Pickups', icon: <Truck className="w-4 h-4" /> },
    { id: 'drives', label: 'Organize Drives', icon: <Calendar className="w-4 h-4" /> },
    { id: 'profile', label: 'Collector Profile', icon: <User className="w-4 h-4" /> },
    { id: 'about', label: 'About Us', icon: <Info className="w-4 h-4" /> }
  ];

  const currentNavTabs = isCollector ? collectorNavTabs : userNavTabs;

  const SidebarContent = () => (
    <div className="flex flex-col justify-between h-full">
      {/* Top: Brand + Nav Links */}
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-10 h-10 rounded-2xl bg-white shadow-sm border border-emerald-100 p-1 flex items-center justify-center shrink-0">
            <img src="/assets/emma-logo.jpg" alt="EMMA" className="w-full h-full object-contain rounded-xl" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg tracking-tight text-slate-900 leading-none">EMMA</span>
              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                isCollector
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {isCollector ? 'Collector' : 'Household'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">Waste Ecosystem</p>
          </div>
        </div>

        {/* Left-Aligned Navigation Items */}
        <nav className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Menu
          </p>
          {currentNavTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-100 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom of Left Sidebar: Notifications, Settings, Profile, Logout */}
      <div className="space-y-2 pt-4 border-t border-slate-100">
        <button
          onClick={() => setShowNotifDrawer(!showNotifDrawer)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/60 transition"
        >
          <span className="flex items-center gap-3">
            <Bell className="w-4 h-4 text-slate-400" />
            <span>Notifications</span>
          </span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setShowConfigModal(true);
            setMobileSidebarOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/60 transition"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>Settings & Green Hub</span>
        </button>

        <div className="mt-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs border border-emerald-200 shrink-0">
              {currentUser.full_name?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs text-slate-800 truncate">
                {currentUser.full_name?.split(' ')[0]}
              </p>
              <p className="text-[10px] text-slate-400 capitalize">{currentUser.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/60 flex flex-col md:flex-row">
      {/* ===================================================================== */}
      {/* LEFT SIDEBAR NAVIGATION (DESKTOP)                                     */}
      {/* ===================================================================== */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:sticky md:top-0 md:h-screen bg-white border-r border-slate-200/80 p-4 shrink-0 z-30">
        <SidebarContent />
      </aside>

      {/* MOBILE TOP BAR (SMALL SCREENS ONLY) */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <img src="/assets/emma-logo.jpg" alt="EMMA" className="w-7 h-7 object-contain rounded-lg" />
          <span className="font-black text-base text-slate-900">EMMA</span>
        </div>
        <button
          onClick={() => setShowNotifDrawer(!showNotifDrawer)}
          className="p-2 rounded-xl text-slate-600 relative"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-600 rounded-full" />
          )}
        </button>
      </header>

      {/* MOBILE LEFT DRAWER */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-72 bg-white h-full p-5 shadow-2xl flex flex-col justify-between relative z-10">
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setMobileSidebarOpen(false)} />
        </div>
      )}

      {/* NOTIFICATIONS POPOVER DRAWER */}
      {showNotifDrawer && (
        <div className="fixed bottom-4 left-4 md:left-68 z-50 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 animate-fade-in max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
            <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-emerald-600" />
              <span>Notifications ({notifications.length})</span>
            </h4>
            <button onClick={() => setShowNotifDrawer(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">
              ✕
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No notifications yet</p>
          ) : (
            <div className="space-y-2">
              {notifications.map(n => (
                <div key={n.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                  <p className="font-bold text-slate-900">{n.title}</p>
                  <p className="text-slate-600 text-[11px] mt-0.5">{n.message}</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* RIGHT MAIN CONTENT AREA + SUBTLE CLEAN BOTTOM SECTION                 */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
          <Suspense fallback={<div className="py-12 text-center text-xs font-semibold text-slate-400">Loading view...</div>}>
            {!isCollector && (
              <>
                {activeTab === 'home' && (
                  <UserHome
                    onNavigateToPickups={() => setActiveTab('pickups')}
                    onNavigateToDrives={() => setActiveTab('drives')}
                  />
                )}
                {activeTab === 'pickups' && <UserPickups />}
                {activeTab === 'drives' && <UserDrives />}
                {activeTab === 'profile' && <UserProfile />}
                {activeTab === 'about' && <AboutUs onNavigate={(t) => setActiveTab(t)} />}
              </>
            )}

            {isCollector && (
              <>
                {activeTab === 'home' && (
                  <CollectorDashboardHome onNavigate={(tab) => setActiveTab(tab)} />
                )}
                {activeTab === 'radar' && (
                  <CollectorHome onNavigateToPickups={() => setActiveTab('pickups')} />
                )}
                {activeTab === 'pickups' && <CollectorPickups />}
                {activeTab === 'drives' && <CollectorDrives />}
                {activeTab === 'profile' && <CollectorProfile />}
                {activeTab === 'about' && <AboutUs onNavigate={(t) => setActiveTab(t)} />}
              </>
            )}
          </Suspense>
        </main>

        {/* SUBTLE, CLEAN BOTTOM FOOTER SECTION */}
        <footer className="bg-emerald-50/40 border-t border-slate-200/70 py-8 px-4 sm:px-6 lg:px-8 mt-auto">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 items-center text-xs text-slate-500">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-600" />
                <span className="font-extrabold text-slate-800 text-sm">EMMA Ecosystem</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed max-w-xs">
                Connecting households and certified recyclers for responsible e-waste management, community drives, and Green Hub rewards.
              </p>
            </div>

            <div className="flex flex-wrap items-center md:justify-center gap-5 font-semibold text-slate-600">
              <button onClick={() => setActiveTab('home')} className="hover:text-emerald-700 transition">
                Dashboard
              </button>
              <button onClick={() => setActiveTab('drives')} className="hover:text-emerald-700 transition">
                Waste Drives
              </button>
              <button onClick={() => setActiveTab('about')} className="hover:text-emerald-700 transition">
                About Us
              </button>
              <button onClick={() => setShowConfigModal(true)} className="hover:text-emerald-700 transition">
                Green Hub Admin
              </button>
            </div>

            <div className="md:text-right space-y-1">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold bg-white px-3 py-1 rounded-full border border-emerald-100 shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Clean Green & White Platform</span>
              </span>
              <p className="text-[11px] text-slate-400 pt-1">© 2026 EMMA • All rights reserved</p>
            </div>
          </div>
        </footer>
      </div>

      <Suspense fallback={null}>
        {showConfigModal && (
          <ApiConfigModal
            isOpen={showConfigModal}
            onClose={() => setShowConfigModal(false)}
          />
        )}
      </Suspense>
    </div>
  );
}
