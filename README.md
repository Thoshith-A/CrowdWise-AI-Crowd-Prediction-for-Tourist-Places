# CrowdWise — AI Crowd Prediction for Tourist Places

A web app that predicts crowd levels at tourist destinations using AI (DeepSeek), weather, and patterns. Built with Next.js 14, TypeScript, Tailwind, Mapbox, and Recharts.
<img width="1920" height="1080" alt="Screenshot 2026-04-02 183212" src="https://github.com/user-attachments/assets/66951bf8-3869-4060-ac66-c1681dfddd26" />
<img width="1920" height="1080" alt="Screenshot 2026-04-02 183721" src="https://github.com/user-attachments/assets/4755044c-1312-4fd8-91c4-0c542ca21092" />
<img width="1920" height="1080" alt="Screenshot 2026-04-02 183343" src="https://github.com/user-attachments/assets/381274d5-5615-4725-a27e-b9143ab85aa7" />
<img width="1920" height="1080" alt="Screenshot 2026-04-02 183436" src="https://github.com/user-attachments/assets/66a161fe-020a-43f3-8386-ee3c4c9c3af3" />
<img width="1920" height="10<img width="1920" height="1080" alt="Screenshot 2026-04-02 183544" src="https://github.com/user-attachments/assets/d5d6d34c-71e0-4fe5-aaa6-efc69ac3085c" />
80" alt="Screenshot 2026-04-02 183446" src="https://github.com/user-attachments/assets/d16bbe7f-2a28-4860-b536-70a16e51481b" />
<img width="1920" height="1080" alt="Screenshot 2026-04-02 183819" src="https://github.com/user-attachments/assets/98927752-1900-498f-bee4-a84623e81723" />
## Features

- **Smart search** — Autocomplete for tourist places (Google Places API), recent searches in localStorage
- **Crowd prediction dashboard** — Hourly/weekly heatmaps, real-time score gauge, wait time, confidence, best times
- **Best time recommender** — AI-generated best slots + “Remind me when it’s less crowded” (browser notifications)
- **Interactive map** — Mapbox GL, crowd-colored markers, style toggles (dark/street/satellite)
- **Alternative destinations** — AI suggests 3–5 similar, less crowded spots nearby
- **Nearby facilities** — Parking, restrooms, food, first aid (Google Places)
- **Travel & wait time** — Departure/arrival recommendations, Mapbox Directions, visit plan from your location
- **PWA** — Add to home screen, offline-friendly with cached data

## Tech stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn-style UI, Framer Motion, Recharts, Mapbox GL JS
- **Backend:** Next.js API Routes, DeepSeek API, Open-Meteo (weather, no key), Google Places API
- **Data/cache:** Supabase (optional), Upstash Redis (rate limit + cache)

## Setup

1. Clone and install:

```bash
npm install
```

2. Copy env and set variables:

```bash
cp .env.example .env.local
```

Required:

- `DEEPSEEK_API_KEY` — [DeepSeek API](https://platform.deepseek.com/)
- `NEXT_PUBLIC_MAPBOX_TOKEN` — [Mapbox](https://www.mapbox.com/)
- `GOOGLE_PLACES_API_KEY` — [Google Cloud Console](https://console.cloud.google.com/) (Places API)
- **Weather** — [Open-Meteo](https://open-meteo.com/) (free, no API key required)

Optional (graceful fallbacks if missing):

- `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
- `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (rate limiting + caching)

3. Run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

- `app/` — Pages and API routes
- `components/` — UI (CrowdGauge, charts, MapView, SearchBar, etc.)
- `lib/` — DeepSeek client, cache, weather, mapbox, Supabase, logger, utils

## Deploy

Vercel:

```bash
vercel
```

Set the same env vars in the Vercel project.

## License

MIT.
