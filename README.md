# Golee Portal

Gestionale web per società sportive dilettantistiche (SSD/ASD).

## Stack Tecnologico

- **Frontend**: React 18 + TypeScript + Vite + React Router v6 + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript + Prisma ORM
- **Database**: PostgreSQL

## Prerequisiti

- Node.js >= 18
- npm >= 9
- PostgreSQL >= 14

## Setup

### 1. Installa le dipendenze

```bash
npm install
```

### 2. Configura le variabili d'ambiente

```bash
cp .env.example .env
# Modifica .env con i tuoi valori (soprattutto DATABASE_URL)
```

### 3. Inizializza il database

```bash
cd packages/backend
npx prisma migrate dev --name init
npx prisma db seed  # (opzionale: dati di esempio)
```

### 4. Avvia in sviluppo

```bash
# Dalla root del progetto
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001/api

## Struttura del Progetto

```
golee-portal/
├── packages/
│   ├── backend/          # Node.js + Express + Prisma
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   └── src/
│   │       ├── index.ts          # Entry point Express
│   │       ├── middleware/       # Auth, error handling
│   │       └── routes/           # Tutte le API routes
│   └── frontend/         # React + Vite
│       └── src/
│           ├── App.tsx
│           ├── layout/           # AppLayout, Sidebar, Header
│           ├── pages/            # Tutte le pagine
│           ├── components/ui/    # Componenti riutilizzabili
│           ├── contexts/         # AuthContext
│           └── hooks/            # useApi, useAuth
└── package.json          # Monorepo workspace root
```

## Moduli Principali

- **Dashboard** — KPI, flussi di cassa, visite mediche, calendario
- **Atleti** — anagrafica, filtri, import/export, dettaglio
- **Staff** — dirigenti e tecnici
- **Gruppi** — squadre e categorie
- **Calendario** — eventi e presenze
- **Iscrizioni** — moduli digitali
- **Raccolta Consensi** — liberatorie e privacy GDPR
- **Contabilità** — transazioni, listino, fatture, report
- **Documenti** — 82+ template auto-compilati
- **Comunicazioni** — bacheca e messaggi
- **Soci e Volontari** — registro soci, volontari, assemblee
- **Sito Web** — CMS integrato
