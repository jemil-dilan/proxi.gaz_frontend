# Deploying the frontends to Vercel (staging)

**One Vercel project hosts all three PWAs on one domain:**

```
https://<project>.vercel.app/           client PWA
https://<project>.vercel.app/vendor/    vendor PWA
https://<project>.vercel.app/admin/     admin PWA
```

One deploy, one env var, and — most importantly — **one CORS origin** for the
Render backend. The API base URL is **baked at build time**
(`VITE_API_BASE_URL`); changing it means redeploying. `scripts/build-combined.mjs`
builds each app with its own Vite `base` (asset URLs, service-worker scopes
and manifests stay correct under the sub-paths); the root `vercel.json` wires
the build and the SPA rewrites.

## One-time setup (Vercel dashboard)

1. Add New → Project → import `jemil-dilan/proxi.gaz_frontend`.
2. Leave **Root Directory empty** (repo root). Vercel reads the root
   `vercel.json` (build command `node scripts/build-combined.mjs`, output
   `dist-combined`). Framework preset: Other / Vite — either works.
3. Settings → Environment Variables:

   ```
   VITE_API_BASE_URL = https://<your-render-staging-api>.onrender.com
   ```

4. Deploy. Check `<project>.vercel.app/vendor/` and `/admin/` render.

If you prefer three separate domains later, per-app `vercel.json` files exist
under `apps/*/` for that layout — see the git history for the two-project
variant of this guide.

## CORS — required on the Render backend

Allow the single origin (plus PR-preview origins
`https://<project>-git-*.vercel.app` if you enable preview deployments):

- `https://<project>.vercel.app`

Methods `GET, POST, PUT, PATCH, OPTIONS`; headers
`Authorization, Content-Type, X-Tracking-Token`. Without this every request
fails the preflight and the apps show network errors — the same issue already
seen locally (`docs/backend-and-user-inputs.md` §1).

## Verify after deploy

1. Client: open `/` → location gate → Douala preset → vendor list or map. (If the backend still 401s everything, expect the honest error states, not crashes.)
2. Vendor: open `/vendor/` → paste a session token created on the backend → dashboard.
3. Admin: open `/admin/` → log in → vendors list.
4. Check the browser console for CORS/preflight failures and report them to the backend team.
