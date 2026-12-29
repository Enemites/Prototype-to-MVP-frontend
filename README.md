---
created: 2025-12-18
last_updated: 2026-10-24
version: 1
sources:
  - name: "Modular Arena"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8683549
    confluence_version: 9
  - name: "Modular Arena — Technical Architecture"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/13533186
    confluence_version: 12
---

# Prototype to MVP Frontend

Platform pembelajaran interaktif yang menggunakan AI untuk generate masalah bisnis real-world dan mengevaluasi solusi user dengan adaptive learning system.

![CI](https://github.com/scientiaX/Prototype-to-MVP-frontend/workflows/CI%20-%20Build%20and%20Test/badge.svg)
![Docker](https://github.com/scientiaX/Prototype-to-MVP-frontend/workflows/Docker%20Compose%20Test/badge.svg)

## 🚀 Quick Start

Lihat [QUICKSTART.md](docs/technical/MODULAR_ARENA_UI_SPEC.md) untuk deployment dengan Docker.

```bash
# 1. Setup environment
copy .env.docker .env

# 2. Deploy semua services
docker-compose up -d --build

# 3. Akses aplikasi
# http://localhost
```

## 📚 Documentation

- **[QUICKSTART.md](docs/technical/MODULAR_ARENA_UI_SPEC.md)** - Panduan tercepat untuk mulai
- **[DOCKER-GUIDE.md](docs/technical/MODULAR_ARENA_UI_SPEC.md)** - Panduan lengkap Docker deployment
- **[README-SETUP.md](docs/technical/MODULAR_ARENA_UI_SPEC.md)** - Setup guide lengkap
- **[README-DEPLOYMENT.md](docs/technical/MODULAR_ARENA_UI_SPEC.md)** - Production deployment guide
- **[.github/WORKFLOWS.md](.github/WORKFLOWS.md)** - GitHub Actions workflows documentation

## 🏗️ Architecture

```
Frontend (React + Vite + Tailwind)
       ↓
   Nginx Reverse Proxy
       ↓
Backend (Node.js + Express)
       ↓
   MongoDB Database
```

## ✨ Modules

- **Profile Calibration** - Psychometric assessment (English & Bahasa Indonesia)
- **Problem Arena** - AI-generated real-world business problems (5m Quick / 15m Standard)
- **AI Mentor** - Socratic questioning dengan adaptive interventions
- **Gamification** - XP system, achievements, dan solution artifacts
- **Leaderboard** - Growth-based dan reliability-based rankings

## 🛠️ Tech Stack

### Frontend
- React 18
- Vite
- Tailwind CSS
- Framer Motion
- Axios

### Backend
- Node.js 18+
- Express.js
- MongoDB with Mongoose
- OpenAI SDK (via Comet API)

### Infrastructure
- Docker & Docker Compose
- Nginx
- GitHub Actions (CI/CD)

## 🔧 Development

Untuk development tanpa Docker, lihat [README-SETUP.md](docs/technical/MODULAR_ARENA_UI_SPEC.md).

## 🤝 Contributing

1. Fork repository
2. Create module branch (`git checkout -b module/amazing-module`)
3. Commit changes (`git commit -m 'Add amazing module'`)
4. Push to branch (`git push origin module/amazing-module`)
5. Open Pull Request

Workflows otomatis akan run CI tests untuk setiap PR.

## 📝 License

Proprietary

## 🔗 Related Repositories

- [Backend Repository](https://github.com/scientiaX/Prototype-to-MVP-backend)

## 📧 Support

Untuk issues atau pertanyaan, buka GitHub Issue atau review documentation di folder `.github/`.

## Architecture 001 integration

Some older guide names below now link to the maintained modular setup contract because the original guide files are absent from this checkout.

Technical adapters: [MODULAR_ARENA_UI_SPEC](docs/technical/MODULAR_ARENA_UI_SPEC.md), [FUNCTION_FLOW_UI_SPEC](docs/technical/FUNCTION_FLOW_UI_SPEC.md), [CONTROL_UI_SPEC](docs/technical/CONTROL_UI_SPEC.md), [EXPERIENCE_LAYER_UI_SPEC](docs/technical/EXPERIENCE_LAYER_UI_SPEC.md), [EXP_RESULTS_UI_SPEC](docs/technical/EXP_RESULTS_UI_SPEC.md).

The active `/arena` route uses the modular PostgreSQL/Redis backend. Run `npm run build` to verify imports; `docker compose up --build` starts the target stack when Docker is available. Final Confluence domain/lifecycle contracts remain in scope; only the document-specific held designs are excluded. Production readiness depends on the policies/model/evidence recorded in backend traceability.

## Arena experience (Meja Situasi)

The arena UI is a game-like situation table: a living world (instruments, people, threads, ambient news), decisions played as physical gestures (cards, swipe deck, split bar, token board, statement), forecast ghosts before committing, a hold-to-commit gesture, and consequences that ripple through the world. Concept, interaction grammar and the optional data the backend/world model can send: [ARENA_EXPERIENCE_CONCEPT](docs/product/ARENA_EXPERIENCE_CONCEPT.md).

- `/arena` — lobby (dossiers, deal-a-situation, custom builder)
- `/arena?play=runway` or `/arena?play=grid` — demo simulation, no backend or login needed
- `/arena?id=<arena_instance_id>` — live modular arena through `src/experience/live/useLiveWorld.js`
- `/lab` — every interaction module on its own (Spatial Interaction is a 3D map built with three.js; seven modules also have a newer 2D version behind the **Baru | Lama** switch, see [BRAND.md](docs/product/BRAND.md)), shown with no content and with example content packs, to keep the interaction platform separate from content. Docs: [docs/product/modules](docs/product/modules/README.md)
