# ScholarForge — Global Blogging, Research Papers & Tech Community Platform (CMS)

A full-stack editorial CMS, Research Papers & Technical Notes hub, and Tech Community discussion platform across Web (Next.js) and Mobile (Flutter).

## Project Structure

- `backend/` — Express + TypeScript + SQLite (`node:sqlite`) CMS REST API (`http://localhost:4002/api`)
- `web/` — Next.js 15 App Router + TypeScript + Tailwind CSS editorial web app
- `flutter/` — Cross-platform Flutter mobile app sharing the backend APIs

## 1. Backend Server & Database Setup / Seed

Requires **Node.js 22+**.

```bash
cd backend
npm install
npm run seed    # Seeds SQLite database at backend/data/scholarforge.db
npm run dev     # Starts CMS REST API at http://localhost:4002
```

Environment variables (optional):
- `PORT=4002`
- `JWT_SECRET=your-secret-key`
- `DATA_DIR=./data`

## 2. Web Frontend Dev / Build / Deployment

```bash
cd web
npm install
npm run dev     # Starts Next.js CMS web app at http://localhost:3002
npm run build   # Production build verification
```

Environment variables (optional):
- `BACKEND_URL=http://localhost:4002` — Proxies `/api/*` to the standalone backend when set; runs directly on Next.js serverless routes otherwise.

### Seeded Demo Author Accounts (Password: `DemoPass123!`)
- `yusuf@scholarforge.org` (`Dr. Yusuf Al-Khatib` — Distributed Systems Researcher)
- `claire@scholarforge.org` (`Claire Moreau` — Staff Infrastructure Engineer)
- `kenji@scholarforge.org` (`Prof. Kenji Sato` — AI Systems Lab)

## 3. Flutter Mobile App

```bash
cd flutter
flutter pub get
flutter analyze
flutter test
flutter run
```

To target a custom API URL:
```bash
flutter run --dart-define=API_BASE_URL=http://localhost:4002/api
```
