# MediSlot – Clinic Appointment Booking System

**ITUE301 Advanced Web Development Frameworks – Practical Examination, Set B**

MediSlot is a full-stack MERN application in which patients register, log in, book in-person or video consultations with clinic doctors, and manage their appointments, while doctors manage their availability and move appointments through the consultation workflow.

| | |
|---|---|
| **Student name** | Bhavik Rabadiya |
| **Roll number** | 24DCE115 |
| **Batch** | B |
| **Repository** | `itue301-exam-24DCE115-B` |
| **Final commit SHA** | 5a98c976e559aa012f3532f38509ed13b6cb75bf |

---

## 1. Features

**Patients**
- Register (role is always forced to `patient` on the server) and log in with JWT (1-hour expiry).
- Book an appointment: choose an available doctor, a date, one of eight half-hour slots (09:00–12:30) and a visit type.
- Live fee preview: in-person = consultation fee, video = 80% of the fee rounded to the nearest rupee. The value is derived during render, and the server recalculates it independently.
- Booking confirmation with the generated appointment number (`MS` + timestamp + 4 random digits).
- "My Appointments" with reusable `AppointmentCard`s, colour-coded status badges, a VIDEO tag, and **status + visit-type filters that work together on the client**.
- Cancel a `booked` appointment. The card is updated in place from the API response, and the slot becomes free again.

**Doctors**
- Doctor Panel (`/doctor`) loaded with `React.lazy` + `Suspense` as a separate JS chunk.
- Doctor information, availability toggle (invalidates the server cache), status counters, and one-click status progression (`booked → checked-in → in-consultation → completed`).

**Backend**
- REST API under `/api/v1`, with separate route, controller, model and middleware layers.
- Middleware pipeline: `requestLogger` → `cors` → `express.json` → `authGuard` → `authorize(...roles)` → `validateAppointment` → controller → `notFound` → `errorHandler`.
- Double-booking prevention with a `findOne` check **plus a unique partial index** that makes it race-proof at the database level.
- `node-cache` (60 s TTL) on `GET /doctors` with an `X-Cache: HIT|MISS` header, invalidated on availability change.
- `EventEmitter`-based asynchronous SMS-reminder simulation (2 s) that never delays the HTTP 201 response.
- Uniform JSON errors `{ "success": false, "message": "…" }`. Mongoose `ValidationError`, `CastError` and `E11000` are mapped to 400/400/409. No stack traces or password hashes are ever returned.

## 2. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, React Router DOM 6, Context API, Hooks, Axios, plain CSS3 (responsive) |
| Backend | Node.js (≥18), Express 4, Mongoose 8, bcrypt, jsonwebtoken, node-cache, Node `EventEmitter`, dotenv, cors |
| Database | MongoDB **6.0 or newer** (local or Atlas). 6.0+ is required for the `$in` partial index. |

## 3. Project structure

```
medislot/
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/   NavBar.jsx · AppointmentCard.jsx · ProtectedRoute.jsx · Loading.jsx · Footer.jsx
│   │   ├── pages/        LoginPage.jsx · RegisterPage.jsx · BookAppointmentPage.jsx · MyAppointmentsPage.jsx · DoctorPanel.jsx
│   │   ├── context/      AuthContext.jsx · ToastContext.jsx
│   │   ├── services/     api.js            (Axios instance + endpoint helpers)
│   │   ├── routes/       DoctorPanelRoute.jsx (React.lazy) · DoctorPanelRoute.eager.jsx (comparison build only)
│   │   ├── utils/        format.js         (date DD/MM/YYYY, ₹ formatting, fee rule, constants)
│   │   ├── styles/       global.css
│   │   ├── App.jsx · main.jsx
│   ├── index.html · vite.config.js · .env.example · package.json
│
├── backend/
│   ├── config/db.js
│   ├── models/           User.js · Doctor.js · Appointment.js
│   ├── controllers/      authController.js · doctorController.js · appointmentController.js
│   ├── routes/           authRoutes.js · doctorRoutes.js · appointmentRoutes.js
│   ├── middleware/       requestLogger.js · authGuard.js · authorize.js · validateAppointment.js · errorHandler.js
│   ├── events/           appointmentEvents.js   (class extends EventEmitter, single shared instance)
│   ├── listeners/        reminderListener.js
│   ├── utils/            generateAppointmentNo.js · AppError.js · asyncHandler.js · cache.js · dateUtils.js
│   ├── seed/             seedDoctors.js
│   ├── server.js · .env.example · package.json
│
├── postman/MediSlot.postman_collection.json
├── docs/REPORT_TEMPLATE.md
├── README.md · .env.example · .gitignore
```

## 4. Prerequisites

- Node.js 18 or newer (`node -v`) and npm.
- MongoDB 6.0+: a local MongoDB Community Server **or** a free MongoDB Atlas cluster.
- Postman (for API evidence) and MongoDB Compass (for the database screenshot).

## 5. MongoDB setup

**Option A: local MongoDB**
1. Install MongoDB Community Server 6.0+ and start it (Windows: it runs as the "MongoDB" service; macOS: `brew services start mongodb-community`; Linux: `sudo systemctl start mongod`).
2. Use `MONGO_URI=mongodb://127.0.0.1:27017/medislot`.

**Option B: MongoDB Atlas**
1. Create a free M0 cluster, a database user, and allow your IP under *Network Access*.
2. Copy the connection string and add the database name, e.g. `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/medislot`.

The three collections (`users`, `doctors`, `appointments`) and all indexes are created automatically when the server starts (`syncIndexes()` in `config/db.js`).

### Database Schemas, Validation & Indexes

- **`users` (`backend/models/User.js`)** – `timestamps: true`
  - `name`: required `String` (trimmed)
  - `email`: required, unique, lowercase `String` (trimmed, email regex validated)
  - `password`: required `String`, `select: false` (stripped by `toJSON` transform)
  - `phone`: required `String` (exactly 10 digits `/^\d{10}$/`)
  - `role`: enum `['patient', 'doctor', 'admin']`, default `'patient'`
  - `doctorProfile`: `ObjectId` ref `'Doctor'`, default `null` (set for seeded doctor accounts)
- **`doctors` (`backend/models/Doctor.js`)** – `timestamps: true`
  - `name`: required `String` (trimmed)
  - `specialization`: required `String` (trimmed)
  - `consultationFee`: required `Number`, `min: 100`, `max: 5000`
  - `isAvailable`: `Boolean`, default `true`
- **`appointments` (`backend/models/Appointment.js`)** – `timestamps: true`
  - `appointmentNo`: required, unique `String`
  - `patientId`: required `ObjectId` ref `'User'`
  - `doctorId`: required `ObjectId` ref `'Doctor'`
  - `date`: required `Date` (stored at `00:00:00.000 UTC`)
  - `timeSlot`: required `String`, enum `['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']`
  - `visitType`: `String`, enum `['in-person', 'video']`, default `'in-person'`
  - `fee`: `Number`, `min: 0`
  - `status`: `String`, enum `['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']`, default `'booked'`
  - **Indexes:**
    - `appointmentNo_1`: `{ appointmentNo: 1 }` (`unique: true`)
    - `uniq_active_doctor_slot`: `{ doctorId: 1, date: 1, timeSlot: 1 }` (`unique: true`, `partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } }`)
    - `{ patientId: 1, date: -1 }`

## 6. Environment variables

`backend/.env` (copy from `backend/.env.example`):
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```
Optional: `CLIENT_ORIGIN` (default `http://localhost:5173`) and `SEED_DOCTOR_PASSWORD` (default `Doctor@123`).

`frontend/.env` (copy from `frontend/.env.example`):
```
VITE_API_URL=http://localhost:5000/api/v1
```

`.env` files are listed in `.gitignore`. Never commit real credentials.

## 7. Backend: install and run

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env   → then edit the values
npm run seed                # 4 doctors (1 unavailable) + a login for each doctor
npm start                   # = node server.js  → http://localhost:5000/api/v1
```
Expected start-up log:
```
[EVENTS] Reminder listener registered for "appointment-booked"
[DB] MongoDB connected: 127.0.0.1/medislot
[DB] Indexes synchronised
[SERVER] MediSlot API listening on http://localhost:5000/api/v1
```

## 8. Frontend: install and run

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
npm run build               # production build (lazy DoctorPanel chunk)
npm run build:eager         # comparison build WITHOUT lazy loading → dist-eager/
```

## 9. Test credentials

| Role | How to get it | Email | Password |
|---|---|---|---|
| Doctor (available) | `npm run seed` | `ananya.sharma@medislot.com` | `Doctor@123` |
| Doctor (available) | `npm run seed` | `rohan.mehta@medislot.com` | `Doctor@123` |
| Doctor (available) | `npm run seed` | `priya.nair@medislot.com` | `Doctor@123` |
| Doctor (**unavailable**) | `npm run seed` | `vikram.rao@medislot.com` | `Doctor@123` |
| Patient | Register at `/register` (or Postman request 1) | your choice | your choice (≥ 6 chars) |

Seeded doctors: Ananya Sharma (General Physician, ₹500), Rohan Mehta (Cardiologist, ₹1200), Priya Nair (Dermatologist, ₹799), Vikram Rao (Orthopaedic Surgeon, ₹1500, **unavailable**).

Doctor accounts are created only by the seed script, because public registration always produces patients.

## 10. API documentation

Base URL: `http://localhost:5000/api/v1`. Protected routes need `Authorization: Bearer <token>`.

| # | Method & path | Access | Body | Success | Errors |
|---|---|---|---|---|---|
| 1 | `POST /auth/register` | Public | `{name, email, password, phone}` (any `role` is ignored) | 201 `{user}` | 400 validation, 409 email exists |
| 2 | `POST /auth/login` | Public | `{email, password}` | 200 `{token, user}` | 400, 401 |
| 3 | `GET /doctors` | Public, cached 60 s | – | 200 `{doctors}` + `X-Cache: MISS/HIT` | 500 |
| 4 | `PATCH /doctors/:id` | doctor | `{isAvailable: bool}` or `{}` to toggle | 200 `{doctor}`, cache invalidated | 400 bad id, 401, 403 (not doctor / not own profile), 404 |
| 5 | `POST /appointments` | patient | `{doctorId, date:"YYYY-MM-DD", timeSlot, visitType}` | 201 `{appointment}` | 400 validation / doctor unavailable, 401, 403, 404 doctor, **409 slot taken** |
| 6 | `GET /appointments/my` | patient | – | 200 `{appointments}` (newest first, doctor populated) | 401, 403 |
| 7 | `PATCH /appointments/:id/cancel` | owner | – | 200 `{appointment}` | 400 not `booked`, 401, 403 not owner, 404 |
| 8 | `PATCH /appointments/:id/status` | doctor | `{status}` (next step only) | 200 `{appointment}` | 400 skipped/backward, 401, 403, 404 |
| + | `GET /appointments/doctor` | doctor | – | 200 the doctor's schedule | 401, 403 |
| + | `GET /auth/me` | logged in | – | 200 profile (incl. doctor profile) | 401 |
| + | `GET /health` | Public | – | 200 | – |

`:id` in routes 7–8 accepts either the MongoDB `_id` or the `appointmentNo`.

Error format (all errors): `{ "success": false, "message": "…" }`. Unknown routes return 404.

**Testing with Postman:** import `postman/MediSlot.postman_collection.json`, set the `doctorId` variable to Dr. Ananya Sharma's `_id` (from request 4) and `appointmentDate` to a future date, then run the requests in order. The login requests store tokens automatically.

## 11. Richardson Maturity Model

**Level 2.** The API exposes resource-oriented URIs (`/doctors`, `/appointments/:id`) and uses HTTP verbs (GET/POST/PATCH) and status codes (200/201/400/401/403/404/409/500) with their standard meanings.
It does not reach Level 3 because responses do not include hypermedia (HATEOAS) links that tell the client which actions are possible next.

## 12. Performance evidence

### 12A. Lazy-loading bundle comparison

Reproduce with `npm run build:eager` (DoctorPanel imported statically) and `npm run build` (DoctorPanel via `React.lazy`).

| Build | Main JS bundle (`index-*.js`) | gzip | DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading (`npm run build:eager`) | 259.64 kB | 84.75 kB | – (inside main bundle) |
| After lazy loading (`npm run build`) | 255.72 kB | 84.21 kB | `DoctorPanel-*.js` 5.22 kB (gzip 1.92 kB) |

> These values come from a real build of this code (Vite 5.4.21) made while preparing the project. **Re-run both commands on your own machine and replace the numbers with yours** before submission. Small differences between Vite versions are normal.

The saving is small because DoctorPanel is a small component. The benefit is that patients never download doctor-only code, and the difference grows as the panel grows.

### 12B. Browser network test (Slow 3G)

1. `npm run build && npm run preview -- --port 5173` (or `npm run dev`), open Chrome → DevTools (F12) → **Network**.
2. Tick **Disable cache**, choose **Slow 3G** in the throttling dropdown, and filter by **JS**.
3. Log in as a **patient** and browse Home / Book / My Appointments. No `DoctorPanel-*.js` request appears.
4. Log out, log in as a **doctor**. When `/doctor` opens, you briefly see "Loading doctor tools…", and a new request `DoctorPanel-*.js` appears in the Network list. Screenshot this.
   *(In `npm run dev` the file appears as `DoctorPanel.jsx` instead of a hashed chunk; use the build + preview for the report.)*

### 12C. Cache response times (`GET /api/v1/doctors`, Postman)

How to measure:
1. Restart the backend (empties the cache) or toggle a doctor's availability (invalidates it).
2. Send `GET {{baseUrl}}/doctors` → header `X-Cache: MISS`; note Postman's **Time**.
3. Send again within 60 s → `X-Cache: HIT`; note the time. Repeat 2 more times.
4. For each further MISS, wait 61 s (TTL) or toggle availability, then send again.
5. Average = (r1 + r2 + r3) / 3.

| Request | Response 1 | Response 2 | Response 3 | Average |
|---|---|---|---|---|
| MISS | ___ ms | ___ ms | ___ ms | ___ ms |
| HIT  | ___ ms | ___ ms | ___ ms | ___ ms |

> Left blank on purpose: fill this in with **your own** Postman measurements.

### 12D. Event timing (asynchronous reminder)

After a booking, the backend console shows the HTTP response logged first and the reminder finishing about 2 s later. This output was captured from this code during testing:

```
[POST] [/api/v1/appointments] [201] [4.79 ms]
[REMINDER] start 2026-12-08T07:50:55.772Z | MS17967162557692181 | Dr. Ananya Sharma | 2027-03-01 10:30
[REMINDER] done  2026-12-08T07:50:57.772Z | SMS reminder sent for MS17967162557692181
```

Why the order is guaranteed: `emit()` runs listeners synchronously, so the listener only schedules the work with `setImmediate` and returns. The controller then sends the 201, and `requestLogger` logs on `res.on('finish')`. The 2-second `setTimeout` resolves long after. Take your own screenshot of this output for the report.

## 13. Scaling analysis

> *"MediSlot will run the backend as 3 instances behind a load balancer. What goes wrong with your node-cache, your in-process EventEmitter, and your slot-clash check when two patients book the same slot on different instances at the same moment? What would you replace or add for each? Relate your answer to stateless service design."*

**node-cache** lives in each process's memory, so the three instances hold three independent caches. A `PATCH /doctors/:id` on instance A deletes `doctors:all` only on A, and B and C keep serving stale availability for up to 60 s. Replace it with a shared cache such as **Redis**, so one `DEL` invalidates for everyone.
**EventEmitter** events are process-local. A reminder is lost if that instance crashes or restarts, and other instances or worker services cannot consume it. Use a durable shared **message broker** (RabbitMQ, Kafka, or Redis Streams) with separate reminder workers and retries.
**Slot-clash check:** two requests on different instances can both run `findOne()`, both see "free", and both insert. A check-then-insert in application code is a race. The fix must be atomic in the shared database. This project already adds a **unique partial index** on `{doctorId, date, timeSlot}` for non-cancelled appointments, so MongoDB accepts only one insert and the other gets E11000 → 409. A multi-document transaction or a slot-lock collection would also work.
**Stateless design:** instances must not rely on local in-memory state, so that any instance can serve any request and instances can be added or removed freely. JWT auth is already stateless. Cache, events and locks belong in shared infrastructure (Redis, the broker, the database).

## 14. Implementation notes (viva quick reference)

- **Password safety:** bcrypt (10 rounds). `select:false` on `password`, a `toJSON` transform that strips it, and a whitelisted `toSafeUser()` in responses.
- **Role forcing:** `register` hard-codes `role: 'patient'`, so a client-sent `role` is ignored.
- **JWT:** payload `{ id, role }`, `expiresIn: '1h'`. `authGuard` returns 401 for a missing, invalid or expired token. `authorize(...roles)` returns 403.
- **Date handling:** `validateAppointment` converts `YYYY-MM-DD` to **midnight UTC**, so "same slot" is an exact equality match. It rejects impossible dates (e.g. 2026-02-31) and past dates.
- **Fee:** computed only on the server (`calculateFee`), and a client `fee` is ignored. The React page derives the preview during render (`const payableFee = …`), with no separate state.
- **Race-proof booking:** `findOne` gives a friendly early 409, and the unique partial index (`status ∈ active statuses`) is the real guarantee. Cancelled appointments leave the index, so the slot can be re-booked. Verified: 10 simultaneous identical requests → exactly one 201 and nine 409.
- **Status machine:** `STATUS_FLOW = [booked, checked-in, in-consultation, completed]`. Only `index + 1` is allowed, and anything else (including from `cancelled`) returns 400.
- **Ownership:** cancellation checks `appointment.patientId === req.user.id` (403 otherwise). Doctor accounts are linked to their Doctor document (`doctorProfile`), so a doctor can only toggle their own availability and progress their own appointments.
- **Frontend 401:** `MyAppointmentsPage`, `BookAppointmentPage` and `DoctorPanel` call `logout()` and navigate to `/` on any 401.
- **No refetch on cancel:** the page replaces the single item in state with the server's returned document.
- **Filters:** `visible = appointments.filter(statusMatch && visitMatch)` runs on every render, so no extra request is made.

## 15. Screenshot checklist (for `[RollNo]_SetB_Report.pdf`)

See `docs/REPORT_TEMPLATE.md` for the full report structure and step-by-step capture instructions.

- [ ] 1. MyAppointmentsPage with AppointmentCards, status badges and both filters
- [ ] 2. Postman `POST /api/v1/appointments` → **201**
- [ ] 3. Postman double-booked slot → **409**
- [ ] 4. `npm run build` output showing the separate `DoctorPanel-*.js` chunk
- [ ] 5. DevTools Network (Slow 3G) showing `DoctorPanel-*.js` loading only on `/doctor`
- [ ] 6. Postman response headers `X-Cache: MISS` and `X-Cache: HIT`
- [ ] 7. Backend console: POST 201 log before `[REMINDER] done`
- [ ] 8. MongoDB Compass showing a saved Appointment document

## 16. Quality-assurance results (performed while building)

Automated checks were run against a real MongoDB 8.0 instance:
- **API (53 checks, all passed):** registration (role forced, duplicate 409, phone validation 400), login and JWT (1 h, id + role), 401/403 enforcement, all five validation rules, unavailable doctor, booking 201 with server-side fee, double-booking 409, 10-way concurrent race (1×201, 9×409), sorting and population, cancellation rules and re-booking a freed slot, every legal and illegal status transition, cache HIT/MISS and invalidation, CastError 400, unknown route 404, malformed JSON 400, and reminder log ordering.
- **Browser (Playwright, end to end):** register → login → book (fee preview ₹960 for a ₹1200 video visit) → 409 message → three cards → both filters alone and combined with no extra API call → cancel → 401 auto-logout → doctor login → DoctorPanel chunk fetched only on `/doctor` → status progression → availability toggle → mobile layout without horizontal overflow, with no console errors.

## 17. GitHub submission

```bash
cd medislot
git init
git add .
git status                       # make sure NO .env and NO node_modules are listed
git commit -m "MediSlot: ITUE301 Set B – complete MERN implementation"
git branch -M main
```
Create a **public** repository on GitHub named `itue301-exam-<your-roll-number>-<your-batch>` (no README, no .gitignore, because the project already has them). Then:
```bash
git remote add origin https://github.com/<your-username>/itue301-exam-<roll>-<batch>.git
git push -u origin main
```
Get the final commit SHA:
```bash
git rev-parse HEAD               # full SHA
git log -1 --oneline             # short SHA + message
```
Put the SHA in the table at the top of this README and in the PDF report. If you change this README afterwards, commit and push again and record the **new** SHA.
