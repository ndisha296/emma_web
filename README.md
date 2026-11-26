# EMMA — Waste Management & Recycling Ecosystem
*(Expired Machine Management App)*

[![GitHub Repository](https://img.shields.io/badge/GitHub-ndisha296%2Femma__web-10b981?style=flat-square&logo=github)](https://github.com/ndisha296/emma_web)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61dafb?style=flat-square&logo=react)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/UI-Tailwind%20CSS-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Google OR-Tools](https://img.shields.io/badge/Optimization-Google%20OR--Tools-4285F4?style=flat-square&logo=google)](https://developers.google.com/optimization)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ecf8e?style=flat-square&logo=supabase)](https://supabase.com/)

**EMMA** is a full-stack, responsive green-and-white web platform connecting **Household Users** with certified **Waste Collectors & Recyclers** for responsible e-waste and recyclable disposal, community waste drives, smart route optimization, and **EMMA Green Points (EGP)** rewards.

---

## 🛠️ Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Backend (Route Optimization):** Python FastAPI + **Google OR-Tools** (Vehicle Routing Problem solver) + **OSRM** (Open Source Routing Machine)
- **Database, Auth & Storage:** Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Maps & Navigation:** React-Leaflet / OpenStreetMap + Google Maps turn-by-turn navigation links
- **QR System:** `qrcode.react` (User QR Pass) & `html5-qrcode` (Collector Camera QR Scanner)
- **Mobile Packaging Ready:** Capacitor (`capacitor.config.json`)

---

## ✨ Key Features

### 1. Splash, Onboarding & Role-Based Authentication
- **Launch Splash Screen & Welcome Overview:** Clean animated splash screen followed by feature overview.
- **Two-Role Authentication:** Separate login/registration for **Household Users** and **Collectors / Recyclers**.
- **Left-Sidebar Navigation & Clean UI:** All navigation links, notifications, Green Hub Admin settings, and profile controls are organized in a clean left sidebar with a subtle footer and **About Us** section.

### 2. Household User Portal
- **Main Dashboard:**
  - **Impact Summary:** Time-aware greeting, **EMMA Green Points (EGP)**, **Waste Recycled (kg)**, and **Impact Score** (`Starter` / `Growing` / `Eco Champion`) calculated from verified activity.
  - **Quick Actions:** `Request Pickup` (Doorstep), `Find Centre` (On-site drop hubs), and `Join Drive`.
  - **EMMA Green Hub (Sponsored Offers):** Horizontal carousel of approved sustainability brand offers with `Sponsored` badges, EGP eligibility progress bars, and instant voucher code redemption.
  - **Nearby Sustainability Drives & Recent Activity:** Quick drive registration and real-time EGP / voucher history.
- **Doorstep Pickups & Live Tracking:**
  - Request pickups with sorted waste photo upload, multi-category selection (`ewaste`, `plastic`, `glass`, `cardboard`, `metal`, `appliances`), and available timing slots.
  - **Live Collector Mini-Map:** Appears automatically when the collector marks the pickup as `en_route` ("On the way").
- **On-Site Drop Centres:** Browse permanent collector drop locations and launch Google Maps directions.
- **Profile & Unique QR Pass:** Editable profile and a unique **EMMA Contributor QR Code** for drive check-ins.

### 3. Collector / Recycler Portal
- **Business Home:** Overview of completed pickups, total waste collected (kg), active pickups, open drives, quick actions, and **Sponsored B2B Deals** (EVs, recycling equipment, material buyers, training/grants).
- **Map Radar & Google OR-Tools Route Optimization:**
  - Interactive map of all open pickup requests.
  - **Google OR-Tools VRP Engine:** Minimizes total road travel distance using OSRM driving matrices and vehicle payload capacity constraints, rendering numbered waypoints (`#0 Depot`, `#1`, `#2`...) and a multi-stop Google Maps navigation URL.
- **Accepted Pickups:** View customer waste photos, phone number, and mandatory timing slots. Includes **Take Me Here** (Google Maps), **Start Journey / On the Way** (triggers user's live mini-map), and **Mark Completed** (awards EGP to the user).
- **Organize Waste Drives:**
  - Create **Paid (weight-based)** or **Social Welfare** drives for schools, colleges, and societies.
  - Scan registered **User QR Passes** via camera (`html5-qrcode`) or add walk-in participants manually.
  - Record individual weights (kg) and distribute a lump-sum payout pool proportionally across contributors.
- **Collector Profile:** Manage company details and permanent on-site drop coordinates.

### 4. EMMA Green Hub Admin (Campaign Manager)
- Accessible from **Settings & Green Hub** in the left sidebar.
- Publish, approve, or pause sponsored campaigns targeting `user`, `collector`, or `both`, set minimum EGP thresholds, and view aggregated impressions & clicks.

---

## 📁 Project Structure
```text
web_emma/
├── public/assets/emma-logo.jpg       # Official EMMA logo
├── supabase/schema.sql               # PostgreSQL schema (profiles, pickups, drives, Green Hub & EGP)
├── optimization-engine/              # Python FastAPI + Google OR-Tools + OSRM backend
│   ├── app/
│   │   ├── main.py                   # FastAPI endpoints (/api/health, /api/optimize-route)
│   │   ├── optimizer.py              # Google OR-Tools VRP solver & OSRM matrix/geometry
│   │   ├── database.py               # Supabase data connector
│   │   └── schemas.py                # Pydantic models
│   ├── test_ortools.py               # OR-Tools verification script
│   ├── requirements.txt
│   ├── run_backend.bat               # Windows 1-click backend launcher
│   └── run_backend.ps1
├── src/
│   ├── components/
│   │   ├── user/                     # UserHome, UserPickups, UserDrives, UserProfile
│   │   ├── collector/                # CollectorDashboardHome, CollectorHome, CollectorPickups, CollectorDrives, CollectorProfile, QrScannerModal
│   │   ├── AboutUs.jsx
│   │   ├── ApiConfigModal.jsx        # Supabase config + Green Hub Admin
│   │   ├── AuthScreen.jsx
│   │   ├── InteractiveMap.jsx
│   │   └── SplashScreens.jsx
│   ├── context/AuthContext.jsx
│   ├── lib/
│   │   ├── supabaseClient.js         # Supabase client + real persistent local fallback + EGP rules
│   │   └── optimizationService.js    # FastAPI OR-Tools client + OSRM fallback
│   └── App.jsx                       # Left-sidebar layout, splash & routing
├── capacitor.config.json
└── package.json
```

---

## ⚙️ Setup & Running Locally

### 1. Frontend (React + Vite)
```bash
npm install
npm run dev
```
Open **http://localhost:3000** in your browser.

### 2. Google OR-Tools Backend (Python FastAPI)
```powershell
cd optimization-engine
pip install -r requirements.txt
python test_ortools.py
uvicorn app.main:app --reload --port 8000
```
Or simply run `optimization-engine/run_backend.bat` on Windows. The backend runs at **http://127.0.0.1:8000**.

### 3. Supabase Database Setup
1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL in `supabase/schema.sql` inside the Supabase **SQL Editor**.
3. Create a public storage bucket named `emma-uploads`.
4. Add your keys in `.env` (or paste them inside the app via **Settings & Green Hub**):
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GOOGLE_MAPS_API_KEY=your-optional-maps-key
```
*(If Supabase keys are not yet configured, the app automatically runs on a persistent local storage engine so all features work immediately without hardcoded data.)*

---

## 📱 Building an Android APK (Optional)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync
npx cap open android
```
Inside Android Studio, select **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
