# ⚡ FlexTrack

> A detailed, minimalist training console engineered to eliminate guesswork from your progression. Track, plan, and deploy custom training parameters with zero friction.

---

## Vision & Philosophy

Most workout trackers are bloated with social feeds, ads, and heavy animations that break your focus mid-session. **FlexTrack** strips away the noise — focusing on absolute speed, local user isolation, zero-jitter set tracking, and an interface that feels like an engineering console rather than a social network.

**Eat. Sleep. Work. Repeat.**

---

## Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend Core** | React 18 (TypeScript) | Strict component compilation and type-safe user object payloads |
| **Build Tooling** | Vite | Near-instantaneous HMR for lightning-fast development iterations |
| **Styling Engine** | Tailwind CSS | Utility-first architecture for unified micro-interactions and dark mode |
| **Component Core** | Radix UI + Shadcn UI | Headless, accessible primitives with absolute design control |
| **Backend / Auth** | Firebase Auth & Core v10+ | Client-side user isolation, Google OAuth, and fast profile sync |

---

## Features

### 🔐 Authentication
- **Google OAuth** — Instant sign-in with automatic profile photo and display name mapping
- **Email & Password** — Secure account creation with real-time profile embedding via Firebase `updateProfile`

### 📊 Dashboard (Agenda View)
- Localised day-name date bindings (`todayDayName`)
- Real-time user greeting strings from authenticated state
- Dynamic PR evaluation modules

### 🎨 UI / UX
- **High Contrast Dark Mode** — Deep base theme with subtle border accents
- **Micro-Interactions** — Responsive buttons with inverted hover mechanics
- **Focus Mode** — Subdued sidebar overlays (`backdrop-blur-[1px] bg-background/30`) that keep the main content readable

---

## Project Structure

```
workout-tracker/
├── public/                   # Static assets, logos, and favicon
├── src/
│   ├── components/
│   │   └── ui/               # Radix + Shadcn UI primitive components
│   │       └── views/        # Complex layout dashboards (e.g. AgendaView.tsx)
│   ├── firebase/             # Firebase initialisation and credential exports
│   ├── hooks/                # Decoupled React state hooks
│   ├── pages/                # Main route views (e.g. Login.tsx)
│   ├── App.tsx               # Layout core, sidebar toggle, and routing wrapper
│   ├── index.css             # Global Tailwind directives and CSS theme tokens
│   └── main.tsx              # DOM mounting entry point
├── index.html                # HTML structure, metadata, and favicon link
├── package.json              # Scripts, dependencies, and version locks
└── tsconfig.json             # TypeScript compiler configuration
```

---

## Local Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/workout-tracker.git
cd workout-tracker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase credentials

Create a `.env.local` file in the project root and add your Firebase config:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain_here
VITE_FIREBASE_PROJECT_ID=your_project_id_here
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket_here
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id_here
VITE_FIREBASE_APP_ID=your_app_id_here
```

### 4. Start the dev server

```bash
npm run dev
```

Navigate to [http://localhost:5173](http://localhost:5173) to use the app.

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Compile to production-ready HTML, CSS, and JS in `/dist` |
| `npm run preview` | Preview the production build locally before deploying |
| `npm run lint` | Check code quality and TypeScript syntax |

---

## Troubleshooting

### Hover styles not applying

If a button component ignores custom hover states, use Tailwind's `!` (important) flag to override default UI presets:

```tsx
className="hover:!bg-black hover:!text-primary"
```

### Favicon / tab title not updating

If changes to `index.html` aren't reflected in the browser:

1. Stop the server (`Ctrl + C`) and restart it (`npm run dev`)
2. Hard-refresh the browser (`Cmd + Shift + R` or `Ctrl + F5`) to clear cached assets

---

## License

Distributed under the [MIT License](LICENSE).

---

*Work Hard. Stay Hungry. Don't Guess Your Progression.*