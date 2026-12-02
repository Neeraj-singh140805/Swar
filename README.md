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

- **Prisma Schema:** `server/src/db/schema.prisma` with complete normalized models for PostgreSQL & pgvector:
  - `User`, `MusicianProfile`, `Profession`, `Genre`, `Skill`, `PortfolioItem`, `Follow`, `FavouritedMusician`, `CollaborationRequest`, `CollaborationProject`, `ProjectMember`, `Contest`, `Report`, etc.
- **Local Persistence Store:** `server/src/db/database.ts` with auto-persisting JSON file storage (`server/swar-data.json`), ensuring zero-dependency local execution without external PostgreSQL daemons.
- **12 Curated Realistic Seed Profiles:**
  - **Aarav Sharma** (`@aarav_vocalist`): Kirana Gharana Classical & Sufi Vocalist (New Delhi).
  - **Maya Chen** (`@mayachen_producer`): Analog Synth & Indie Electronic Producer (Singapore).
  - **Kabir Sen** (`@kabir_lyrics`): Hindi & Urdu Lyricist / Poet (Lucknow).
  - **Elena Rostova** (`@elena_strings`): Classical & Ambient Violinist (Berlin).
  - **Rohan Kulkarni** (`@rohan_guitar`): DADGAD Fingerstyle & Electric Guitarist (Pune).
  - **Priya Sundaram** (`@priya_carnatic`): Carnatic Gamaka & Fusion Vocalist (Chennai).
  - **Devon Carter** (`@devon_beats`): Neo-Soul & Hip-Hop Beat Maker (Atlanta).
  - **Ananya Roy** (`@ananya_composer`): Felt Piano & Film Score Composer (Kolkata).
  - **Zayn Farooqi** (`@zayn_drummer`): Punjab Gharana Tabla & Hybrid Drummer (Mumbai).
  - **Sophie Laurent** (`@sophie_audio`): Analog Summing Mixing & Mastering Engineer (Paris).
  - **Tarun Mehta** (`@tarun_bass`): Fretless & Synth Bassist (Bengaluru).
  - **Fatima Al-Mansoor** (`@fatima_writer`): Bilingual Arabic & English Songwriter (Dubai).

---

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS, Lucide Icons, Web Audio API.
- **Backend:** Node.js, Express, TypeScript, JWT, CORS.
- **Database:** Prisma ORM schema (PostgreSQL ready) + Local JSON store (`swar-data.json`).

---

## 🧪 Verification & Test Suite

Run the 29-assertion Phase 2 test suite:
```bash
npm run test:phase2
```
All 29 tests pass covering search, multi-facet filtering, follow/unfollow, favourites, duplicate validation, and collaboration request lifecycle.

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
