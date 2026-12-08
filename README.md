# SwiftParcel — Courier Booking & Tracking System

SwiftParcel is a React and Express application for booking, managing, and tracking courier parcels. MongoDB with Mongoose is the only persistent data store. The code is organized for the ITUE301 Open-Book Practical Examination at CSPIT, CHARUSAT.

## Features

- Customer login with bcrypt password hashing and one-hour JWT authentication.
- Customer booking with an independently calculated server-side charge.
- Operational-hub lookup with a 60-second in-memory cache.
- Customer parcel history, status filtering, and cancellation of booked parcels.
- Agent parcel queue with sequential status advancement and hub operation toggling.
- Asynchronous booking notification through a shared Node.js EventEmitter instance.
- Responsive React interface, reusable parcel cards, protected routes, and lazy-loaded agent tools.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, React Router, Context API, Axios, CSS |
| Backend | Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs |
| Supporting | node-cache, Node.js EventEmitter, dotenv, cors |

## Project structure

```text
frontend/
  src/components/     Shared navigation, protected route, loading, parcel card
  src/context/        Authentication context
  src/pages/          Login, booking, parcel history, lazy agent/admin panels
  src/services/       Axios API client
backend/
  config/             MongoDB connection
  controllers/        Route handlers
  events/             Shared parcel event emitter
  listeners/          Asynchronous notification listener
  middleware/         Logging, authentication, authorization, validation, errors
  models/             Customer, Hub, Parcel
  routes/             Versioned REST endpoints, including admin operations
  scripts/            Hub seed, role provisioning, and collection migration
  utils/              Charge, tracking ID, and hub cache
```

## Prerequisites

- Node.js 18 or newer and npm.
- MongoDB Community Server running locally, or a MongoDB Atlas database.
- Git. Use the Thunder Client extension in VS Code for API verification.

## Setup and run

Open two terminals from the repository root.

### 1. Configure MongoDB and backend

```sh
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with a reachable MongoDB URI and a private random `JWT_SECRET`. The example secret is a placeholder and is rejected by the server. Never commit `.env`.

For an existing local database created before this version, migrate the default Mongoose collection names to the exact Set A names. On a new database the migration is a no-op. Then seed the example hubs and start the API:

```sh
npm run migrate:collections
npm run seed:hubs
npm start
```

The API listens on `http://localhost:5000` by default. It connects to MongoDB before accepting requests.

Create an agent account directly in MongoDB through the included script:

```sh
npm run create:agent -- "Parcel Agent" agent@example.com "use-a-private-password"
```

Choose a private password of at least eight characters. The password is hashed before it is stored. The script updates an existing account with the same email to role `agent`; do not use it to elevate an account unintentionally.

Create or update an administrator account through the separate provisioning script:

```sh
npm run create:admin -- "Admin name" admin@example.com "use-a-private-password"
```

The password is hashed in MongoDB. Public registration cannot create agent or admin accounts.

### 2. Run the React client

In another terminal:

```sh
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). `VITE_API_URL` defaults to `http://localhost:5000/api/v1`. Register customer accounts with the API, then sign in through the client. Public registration always assigns the customer role; the client cannot register agents or administrators.

### macOS port 5000 conflict

On some Macs, Control Center listens on port 5000. If an API request to `localhost:5000` returns an empty 403 response, the request may be reaching Control Center instead of SwiftParcel. Set `PORT=5002` in `backend/.env` and `VITE_API_URL=http://localhost:5002/api/v1` in `frontend/.env`, then restart both development servers.

## Data model

Exactly three MongoDB collections are used, with these exact names:

- **`Customer`** — name, unique lowercase email, excluded password hash, optional phone, and customer/agent/admin role.
- **`Hub`** — name, city, six-digit pincode, and operational flag.
- **`Parcel`** — unique tracking ID, customer and origin-hub references, destination, weight, service, server-calculated charge, and delivery status.

Each Mongoose model explicitly targets the matching collection and uses timestamps. Parcel records have a `{ customerId: 1, createdAt: -1 }` index. The frontend and API never return a customer's password hash.

## Charge and tracking rules

`charge = round((₹50 + ₹20 × weightKg) × serviceMultiplier)`, where the multiplier is `1` for standard and `1.5` for express. The UI displays an estimate, but the backend recalculates the saved charge and ignores any client-supplied charge.

Tracking IDs use `SP + timestamp + random digits`. The backend checks for an existing ID before insert; the unique MongoDB index and global duplicate-key handler provide a second line of protection.

## API

Base URL: `http://localhost:5000/api/v1`. Every response uses `{ "success": boolean, "message": string, "data": ... }` for success, with an `errors` array on parcel validation errors. Authentication uses `Authorization: Bearer <JWT>`.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /auth/register` | Public | Create a customer; ignores client-supplied role |
| `POST /auth/login` | Public | Verify credentials and return a one-hour JWT |
| `GET /hubs` | Public | List hubs; returns `X-Cache: MISS` or `HIT` |
| `PATCH /hubs/:id` | Agent | Toggle hub operation and invalidate the hub cache |
| `POST /parcels` | Customer | Validate and book parcel, calculate charge, emit notification event |
| `GET /parcels/my` | Customer | List own parcels newest first, with hub name and city |
| `PATCH /parcels/:id/cancel` | Owner customer | Cancel only the owner's parcel while it is `booked` |
| `GET /parcels` | Agent | List parcels for the operations panel |
| `PATCH /parcels/:id/status` | Agent | Advance one step in the delivery flow |
| `GET /admin/hubs` | Admin | List hubs for the administration dashboard |
| `PATCH /admin/hubs/:id` | Admin | Toggle hub operation and invalidate the hub cache |
| `GET /admin/parcels` | Admin | List all parcels for administration |
| `PATCH /admin/parcels/:id/status` | Admin | Advance a parcel one valid delivery step |

Parcel status order is `booked → in-transit → out-for-delivery → delivered`. Skips, reversals, invalid status values, and transitions from cancelled parcels return HTTP 400. Booking with a missing or non-operational origin hub also returns 400. Owner mismatch returns 403; missing parcel/hub resources return 404; duplicate records return 409. JWT authentication failures return 401. Mongoose validation errors return 400 with a list of field messages, and unexpected server errors return a generic 500 without stack traces or database details.

## Authentication and authorization

Login verifies the bcrypt hash and signs a JWT with the customer ID and role, expiring after one hour. `authGuard` verifies Bearer tokens and attaches `{ id, role }` to the request. `authorize(...roles)` then enforces the route's allowed role. Public customer registration hardcodes role `customer`; separate scripts provision agent and admin accounts. In React, `/book` and `/my-parcels` are customer-only routes, `/agent` is agent-only, and `/admin` is admin-only. Admins can view/manage parcels and toggle hub operation through dedicated admin endpoints; agent-only routes remain agent-only.

## Cache and asynchronous notification

`GET /hubs` caches the MongoDB result under `hubs:all` for 60 seconds. A cache miss reads the database and sets `X-Cache: MISS`; a hit returns the cached hub list and sets `X-Cache: HIT`. An agent hub toggle deletes that key, so the next request repopulates it.

After a parcel is saved, the controller emits `parcel-booked` with the tracking ID, destination city, and customer email. The registered listener logs its start, simulates a two-second SMS delay, and logs completion. The controller does not await this work, so the HTTP response completes without waiting for the simulated notification. The request logger uses the response `finish` event to log final status and elapsed time.

## Performance evidence (collect actual measurements)

No before-lazy-loading build or Thunder Client timing run has been fabricated. Fill the tables using your own runs; report the device, Node version, and date alongside the numbers if submitting them.

### Main JavaScript bundle

| Build version | Main JavaScript asset size (bytes, as reported by Vite) |
| --- | ---: |
| Before lazy loading (baseline build with AgentPanel eagerly imported) | Not measured — collect baseline |
| After lazy loading (current build) | 241.90 kB (Vite output, `index-kgqD9GGu.js`) |

The current build reported a 241.90 kB main JavaScript asset, a 2.00 kB `AgentPanel` chunk, and a 3.73 kB `AdminPanel` chunk. To reproduce it, run `cd frontend && npm run build`; inspect the `dist/assets/*.js` output. To produce a fair baseline comparison, temporarily build a separate copy/branch with `AgentPanel` statically imported, use the same lockfile and build environment, record the main JavaScript asset size, and do not replace the current lazy-loaded implementation. The build output must show separate agent and admin page chunks.

To confirm deferred loading, run the frontend and backend, open browser DevTools → Network, enable **Slow 3G**, disable cache, and load a customer page. Confirm the AgentPanel and AdminPanel chunks are absent. Open `/agent` as an agent or `/admin` as an admin and confirm only the matching chunk downloads. Capture the build output and Network panel as actual screenshots.

### Hub cache response timings

In Thunder Client, request `GET http://localhost:5000/api/v1/hubs` and record the time shown for each response. Ensure the cache is initially empty for MISS samples; subsequent requests within the 60-second TTL should be HIT samples. An agent hub update invalidates the entry. Repeat after restarting the API to measure a fresh cache. Timing varies by environment.

| Result | Sample 1 (ms) | Sample 2 (ms) | Sample 3 (ms) | Average (ms) |
| --- | ---: | ---: | ---: | ---: |
| MISS (`X-Cache: MISS`) | — | — | — | — |
| HIT (`X-Cache: HIT`) | — | — | — | — |

Average = `(sample 1 + sample 2 + sample 3) / 3`. Use three controlled cold starts or invalidate between MISS runs; verify the header for every measurement. Do not compare a MISS and HIT if database or network conditions changed substantially.

## Thunder Client test guide

Set `baseUrl` to `http://localhost:5000/api/v1` (or use the port configured in your `.env`). Save tokens as `customerToken`, `otherCustomerToken`, `agentToken`, and `adminToken` after login. Replace `<hubId>` with an operational hub `_id`; replace `<parcelId>` with the `_id` from a booking response. JSON responses below describe expected fields; generated IDs and data values vary. Use headers `Content-Type: application/json` for JSON bodies and the appropriate `Authorization: Bearer ...` where specified.

| # | Method / URL | Headers and body | Expected |
| --- | --- | --- | --- |
| 1 Register customer | `POST {{baseUrl}}/auth/register` | JSON: `{"name":"Asha Patel","email":"asha@example.com","password":"private-pass-123","phone":"9999999999","role":"admin"}` | `201`; `success:true`, customer role is `customer`; no password returned. |
| 2 Login customer | `POST {{baseUrl}}/auth/login` | JSON: `{"email":"asha@example.com","password":"private-pass-123"}` | `200`; `data.token` and customer details, no password. Save token. |
| 3 Fetch hubs (first) | `GET {{baseUrl}}/hubs` | No auth/body | `200`; hub list and `X-Cache: MISS` on cold cache. |
| 4 Book standard | `POST {{baseUrl}}/parcels` | Customer Bearer; JSON: `{"originHubId":"<hubId>","destinationCity":"Vadodara","weightKg":2,"serviceType":"standard"}` | `201`; parcel status `booked`, tracking ID, calculated charge ₹90. |
| 5 Book express | `POST {{baseUrl}}/parcels` | Customer Bearer; JSON: `{"originHubId":"<hubId>","destinationCity":"Surat","weightKg":2,"serviceType":"express","charge":1}` | `201`; saved charge ₹135 despite submitted charge. |
| 6 My parcels | `GET {{baseUrl}}/parcels/my` | Customer Bearer | `200`; own newest-first parcels; `originHubId` has name and city. |
| 7 Cancel own booked parcel | `PATCH {{baseUrl}}/parcels/<parcelId>/cancel` | Customer Bearer; `{}` | `200`; response parcel status `cancelled`. |
| 8 Cancel another customer's parcel | `PATCH {{baseUrl}}/parcels/<otherParcelId>/cancel` | Different customer Bearer; `{}` | `403`; `success:false`, ownership error message. |
| 9 Cancel in-transit parcel | `PATCH {{baseUrl}}/parcels/<inTransitId>/cancel` | Owner customer Bearer; `{}` | `400`; only booked parcels can be cancelled. |
| 10 Advance status as agent | `PATCH {{baseUrl}}/parcels/<parcelId>/status` | Agent Bearer; JSON: `{"status":"in-transit"}` for a booked parcel | `200`; parcel status becomes `in-transit`. |
| 11 Invalid status transition | `PATCH {{baseUrl}}/parcels/<parcelId>/status` | Agent Bearer; JSON: `{"status":"delivered"}` while current status is `booked` | `400`; next-stage transition error; status unchanged. |
| 12 Toggle hub | `PATCH {{baseUrl}}/hubs/<hubId>` | Agent Bearer; `{}` | `200`; hub `isOperational` toggled. |
| 13 Verify cache miss | `GET {{baseUrl}}/hubs` after cache invalidation | No auth/body | `200`; `X-Cache: MISS`. |
| 14 Verify cache hit | Repeat `GET {{baseUrl}}/hubs` within 60 seconds | No auth/body | `200`; `X-Cache: HIT`. |
| 15 Verify invalidation | Toggle hub, then `GET {{baseUrl}}/hubs` | Agent Bearer on PATCH | PATCH `200`; next GET `200` with `X-Cache: MISS` and updated hub. |
| 16 Invalid parcel validation | `POST {{baseUrl}}/parcels` | Customer Bearer; JSON: `{"originHubId":"bad-id","destinationCity":" ","weightKg":45,"serviceType":"overnight"}` | `400`; validation message and errors array. |
| 17 Duplicate email | Repeat test 1 with same email | JSON as test 1 | `409`; duplicate email message. |
| 18 Invalid JWT | `GET {{baseUrl}}/parcels/my` | `Authorization: Bearer invalid-token` | `401`; invalid/expired token message. |
| 19 Missing JWT | `GET {{baseUrl}}/parcels/my` | No Authorization header | `401`; valid Bearer token required. |
| 20 Book from unavailable hub | `POST {{baseUrl}}/parcels` | Customer Bearer; JSON: `{"originHubId":"<closedOrMissingHubId>","destinationCity":"Vadodara","weightKg":1,"serviceType":"standard"}` | `400`; origin hub does not exist or is not operational. |

To run tests 8 and 9, create a second customer and a parcel owned by that customer; move a separate parcel to `in-transit` with the agent token before attempting cancellation. Test 10's successful `in-transit` transition requires a parcel that is currently `booked`; use a separate parcel from test 7.

### Admin checks

Provision an administrator with `npm run create:admin -- "Admin" admin@example.com "private-password"`, then log in at `POST {{baseUrl}}/auth/login` and save `data.token` as `adminToken`.

| Method / URL | Headers and body | Expected |
| --- | --- | --- |
| `GET {{baseUrl}}/admin/parcels` | Admin Bearer token | `200`; all parcels, newest first |
| `GET {{baseUrl}}/admin/hubs` | Admin Bearer token | `200`; hub list and cache header |
| `PATCH {{baseUrl}}/admin/hubs/<hubId>` | Admin Bearer; `{}` | `200`; `isOperational` toggled and cache invalidated |
| `PATCH {{baseUrl}}/admin/parcels/<parcelId>/status` | Admin Bearer; `{"status":"in-transit"}` for a booked parcel | `200`; parcel advances one stage |
| `GET {{baseUrl}}/admin/parcels` | Customer or agent Bearer | `403`; admin access required |

Sign in to the frontend with the admin account to open `/admin`. The dashboard displays parcel and hub summaries, allows an admin to toggle a hub, and advances parcel status only through the defined sequential flow.

## Screenshot checklist for the PDF report

Capture real screenshots from your running app and your own Thunder Client/DevTools sessions; this repository contains no fabricated evidence.

1. **Parcel cards and status filter:** sign in with a customer that has parcels, open My Parcels, and capture cards with multiple colored status badges and the filter control visible.
2. **Booking success:** submit `POST /api/v1/parcels` in Thunder Client and capture the `201` response and returned tracking ID.
3. **Error response:** submit invalid parcel data or duplicate email and capture the actual `400` or `409` response.
4. **Separate lazy chunks:** capture `cd frontend && npm run build` output showing the AgentPanel and AdminPanel chunks separately from the main entry assets.
5. **Lazy request on navigation:** in DevTools Network enable Slow 3G and disable cache; show the agent/admin chunks absent before their routes and downloaded after navigating to `/agent` or `/admin`.
6. **Cache MISS and HIT:** capture separate Thunder Client responses and response headers showing `X-Cache: MISS` and `X-Cache: HIT`.
7. **Non-blocking notification:** capture the backend console while booking; show the POST request's completed status log before the listener's `[NOTIFY] done` line.
8. **Saved MongoDB document:** open MongoDB Compass on the configured database's `Parcel` collection and capture an actual saved document.

## Performance, maturity, and scaling notes

**Richardson Maturity Model: Level 2.** The API exposes resource-oriented URLs and uses HTTP methods and status codes. It does not implement hypermedia controls/links (HATEOAS), so it does not claim Level 3.

**Three backend instances behind a load balancer:** node-cache is process-local, so each instance can hold a different `hubs:all` value and invalidation on one instance does not clear the others.
The in-process EventEmitter is also local; an event emitted in one instance is invisible to listeners in the other two.
Use Redis for a shared cache and Redis Streams or RabbitMQ for durable, cross-instance event delivery.
Keep API instances stateless: store session/auth state outside them and use shared services so any instance can handle any request.

## Requirement audit (Tasks 1–5)

| Area | Status |
| --- | --- |
| Task 1 — React/Vite app, navigation, auth context, protected customer/agent/admin pages, booking, parcel cards/filter/cancel, lazy operations panels | **IMPLEMENTED** |
| Task 2 — API-connected pages, status filtering/cancellation, lazy agent chunk | **IMPLEMENTED** |
| Task 3 — REST endpoints, JWT/bcrypt, authorization, middleware and structured errors | **IMPLEMENTED** |
| Task 4 — Exact `Customer`/`Hub`/`Parcel` collections, schema validation and parcel business rules | **IMPLEMENTED** |
| Task 5 — 60-second cache, invalidation, asynchronous EventEmitter listener and scaling analysis | **IMPLEMENTED** |
| Local MongoDB/API integration and admin/customer/agent flows | **VERIFIED** |
| Pre-lazy-loading bundle baseline and three MISS/three HIT timing samples | **REQUIRES MANUAL EVIDENCE** |
| Required Thunder Client/DevTools/Compass screenshots and `[RollNo]_SetA_Report.pdf` | **REQUIRES MANUAL EVIDENCE** |

## Viva quick notes

- **React:** components render UI from state and props; the Context API shares login state across the app without passing it through every component.
- **Express:** middleware and routers receive each HTTP request; controllers implement endpoint behavior and return structured JSON.
- **JWT:** after login the server signs an expiring token; protected requests send it as a Bearer token, and middleware verifies it before access.
- **bcrypt:** passwords are one-way hashed when stored and compared during login; the original password is never returned.
- **Mongoose:** schemas describe the three MongoDB document shapes, validate values, and define references and indexes.
- **Middleware:** request logging, token checking, role authorization, validation, not-found handling, and centralized errors are separate reusable steps.
- **Caching:** node-cache temporarily keeps the hub list in process memory; `X-Cache` makes hit/miss behavior observable, and updates invalidate the key.
- **EventEmitter:** booking emits a local event after persistence; its listener performs simulated slow notification work without blocking the HTTP response.
- **Lazy loading:** `React.lazy()` imports AgentPanel and AdminPanel only when their routes are opened, so Vite emits separate JavaScript chunks for both.
- **Admin role:** the admin dashboard uses separate admin-protected endpoints to manage hub operation and advance parcel status; public customer registration cannot create admins.
- **Richardson model:** resources and HTTP verbs/status codes reach Level 2; without hypermedia controls the implementation is not Level 3.

## GitHub submission

The required repository naming pattern is `itue301-exam-[roll-number]-[batch]`. Confirm the repository is public in GitHub settings and review for secrets before publishing. `.env` and `node_modules/` are excluded by `.gitignore`; commit only the `.env.example` templates.

For a new remote repository, the usual commands are:

```sh
git init
git add .
git commit -m "Build SwiftParcel courier booking system"
git branch -M main
git remote add origin <your-GitHub-repository-url>
git push -u origin main
git rev-parse HEAD
```

For an existing repository, do not repeat `git init` or `git remote add`; stage and commit the intended changes, then push only after confirming the configured remote and visibility. `git rev-parse HEAD` prints the actual local commit SHA; never substitute a guessed value.
