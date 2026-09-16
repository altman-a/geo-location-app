# Asset Tracker

Track physical assets (dumpsters, trailers, generators, whatever) with a QR
sticker per asset. Scan it with a phone camera and the asset's location
updates live — no separate app to install.

## How it works

1. **Add an asset** on the dashboard. It gets a short unique ID (e.g.
   `K7QM-3F2X`) and a printable label with a QR code.
2. **Print the label** and stick it on the asset. The QR encodes a URL like
   `https://your-host/a/K7QM3F2X`.
3. **Anyone scans it** with their phone's normal camera app. It opens that
   page in the browser, asks for location permission, and logs the GPS
   coordinates against that asset — no login required for this step.
4. **The dashboard** shows every asset's current location on a map and in a
   table, with full scan history per asset and a "Export CSV" button that
   opens cleanly in Excel.
5. **Assign it to a customer/job** from the asset's detail page (Edit
   Details) and set its status — Available, Deployed, Maintenance, or
   Retired. While an asset is Deployed the dashboard tracks how many days
   it's been on site, and flags it "Needs attention" if it hasn't been
   scanned in a while (14 days by default) or if its inspection date has
   passed.

The dashboard itself (viewing/adding/deleting assets) is protected by a
single shared passphrase — see `ADMIN_PASSPHRASE` below. There's no
per-user login; it's meant for a small ops team sharing one passphrase, not
a public-facing product.

## Stack

- Next.js (App Router, TypeScript)
- SQLite via `better-sqlite3` — one file, no separate database server
- Leaflet + OpenStreetMap tiles for maps (no API key needed)
- `qrcode` for generating label QR codes

## Local development

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSPHRASE and SESSION_SECRET
npm run dev
```

Open http://localhost:3000, sign in with your passphrase, and add an asset.
To test the scan flow, open the printed label's QR link on your phone (your
phone and dev machine need to be on the same network, or use a tunnel like
`ngrok` since `localhost` isn't reachable from another device). Location
capture requires HTTPS in real browsers — `localhost` is exempted, but a
phone hitting your dev machine by IP will need a tunnel or a real deploy.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_PASSPHRASE` | yes | Shared passphrase to access the dashboard |
| `SESSION_SECRET` | recommended | Signs the login cookie; any long random string |
| `DB_PATH` | no | Where the SQLite file lives (default `./data/assets.db`) |
| `NEXT_PUBLIC_BASE_URL` | no | Force the host baked into printed QR codes; otherwise inferred from the request |
| `UPLOADS_DIR` | no | Where scan photos are stored (default `./data/uploads`) |

## Self-hosting

This is a normal Node server (`npm run build && npm start`), so it runs
fine on any VM, NAS, or small box you already run other internal tools on.
A `Dockerfile` is included:

```bash
docker build -t asset-tracker .
docker run -d \
  -p 3000:3000 \
  -e ADMIN_PASSPHRASE=your-passphrase \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  -v asset-tracker-data:/app/data \
  asset-tracker
```

Put it behind whatever reverse proxy/TLS termination you already use
(nginx, Caddy, Traefik) — **HTTPS is required** for phone browsers to grant
location access to the scan pages. The SQLite file lives in `/app/data`
inside the container; the `-v` flag above persists it across restarts.

### Backups

It's one file. `sqlite3 data/assets.db ".backup backup.db"` or just copy the
file while the app isn't mid-write (WAL mode makes this generally safe, but
a proper `.backup` is cleaner).

## Notes / limitations

- No per-user accounts — one shared passphrase for admin access, and the
  scan-landing page is intentionally open to anyone with the physical QR
  code (that's the point: field crews shouldn't need to log in just to
  scan a sticker).
- Location accuracy depends on the scanning phone's GPS — expect ~5-20m
  outdoors, worse indoors/urban canyon. The accuracy radius is recorded
  with each scan so you can judge it.
- If a QR label gets damaged, the asset ID is also printed as text on the
  label so it can be reissued/reprinted from the dashboard.
- If a scanner's browser can't get a GPS fix (permission denied, no signal,
  no GPS chip), the scan page falls back to a typed street address. The
  server geocodes it via OpenStreetMap's free Nominatim service so it still
  shows up as a map pin; if that lookup fails (offline, address not found,
  Nominatim down) the address text is still recorded against the asset, just
  without a pin. This needs outbound internet access from wherever you host
  the app — it's not reachable from network-isolated/sandboxed setups.
- **Offline scanning**: if a scan can't reach the server at all (dead zone,
  airplane mode), it's saved on the device and submitted automatically the
  next time the browser comes back online or any scan page reloads. This is
  a plain `localStorage` queue, not a full offline-first app — it survives
  closing the tab, but clearing browser data on that phone loses anything
  still queued.
- **Photos**: after a scan succeeds, the field worker can optionally attach
  a photo (condition at drop-off/pickup, damage, etc.), downscaled
  client-side before upload. Stored as plain files under `UPLOADS_DIR`, not
  in the database.
- No per-user accountability beyond the free-text "scanned by" name on each
  scan and whoever knows the shared admin passphrase — asset edits/deletes
  aren't attributed to a specific person. Real user accounts and an audit
  trail would be the next step up if that starts to matter.
