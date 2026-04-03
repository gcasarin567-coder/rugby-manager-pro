# 🏉 Rugby Manager Pro

Gestionale completo per squadre di rugby: presenze, convocazioni, statistiche, tabellino live.

**Stack:** Next.js 14 (App Router) · Supabase (Auth + Postgres + Storage) · Tailwind CSS · Vercel

---

## 🚀 Setup in 10 minuti

### 1. Clona e installa

```bash
git clone <tuo-repo>
cd rugby-manager-pro
npm install
```

### 2. Crea progetto Supabase

1. Vai su [supabase.com](https://supabase.com) → **New project**
2. Prendi nota di: **Project URL** e **anon public key** (in Settings → API)

### 3. Esegui lo schema SQL

1. Nel pannello Supabase → **SQL Editor** → **New query**
2. Incolla il contenuto di `schema.sql` e clicca **Run**
3. Lo schema crea tutte le tabelle, RLS policies, views e triggers

### 4. Configura le variabili d'ambiente

```bash
cp .env.example .env.local
```

Modifica `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...      # da Settings → API → service_role
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 5. Configura Auth Supabase

In Supabase → **Authentication** → **URL Configuration**:
- **Site URL:** `https://tuo-progetto.vercel.app`
- **Redirect URLs:** aggiungi `https://tuo-progetto.vercel.app/auth/callback`

### 6. Avvia in locale

```bash
npm run dev
# → http://localhost:3000
```

---

## 👤 Crea il primo utente Admin

1. Supabase → **Authentication** → **Users** → **Invite user** (inserisci email)
2. Dopo che l'utente conferma l'email, vai in **SQL Editor** ed esegui:

```sql
UPDATE profili
SET ruolo = 'ADMIN', nome = 'Mario', cognome = 'Rossi'
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@tuasquadra.it');
```

---

## ☁️ Deploy su Vercel (1 click)

1. Fai push del codice su GitHub
2. Vai su [vercel.com](https://vercel.com) → **New Project** → importa il repo
3. Aggiungi le variabili d'ambiente in **Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` → URL del tuo progetto Vercel
4. Clicca **Deploy** ✅

---

## 📱 Installa come PWA (Android)

1. Apri l'app nel browser Chrome
2. Tocca i **3 puntini** in alto a destra → **Aggiungi a schermata Home**
3. L'app si installa con icona e funziona offline per le viste base

---

## 🗂️ Struttura file

```
rugby-manager-pro/
├── app/
│   ├── (app)/                    # Layout con nav, richiede auth
│   │   ├── layout.tsx            # Shell: header + bottom nav
│   │   ├── dashboard/page.tsx    # Home diversa per ruolo
│   │   ├── rosa/
│   │   │   ├── page.tsx          # Lista giocatori
│   │   │   └── [id]/page.tsx     # Scheda + foto + stats
│   │   ├── calendario/page.tsx   # Allenamenti + partite
│   │   ├── presenze/
│   │   │   ├── page.tsx          # Lista allenamenti
│   │   │   └── [id]/page.tsx     # Registra presenze
│   │   ├── convocazioni/
│   │   │   ├── page.tsx          # Lista partite
│   │   │   └── [id]/page.tsx     # Gestisci convocati
│   │   ├── partite/[id]/page.tsx # Tabellino live
│   │   └── statistiche/page.tsx  # Classifiche
│   ├── auth/callback/route.ts    # Handler OAuth
│   ├── login/page.tsx            # Pagina login
│   ├── layout.tsx                # Root layout + PWA meta
│   ├── page.tsx                  # Redirect → /dashboard
│   └── globals.css               # Stili globali + Tailwind
├── context/
│   └── AuthContext.tsx           # Auth state globale
├── lib/
│   ├── supabase.ts               # Client browser + server
│   ├── types.ts                  # Tutti i tipi TypeScript
│   └── database.types.ts         # Tipi generati da Supabase
├── public/
│   ├── manifest.json             # PWA manifest
│   └── icons/                    # Icone PWA (da generare)
├── middleware.ts                 # Protezione rotte
├── schema.sql                    # Schema DB + RLS policies
├── .env.example                  # Template variabili
├── next.config.js
├── tailwind.config.js
└── tsconfig.json
```

---

## 🎨 Brand

| Variabile CSS     | Hex       | Uso                    |
|-------------------|-----------|------------------------|
| `--verde`         | `#0A3D2E` | Colore primario        |
| `--oro`           | `#D4AF37` | Accento, CTA secondari |
| `--background`    | `#F5F2EB` | Sfondo pagina          |

---

## 🔐 Ruoli e permessi

| Ruolo       | Dashboard       | Rosa | Presenze | Convocazioni | Statistiche |
|-------------|-----------------|------|----------|--------------|-------------|
| ADMIN       | Completa staff  | R/W  | R/W      | R/W          | R           |
| ALLENATORE  | Completa staff  | R/W  | R/W      | R/W          | R           |
| GIOCATORE   | Personale       | R    | —        | Solo conferma| R           |
| GENITORE    | Solo figlio     | R*   | —        | Solo figlio  | R*          |

\* limitato al figlio collegato via tabella `genitore_figlio`

---

## 🔮 Prossimi sviluppi suggeriti

- [ ] Notifiche push (Web Push API) per convocazioni
- [ ] Chat/messaggi in-app (Supabase Realtime)
- [ ] Tabellino live con aggiornamenti real-time
- [ ] Gestione quote associative / pagamenti
- [ ] Integrazione Google Calendar per sync allenamenti
- [ ] Report PDF stagionale

---

## 📦 Genera icone PWA

Le icone devono essere create e messe in `public/icons/`.
Usa [PWA Asset Generator](https://github.com/elegantapp/pwa-asset-generator):

```bash
npx pwa-asset-generator public/logo.png public/icons \
  --background "#0A3D2E" \
  --padding "15%"
```
