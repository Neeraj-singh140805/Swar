# SWAR — Where Independent Artists Become a Collective
> **Product Category:** Music Networking, Collaboration & AI-Powered Creative Ecosystem.  
> **Brand Palette:** Warm Ivory (`#FAF8F5`), Deep Forest Green (`#1B3B2B`), Dark Charcoal (`#191816`), Subtle Muted Orange (`#D96B27`).

---

## 🎵 Overview

**SWAR** bridges a fundamental gap in the independent music community: talented musicians often struggle to find the right people to create music together.
- A singer has a classical voice but needs a lyricist.
- A lyricist writes evocative poetry but cannot find a composer or vocalist.
- An indie guitarist wants to collaborate with a drummer and producer.
- A producer needs vocal stems and live acoustic instruments.

---

## 🚀 Status: Phase 2 Complete (Musician Discovery & Collaboration Ecosystem)

### Delivered in Phase 2:
1. **Musician Discovery Engine (`/explore` & `/dashboard/discover`)**:
   - **Full-Text Multi-Field Search:** Searches by name, username, bio, tagline, skills, instruments, genres, and locations.
   - **Multi-Facet Filtering:**
     - *Profession:* Singers & Vocalists, Lyricists, Songwriters, Guitarists, Music Producers, Composers, Drummer & Percussionists, Pianists, Violinists, Beat Makers, Mixing & Mastering Engineers, Bassists.
     - *Music Genre:* Hindustani, Carnatic, Sufi, Bollywood, Indie, Folk, Electronic, Hip-Hop, Classical, Rock, Pop, Jazz, Ambient, R&B.
     - *Experience Level:* Beginner, Intermediate, Advanced, Professional, Master.
     - *Availability Status:* Available Now, Open to Collaboration, Currently Busy.
     - *Collaboration Mode:* Remote-friendly toggle.
   - **Sorting:** By Relevance, Recent Activity, Most Followed, and Years of Experience.
   - **State Persistence & Filter Tags:** One-click reset, active filter pills, real-time count.

2. **Editorial Artist Cards & In-Card Web Audio Player**:
   - High-definition artist portraits, cover imagery, badges, and verification states.
   - **Interactive Web Audio API Synthesizer:** Real, synthesized musical arrangements (classical tanpura & raag alaap, analog synth pads, acoustic fingerstyle guitar, felt piano nocturnes, tabla grooves, and basslines) playable directly inside cards and profiles!
   - Dynamic waveform bar animations synchronized with playback time.
   - Quick action controls: Follow/Unfollow, Bookmark to Favourites, and Send Collab Request.

3. **Dedicated Artist Detail Pages (`/explore/:username`)**:
   - Full artistic statement, biography, and musical inspirations.
   - Audio portfolio tracklist with waveform player and duration markers.
   - Video portfolio / studio jam recordings.
   - Skills & instruments showcase with proficiency indicators.
   - **Collaboration Wishlist & Terms:** Preferred DAW, seeking professions, working style.
   - **Peer Endorsements:** Reviews and quotes from previous collaborative releases.
   - Platform statistics (Completed Collabs, Followers).
   - Direct report modal with moderation logging.

4. **Structured Collaboration Requests System (`/dashboard/collaborations`)**:
   - Replaces unstructured messaging with structured project briefs.
   - Fields: Project Title, Creative Pitch / Concept, Target Genre, Role Requested, Mode (Remote, In-Studio, Hybrid), Reference Demo Link, and Proposed Timeline.
   - Recipient review flow: Accept or Decline with personalized response notes.
   - State tracking: `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED`.
   - Automatic collaboration counter increments upon project acceptance.

5. **Follow & Favourite Ecosystem**:
   - Real-time follow / unfollow toggle with follower count synchronization.
   - Prevention of self-following.
   - Favourites list bookmarking (`GET /api/musicians/me/favourites`).

6. **Authentication & Quick Demo Switcher**:
   - JWT authentication (`/api/auth/login`, `/api/auth/register`, `/api/auth/me`).
   - 1-Click Persona switcher in Header and Login page to switch between diverse demo artists (Aarav Sharma, Maya Chen, Kabir Sen, Priya Sundaram, Rohan Kulkarni, Devon Carter).

---

## 🗄️ Database Architecture & Prisma Schema

- **PostgreSQL & Prisma ORM (`server/src/db/schema.prisma`):** Primary cross-instance store for `User`, `MusicianProfile`, `PortfolioItem`, `Follow`, `FavouritedMusician`, `CollaborationRequest` (briefs, stems, timecoded comments, chat messages, 50/50 split sheets), and `SetuConversation` / `SetuMessage` / `SetuPendingAction`. Used in serverless production on Vercel so directory members and collaborations persist across instances (`npm run db:migrate:pg` imports legacy JSON data).
- **Local JSON Persistence (`server/swar-data.json`):** Used alongside PostgreSQL for secondary local collections and zero-dependency offline development/testing when `DATABASE_URL` is unset (never used for Vercel directory persistence).

---

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS, Lucide Icons, Web Audio API.
- **Backend:** Node.js, Express, TypeScript, JWT (mandatory env secrets, fail-closed startup), CORS.
- **Database:** PostgreSQL + Prisma ORM (`schema.prisma`) and local JSON file store (`swar-data.json`).

---

## 🧪 Verification, SETU Evaluation & API Benchmark

Run the test, evaluation, and latency benchmark commands from `server/`:

```bash
npm run build
npm run test:evals
npm run test:security
npm run evaluate:setu
npm run benchmark:api
```

- **SETU Fallback Classifier Evaluation (`MusicalIntelligenceProvider` — deterministic hand-written regex & context rules tuned on baseline/dev sets; live Gemini skipped without `GEMINI_API_KEY`):**
  - 120-query baseline: **100.00% Accuracy** (`120/120`), **100.00% Macro F1**, `0/76` false-positive tool calls.
  - 30-query dev edge-case set: **100.00% Accuracy** (`30/30`), **100.00% Macro F1**, `0/20` false-positive tool calls.
  - 30-query held-out set: **96.67% Accuracy** (`29/30`), **96.63% Macro F1**, `0/20` false-positive tool calls, with **1 classification false positive** (`held-advice-05` misclassified as `general_music_question`).
- **Local API Benchmark:** `npm run benchmark:api` generates `server/eval-reports/API_BENCHMARK.md` and `api-benchmark.json` with measured loopback latencies across health, directory, filter, profile, and authenticated collaboration endpoints.

---

## 🏃 Running the Application

### Option A: Build and Run Full-Stack Express Server (Serves API + Frontend on port 5001)
```bash
npm run build
npm start
```
Visit: `http://localhost:5001`

### Option B: Run in Development Mode
```bash
# Terminal 1: Backend
npm run dev:server

# Terminal 2: Frontend
npm run dev:client
```
Visit: `http://localhost:5173`
