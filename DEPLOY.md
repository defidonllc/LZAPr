# LZAPr — Deploy to Production

Deploy LZAPr so it runs live (not localhost). Choose **Railway** or **Render**.

---

## Option A: Railway

### 1. Create project

1. Go to [railway.app](https://railway.app) and sign in
2. **New Project** → **Deploy from GitHub** (connect your repo)
3. Or: **Empty Project** and deploy manually

### 2. Add PostgreSQL

1. **New** → **Database** → **PostgreSQL**
2. Copy the `DATABASE_URL` from the Variables tab

### 3. Deploy lzap-api

1. **New** → **GitHub Repo** (or **Dockerfile**)
2. Set **Root Directory** to `lzap-api`
3. Set **Build Command**: (uses Dockerfile)
4. Set **Start Command**: (uses Dockerfile)
5. Add **Variables**:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | From PostgreSQL service |
| `LNBITS_URL` | `https://legend.lnbits.com` (or your LNbits) |
| `LNBITS_ADMIN_KEY` | Your LNbits admin key |
| `LNBITS_BOLT_CARD_EXT_KEY` | Bolt Card extension key |
| `LNBITS_WEBHOOK_SECRET` | Random string (optional) |
| `BASE_URL` | `https://your-api.railway.app` (your API URL) |
| `CORS_ORIGIN` | `https://your-web.railway.app` (your web URL) |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `UID_ENCRYPTION_KEY` | `openssl rand -hex 16` |
| `ADMIN_SETUP_TOKEN` | One-time token for first admin |

6. **Deploy** → copy the public URL (e.g. `https://lzap-api-production-xxx.up.railway.app`)

### 4. Run migrations

```bash
# Set DATABASE_URL to your Railway Postgres URL, then:
cd lzap-api
npm run db:migrate
```

### 5. Deploy lzap-web

1. **New** → **GitHub Repo**
2. Set **Root Directory** to `lzap-web`
3. Add **Variable** (used at build time for Vite):
   - `VITE_API_URL` = your lzap-api URL (e.g. `https://lzap-api-production-xxx.up.railway.app`)
4. **Deploy** → copy the public URL

### 6. Configure LNbits webhook

In LNbits → Bolt Cards → Webhook URL:
```
https://your-api.railway.app/api/v1/transactions/webhook
```

Set **Webhook secret** to match `LNBITS_WEBHOOK_SECRET` if used.

### 7. Create first admin

```bash
curl -X POST https://your-api.railway.app/api/v1/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"YourSecurePassword12","setupToken":"YOUR_ADMIN_SETUP_TOKEN"}'
```

---

## Option B: Render

### 1. Connect repo

1. Go to [render.com](https://render.com) and sign in
2. **New** → **Blueprint** → connect your GitHub repo
3. Render will read `render.yaml` in the repo root

### 2. Add environment variables

Before deploying, set these in the Render dashboard for **lzap-api**:

| Variable | Value |
|----------|-------|
| `LNBITS_URL` | `https://legend.lnbits.com` |
| `LNBITS_ADMIN_KEY` | Your admin key |
| `LNBITS_BOLT_CARD_EXT_KEY` | Bolt Card extension key |
| `LNBITS_WEBHOOK_SECRET` | Random string |
| `BASE_URL` | `https://lzap-api.onrender.com` (after first deploy) |
| `CORS_ORIGIN` | `https://lzap-web.onrender.com` |
| `ADMIN_SETUP_TOKEN` | One-time token |

For **lzap-web** (build-time variable):
| Variable | Value |
|----------|-------|
| `VITE_API_URL` | `https://lzap-api.onrender.com` |

Render passes env vars to the Docker build. If the web service builds before the API has a URL, deploy the API first, then set `VITE_API_URL` and redeploy the web.

### 3. Deploy

1. Push `render.yaml` to your repo
2. Render creates: PostgreSQL, lzap-api, lzap-web
3. After first deploy, update `BASE_URL` and `CORS_ORIGIN` with the actual URLs
4. Redeploy if needed

### 4. Run migrations

Use the Render Postgres connection string:
```bash
DATABASE_URL="postgresql://..." npm run db:migrate
```
(Run from your machine with the Render DB URL, or use Render Shell)

### 5. Configure LNbits webhook

```
https://lzap-api.onrender.com/api/v1/transactions/webhook
```

### 6. Create first admin

```bash
curl -X POST https://lzap-api.onrender.com/api/v1/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"YourSecurePassword12","setupToken":"YOUR_ADMIN_SETUP_TOKEN"}'
```

---

## Checklist

- [ ] PostgreSQL running
- [ ] lzap-api deployed and healthy (`/health`)
- [ ] lzap-web deployed with `VITE_API_URL` set
- [ ] Migrations run
- [ ] LNbits webhook URL configured
- [ ] First admin created
- [ ] Test: open web app, log in, issue a card

---

## Custom domain

**Railway:** Project → Settings → Domains → Add custom domain  
**Render:** Service → Settings → Custom Domain

Then update `BASE_URL`, `CORS_ORIGIN`, and `VITE_API_URL` to use your domain.
