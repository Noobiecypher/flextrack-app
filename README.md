# ⚡ FLEXTRACK

Detailed, minimalist training console engineered to eliminate guesswork from your progression. Track, plan, and deploy custom training parameters with zero friction.

---

## 🚀 Vision & Philosophy
Most workout trackers are bloated with social feeds, ads, and heavy animations that break your focus mid-session. **FlexTrack** strips away the noise. It focuses on absolute speed, local user isolation, zero-jitter set tracking, and an interface that feels like an engineering console rather than a social network.

> **Eat. Sleep. Work. Repeat.**

---

## 🛠️ Deep Tech Stack Matrix

| Layer | Technology | Selection Rationale |
| :--- | :--- | :--- |
| **Frontend Core** | React 18 (TypeScript) | Strict component compilation and type-safe user object payloads. |
| **Build Tooling** | Vite | Near-instantaneous Hot Module Replacement (HMR) for lightning-fast development iterations. |
| **Styling Engine** | Tailwind CSS | Utility-first architecture allowing unified micro-interactions, dark mode parameters, and instant style updates. |
| **Component Core** | Radix UI + Shadcn UI | Headless, accessible primitives styled manually with absolute design control. |
| **Backend State** | Firebase Auth & Core v10+ | Client-side user isolation, single-click Google OAuth handshakes, and fast profile synchronization. |

---

## ✨ Features Breakdown

### 🔐 Multi-Channel Secure Authentication
* **Google OAuth Pipeline:** Instant authentication with automatic profile photo and display name mapping.
* **Email & Password Shield:** Secure creation with real-time profile name embedding using Firebase `updateProfile`.

### 📊 Dynamic Control Dashboard (Agenda View)
* Localized day-name date bindings (`todayDayName`).
* Real-time user greeting strings pulled directly from the authenticated state.
* Dynamic PR evaluation modules.

### 🎨 Polished Cinematic UI/UX
* **High Contrast Colorways:** Deep dark mode base theme built with subtle border accents.
* **Micro-Interactions:** Fully responsive buttons with inverted hover mechanics (`hover:!bg-black hover:!text-primary`).
* **Optimized Focus Modes:** Subdued sidebar overlays (`backdrop-blur-[1px] bg-background/30`) that keep the main screen clear and readable.

---

## 📦 Directory Blueprint

```text
workout-tracker/
├── public/                 # Static global assets, logos, and custom lightning bolt favicons
├── src/
│   ├── components/
│   │   └── ui/             # Radix + Shadcn UI primitive atom components
│   │       └── views/      # Complex layout dashboards (e.g., AgendaView.tsx)
│   ├── firebase/           # Core initialization configuration and credential exports
│   ├── hooks/              # Decoupled React state hooks
│   ├── pages/              # Main route views (e.g., Login.tsx)
│   ├── App.tsx             # Main Layout Core, sidebar toggle engine, and routing wrapper
│   ├── index.css           # Global Tailwind directives and CSS theme token mappings
│   └── main.tsx            # DOM mounting root entry node
├── index.html              # Core HTML structure, metadata titles, and global favicon link
├── package.json            # Scripts, ecosystem dependencies, and version lockmarks
└── tsconfig.json           # Strict TypeScript compiler definitions


⚙️ Local Development Setup
To spin up a local instance of the FlexTrack engine on your machine, follow these execution steps:

1. Clone the Blueprint

Bash
git clone [https://github.com/YOUR_USERNAME/workout-tracker.git](https://github.com/YOUR_USERNAME/workout-tracker.git)
cd workout-tracker


2. Inject Local Dependencies

Bash
npm install


3. Initialize Firebase Credentials

Create a .env.local file in the root directory and securely map your web configuration keys:  

Code snippet
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain_here
VITE_FIREBASE_PROJECT_ID=your_project_id_here
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket_here
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id_here
VITE_FIREBASE_APP_ID=your_app_id_here


4. Run the Local Console

Bash
npm run dev

Navigate to http://localhost:5173 in your browser to interact with the console.

🛠️ Compilation & Script Hub

The following scripts can be executed using npm run <script>:

dev: Starts Vite dev server.

build: Compiles the codebase into strict production-ready HTML, CSS, and JS chunks inside the /dist folder.

preview: Runs a local server to preview your production build before deploying.

lint: Automatically checks for code quality and TypeScript syntax standards.

🔍 Troubleshooting & Visual Overrides

1. Custom Hover Speeds or Specificity Blocks

If a button component refuses to show custom hover states (e.g., changing background styles), ensure the Tailwind ! (important) flag is added to override standard UI presets:

TypeScript
className="hover:!bg-black hover:!text-primary"


2. Browser Tab/Favicon Changes Aren't Showing

If you change the favicon or title in index.html and don't see the changes immediately:

Kill your server (Ctrl + C) and restart it (npm run dev).

Hard-refresh your browser (Cmd + Shift + R or Ctrl + F5) to force-clear cached assets.


🔒 License
Distributed under the MIT License. See LICENSE for more information.

Work Hard. Stay Hungry. Don't Guess Your Progression.