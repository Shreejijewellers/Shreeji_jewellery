# Shreeji Jewellers

One repository, one production Node process. Express serves the React storefront, the React admin dashboard and the API; MongoDB is the catalogue source of truth and Cloudinary hosts product images.

## Structure

- `client/` — React/Vite storefront, development port `5173`
- `admin/` — React/Vite admin dashboard, development port `5174`
- `server/` — Express API, sessions, catalogue validation and production static hosting, port `4000`
- `oldBase/` — private local archive and migration input; never deploy or use it as a live write path

The production build writes the storefront to `server/public/client` and the admin to `server/public/admin`. `npm start` serves all three applications from the API process.

## Requirements

- Node.js `22.12` or newer and npm
- A MongoDB database that supports transactions (Atlas or a replica set)
- A Cloudinary unsigned upload preset and cloud name
- A bcrypt hash of the admin password

Catalogue replacement is atomic and requires MongoDB transactions. A standalone `mongod` without replica-set support is not accepted for writes; there is no unsafe fallback that can leave a partial catalogue.

## Local setup

```sh
npm ci
cp server/.env.example server/.env
cp client/.env.example client/.env
cp admin/.env.example admin/.env
npm run dev
```

Fill `server/.env` with local values. Never commit real environment files. Generate a password hash without printing the password itself:

```sh
node -e "import('bcryptjs').then(({default:b})=>console.log(b.hashSync(process.argv[1],12)))" 'your-local-admin-password'
```

Store the output in `ADMIN_PASSWORD_HASH`.

### Local preview without MongoDB

For local UI work without a database, set `PREVIEW_FROM_SNAPSHOT=true` and leave `MONGODB_URI` empty. Generate the ignored preview snapshot from the private archive:

```sh
npm run preview:snapshot
```

The API serves the snapshot only in this local preview mode. Tests use `server/test/fixtures/catalog.json` when the generated snapshot is absent, so a clean clone can run the suite. Override the file with `CATALOGUE_PREVIEW_FILE` if needed.

## Environment

`server/.env.example` documents the API settings. Important production values:

- `NODE_ENV=production`
- `PUBLIC_ORIGIN=https://your-public-host` with HTTPS
- `PUBLIC_SITE_URL=https://your-public-host` for canonical links and `sitemap.xml`
- `MONGODB_URI` and `MONGODB_DB`
- `ADMIN_PASSWORD_HASH`
- `ALLOWED_ORIGINS` — comma-separated exact origins only, no paths
- `TRUST_PROXY=1` when exactly one trusted reverse proxy is in front of Express
- `PREVIEW_FROM_SNAPSHOT=false`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`
- `STORE_WHATSAPP_NUMBER` — international digits only, no `+` or spaces

`ALLOW_ANY_ORIGIN` is local-only and is ignored in production. Browser values under `client/.env` and `admin/.env` are public and contain only the API origin.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run API, storefront and admin together |
| `npm run build` | Install, then build both Vite apps into `server/public` |
| `npm run build:prod` | Build both Vite apps after dependencies are already installed |
| `npm run build:deploy` | Ensure dev dependencies, then build both Vite apps |
| `npm start` | Start the production Express server |
| `npm test` | Run server contract, validation and API tests |
| `npm run migrate` | Validate the private archive catalogue and replace MongoDB contents |
| `npm run preview:snapshot` | Write the local ignored preview snapshot |

## API and behaviour

- Public reads: `GET /api/health`, `/api/readyz`, `/api/catalogue`, `/api/public-config`
- Admin session: `POST /api/login`, `POST /api/logout`, `GET /api/session`
- Admin catalogue: `GET /api/admin/catalogue`, `POST /api/admin/catalogue`, `GET /api/admin/config`
- Errors use `application/problem+json` with a request ID
- Admin and API responses are `Cache-Control: no-store`; admin pages are `noindex`
- Mutating API requests require an allowed `Origin`
- Admin writes require an HttpOnly, SameSite session cookie stored in MongoDB
- Catalogue writes send the loaded `revision`; a stale revision returns `409` and must be reloaded
- Logout is POST-only; page navigation never mutates the session
- `/api/health` is liveness; `/api/readyz` reports database/password readiness

## Hostinger deployment

On Hostinger web hosting, Node.js Web Apps are available on Business/Unlimited and cloud plans; the Unlimited plan meets the requirement. Do not use static-only hosting: Express must serve the API, storefront and admin builds.

Use **Website → Add Website → Node.js web app**, then import the Git repository or upload an archive. For archive uploads, exclude `.git`, `node_modules`, `oldBase` and generated `server/public` output.

Configure the app in hPanel:

| Setting | Value |
| --- | --- |
| Root directory | `/` (repository root, so both workspaces build) |
| Framework preset | `Other` |
| Node.js version | `22` |
| Package manager | `npm` |
| Build command | `build:deploy` (runs `npm run build:deploy`) |
| Entry file | `server/src/server.js` |
| Output directory | Leave blank (this is a custom Express server) |

Hostinger installs dependencies before running the build command. Because `NODE_ENV=production` can make that install skip dev dependencies, `build:deploy` explicitly restores dev dependencies before running the two Vite builds. Do not change the root directory to `server/`; that would skip the client and admin builds.

### Domain and first deploy

1. Claim the included domain in hPanel and attach it as the primary domain.
2. Choose either the apex domain or `www` as canonical and redirect the other to it.
3. Wait for the domain and SSL certificate to become active.
4. Set the production environment variables with the final `https://` origin, then deploy.
5. If you deploy first on a Hostinger temporary domain, use that temporary `https://` host as `PUBLIC_ORIGIN`, then update it and redeploy after attaching the real domain.

The admin host gate only accepts the hostname in `PUBLIC_ORIGIN`. If `PUBLIC_ORIGIN` is `https://example.com`, admin requests through `https://www.example.com` are rejected, so redirect non-canonical hosts.

### Environment variables

Set these in Hostinger's environment-variable storage, not in tracked files. Hostinger only auto-detects env templates at the app root; this repository's template is at `server/.env.example`, so add these keys manually:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PUBLIC_ORIGIN` | Final exact HTTPS origin, e.g. `https://example.com` |
| `PUBLIC_SITE_URL` | Canonical public site URL, e.g. `https://example.com` |
| `MONGODB_URI` | MongoDB Atlas `mongodb+srv://...` connection string |
| `MONGODB_DB` | Database name, e.g. `aurelia` |
| `ADMIN_PASSWORD_HASH` | Bcrypt hash of the admin password |
| `ADMIN_SESSION_HOURS` | Session lifetime, default `12` |
| `ALLOWED_ORIGINS` | Exact HTTPS origin(s), comma-separated, no paths |
| `TRUST_PROXY` | `1` behind Hostinger's reverse proxy |
| `PREVIEW_FROM_SNAPSHOT` | `false` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset |
| `STORE_WHATSAPP_NUMBER` | International digits only, no `+` or spaces |

Do not set `PORT`; Hostinger provides it. Do not set `VITE_API_ORIGIN` for production builds because both frontends call the same-origin `/api` path. `PUBLIC_ORIGIN` must be HTTPS in production, and it must not include a trailing slash or path.

The current catalogue image URLs use Cloudinary cloud `dowxzfye6`. `CLOUDINARY_CLOUD_NAME` must match that cloud, and the unsigned upload preset must exist in the same cloud; otherwise catalogue validation rejects the images.

### MongoDB Atlas access

Hostinger's managed database is MySQL, so keep MongoDB on Atlas. The Web App dashboard has **Connect a database → MongoDB Atlas**, which sets `MONGODB_URI` and walks through allowlisting the hosting IP. You can also add the IP manually in Atlas network access. Avoid `0.0.0.0/0`; if it is unavoidable on rotating egress, create a dedicated least-privilege Atlas user with a strong password and restrict that user to this database. The Atlas deployment must support transactions.

### Post-deploy checks

- `/api/health` returns `200`
- `/api/readyz` reports `database: true` and `passwordConfigured: true`
- `/` and `/shop/` return `200`
- `/admin/` redirects to `/admin/login`
- `/admin/login` loads the admin build and brand assets
- Admin login sets the `__Host-aurelia_session` cookie and catalogue reads work
- Logs contain no connection, origin, host or session errors

Restart the app after changing environment variables. A Git push can trigger a new deployment, but external DNS and Atlas changes still require separate approval.

## Render deployment

Use a Web Service with:

- Root directory: repository root
- Build command: `npm run build:deploy`
- Start command: `npm start`
- Health check path: `/api/health`

Set the production environment variables in the provider's secret storage. Do not put MongoDB credentials or the admin hash in source, chat or browser configuration. MongoDB must be a transaction-capable deployment.

## Other Node hosts

The app needs Node 22.12+, environment-variable storage, a persistent Node process and outbound access to MongoDB Atlas on TCP 27017. Install dependencies, run `npm run build:deploy`, then start with `npm start` or `node server/src/server.js` from the repository root. GoDaddy Node.js hosting is not suitable because it blocks outbound Atlas connections. Do not use a static-only host for the API.

## Verification

Run before handing off:

```sh
npm test
NODE_ENV=production npm run build
```

Production-like smoke checks should cover `/`, `/shop/`, `/admin/`, admin assets, `/api/health`, `/api/readyz`, login/logout, stale-revision conflicts, draft exclusion and Cloudinary URLs. External deployment, DNS and provider changes require separate approval.
