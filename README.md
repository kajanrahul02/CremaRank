# CremaRank — Coffee Rating & Live Voting Web Application

CremaRank is a modern, dark-mode specialty coffee rating and voting web application. It pairs a minimalist espresso-obsidian interface with a persistent Express backend, verified account authentication, real-time vote sorting, individual voting history, and an interactive leaderboard and analytics view.

![CremaRank Hero Espresso Bar](src/assets/images/hero_espresso_bar_1796794175739.jpg)

> **Hero Showcase Backdrop** — Used in the landing page hero's interactive 3-chapter walkthrough player to demonstrate browsing the coffee lineup, casting an account-verified vote, and watching the `#1` leader promote in real time.

---

## Web Application Features & Views

### 1. Landing Page & Interactive Hero Video Showcase (`/`)
- **Interactive Video Walkthrough**: A 15-second procedural demonstration player with Play/Pause, Restart, timeline scrubbing, and clickable chapter markers (*01. Browse Lineup*, *02. Cast Account Vote*, *03. Live Leader Sort*).
- **Curated Gallery Strip**: A 4-thumbnail coffee showcase beneath the video frame where selecting any coffee previews its origin and tasting notes and links directly to its voting card.
- **Live Voting Lineup (`#live-voting`)**: Displays all coffees sorted automatically by vote count descending with smooth layout animations when rankings shift. The top-voted coffee is highlighted as `Rank #1 · Current Leader`.

### 2. Leaderboard & Analytics View (`/leaderboard` & `/analytics`)
- **Sorting & Filtering Controls**: Sort standings by **Most Votes**, **Fewest Votes**, or **Name A–Z**, and filter by roast profile (**All**, **Light**, **Medium**, **Dark**).
- **KPI Summary Strip**: Displays total votes cast, the current `#1` leader, average votes per roast, and total registered voters.
- **Visual Charts**:
  - **Vote Distribution Bar Chart**: Compares vote totals and percentage shares across coffees with amber leader emphasis.
  - **Daily Voting Momentum Chart**: Interactive SVG area/line chart with hover inspection for daily vote counts.
  - **Roast Profile Breakdown**: Aggregates vote volume and share percentages across Light, Medium, and Dark roasts.
- **Ranked Standings Table**: Full tabular breakdown allowing authenticated users to vote directly from the leaderboard.

### 3. User Authentication & Individual Voting History (`/history`)
- **Account Registration & Login**: Users can register with a username, email, and password (minimum 8 characters) or sign in via the authentication modal.
- **One Vote Per Coffee Per Account**: The server prevents duplicate votes on the same coffee from a single account (`HTTP 409 Conflict`), while the UI disables already-voted items with a `Voted` indicator.
- **Personal Voting Ledger**: Signed-in users can view their chronological voting history (newest first) with timestamps, coffee thumbnails, origins, and roast profiles.

### 4. System Design & Live API Tester (`/#how-it-works` & `/#api`)
- **Atomic Persistence**: Votes, user accounts, and vote histories persist across server restarts in `data/cremarank-db.json` via serialized atomic file writes.
- **Strict 404 Validation**: Includes an interactive **Test `POST /items/999/vote`** button on the page to verify that voting on an unknown item ID returns `HTTP 404 Not Found`.

---

## Featured Coffee Pictures & Descriptions

Below are the specialty coffee images rendered across the CremaRank hero gallery, live voting cards, leaderboard rows, and voting history view.

### 1. Ethiopian Yirgacheffe (`id: 1`)
![Ethiopian Yirgacheffe Pour-Over](src/assets/images/coffee_ethiopian_pourover_1796794175856.jpg)
- **Origin**: Gedeb, Ethiopia (`2,100m`)
- **Roast & Process**: Light Roast · Washed
- **Tasting Notes**: Bergamot, jasmine blossom, white peach
- **Description**: Captured in a smoked glass V60 pour-over carafe on dark slate, showcasing the clarity and ruby-amber tones of high-elevation washed Ethiopian coffee.

---

### 2. Colombian Huila Espresso (`id: 2`)
![Colombian Huila Espresso](src/assets/images/coffee_colombia_espresso_1796794176898.jpg)
- **Origin**: Pitalito, Colombia (`1,850m`)
- **Roast & Process**: Medium Roast · Honey Process
- **Tasting Notes**: Dark cacao, burnt caramel, blood orange
- **Description**: Photographed in a matte black ceramic demitasse cup with thick tiger-striped golden crema on dark basalt stone, representing the balanced sweetness of honey-processed Huila lots.

---

### 3. Guatemala Antigua (`id: 3`)
![Guatemala Antigua Flat White](src/assets/images/coffee_guatemala_flatwhite_1796794177062.jpg)
- **Origin**: Sacatepéquez, Guatemala (`1,650m`)
- **Roast & Process**: Medium-Light · Washed
- **Tasting Notes**: Toasted hazelnut, milk chocolate, plum
- **Description**: Styled as a silky microfoam flat white with crisp tulip latte art in charcoal stoneware on walnut and slate, highlighting its chocolate-forward body.

---

### 4. Kenya AA Nyeri (`id: 4`)
![Kenya AA Nyeri Cold Brew](src/assets/images/coffee_kenya_coldbrew_1796794177589.jpg)
- **Origin**: Nyeri, Kenya (`1,950m`)
- **Roast & Process**: Light-Medium · Washed
- **Tasting Notes**: Blackcurrant, ruby grapefruit, cane sugar
- **Description**: Served in a fluted crystal rocks glass over a single hand-carved ice block with warm amber backlighting, reflecting Kenya AA's bright, juicy acidity.

---

### 5. Sumatra Mandheling (`id: 5`)
![Sumatra Mandheling Dark Roast](src/assets/images/coffee_sumatra_darkroast_1796794177311.jpg)
- **Origin**: Aceh, Indonesia (`1,500m`)
- **Roast & Process**: Dark Roast · Wet-Hulled
- **Tasting Notes**: Warm cedar, bittersweet chocolate, clove
- **Description**: Presented beside a matte black glass French press and dark stoneware mug under chiaroscuro lighting, emphasizing the deep, earthy richness of wet-hulled Sumatran beans.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **Backend**: Node.js, Express, `tsx`, `esbuild`
- **Security & Auth**: Node `crypto.scryptSync` salted password hashing, `crypto.timingSafeEqual`, HMAC-SHA256 signed Bearer tokens held in memory
- **Persistence**: Atomic server-side JSON store (`data/cremarank-db.json`)

---

## Setup & Run Steps

### Prerequisites
- **Node.js** v20 or higher
- **npm** v9 or higher

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
The application runs out of the box without requiring external secrets. If you want to provide a custom session signing key in production, copy `.env.example` to `.env` and set `SESSION_SECRET` (otherwise an in-memory random 256-bit key is generated at startup).

### 3. Run in Development Mode
Starts the Express API server with Vite middleware on port `3000`:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Type-Check & Build for Production
```bash
npm run lint
npm run build
npm start
```

---

## REST API Endpoints

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Registers a new user account and returns a Bearer token |
| `POST` | `/api/auth/login` | No | Authenticates an existing user and returns a Bearer token |
| `POST` | `/api/auth/logout` | Yes | Revokes the active session token |
| `GET` | `/api/auth/me` | Yes | Returns the signed-in user profile and voted coffee IDs |
| `GET` | `/api/items` | Optional | Lists coffees with `?sort=votes_desc\|votes_asc\|name_asc` and `?roast=All\|Light\|Medium\|Dark` |
| `POST` | `/api/items/:id/vote` | Yes | Casts one vote for a coffee (`404` if item missing, `409` if already voted) |
| `GET` | `/api/votes/history` | Yes | Returns the authenticated user's chronological voting history |
| `GET` | `/api/analytics` | Optional | Returns total votes, roast breakdown, and daily voting momentum |

---

## Project Structure

```text
├── server.ts                          # Express API server & Vite dev/prod static host
├── index.html                         # HTML shell & typography imports
├── package.json                       # Scripts & dependencies
├── README.md                          # Documentation, image showcase & setup guide
└── src/
    ├── App.tsx                        # Root SPA router, auth memory state & page views
    ├── index.css                      # Tailwind CSS v4 theme configuration
    ├── assets/images/                 # Specialty coffee photography assets
    ├── components/
    │   ├── AuthModal.tsx              # Sign In & Create Account dialog
    │   ├── CapabilitiesAndApi.tsx     # System bento grid, 404 tester & API reference
    │   ├── HeroVideoShowcase.tsx      # 15s interactive walkthrough video & photo strip
    │   ├── LeaderboardAnalyticsView.tsx # Sorted leaderboard, SVG charts & roast breakdown
    │   ├── Navbar.tsx                 # Three-zone top navigation bar
    │   ├── VotingHistoryView.tsx      # Individual user voting ledger
    │   └── VotingSection.tsx          # Live animated coffee voting grid
    ├── server/
    │   └── store.ts                   # Persistent atomic store, auth & analytics helpers
    └── types/
        └── coffee.ts                  # Shared TypeScript interfaces
```
