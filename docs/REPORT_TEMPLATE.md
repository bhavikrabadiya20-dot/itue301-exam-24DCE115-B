# [RollNo]_SetB_Report – structure and evidence guide

Use this as the skeleton for `[RollNo]_SetB_Report.pdf` (e.g. write it in Word/Google Docs and export it to PDF).
**Every screenshot must be one you took yourself of your own running system. Do not reuse or edit images.**

---

## Cover page
- Course: ITUE301 Advanced Web Development Frameworks – Practical Examination, Set B
- Project: MediSlot – Clinic Appointment Booking System
- Name · Roll number · Batch · Date
- GitHub repository URL (`itue301-exam-[roll-number]-[batch]`) and **final commit SHA** (`git rev-parse HEAD`)

## 1. Overview (½ page)
What MediSlot does, the tech stack, and the folder structure (copy from README §3).

## 2. Task-by-task summary
| Task | What was implemented | Key files |
|---|---|---|
| Database design | User / Doctor / Appointment schemas, indexes, seed | `backend/models/*`, `seed/seedDoctors.js` |
| Auth & authorization | bcrypt, JWT 1 h, authGuard, authorize, ProtectedRoute | `authController.js`, `middleware/*`, `AuthContext.jsx` |
| React frontend | 5 pages, AppointmentCard, filters, lazy DoctorPanel | `frontend/src/*` |
| REST API & middleware | 8+ endpoints, logger, validation, error handling | `routes/*`, `controllers/*` |
| Caching & events | node-cache on /doctors, EventEmitter reminder | `utils/cache.js`, `events/*`, `listeners/*` |

## 3. Evidence screenshots

For each figure, give a caption and 1–2 lines saying what it proves.

**Figure 1: MyAppointmentsPage**
Log in as a patient who has at least 3 appointments: one video, one cancelled, and one progressed by a doctor (e.g. checked-in). Show the cards, the coloured badges and the VIDEO tag. Set one filter (e.g. Status = booked) so both dropdowns are visible.

**Figure 2: Postman POST /api/v1/appointments → 201**
Postman collection request 5. The screenshot must show the URL, the Authorization header or tab, the body, the **201 Created** status and the response JSON (appointmentNo, fee).

**Figure 3: Postman double booking → 409**
Request 6 (same doctor, date and slot). Show **409 Conflict** and the message "This doctor is already booked for the selected time slot."

**Figure 4: Build output with a separate DoctorPanel chunk**
In `frontend/`: `npm run build`. Screenshot the terminal showing `dist/assets/DoctorPanel-xxxx.js`. Optionally run `npm run build:eager` too and show that no DoctorPanel chunk appears (this gives the README comparison table).

**Figure 5: DevTools Network, Slow 3G**
Follow README §12B. Show the throttling set to Slow 3G, the JS filter, and the `DoctorPanel-*.js` request appearing after navigating to `/doctor`.

**Figure 6: X-Cache headers**
Postman request 4 twice. Show the **Headers** tab of the response with `X-Cache: MISS` (first) and `X-Cache: HIT` (second). Two screenshots side by side is fine.

**Figure 7: Asynchronous reminder ordering**
Book an appointment, then screenshot the backend terminal showing:
`[POST] [/api/v1/appointments] [201] [x ms]` → `[REMINDER] start …` → `[REMINDER] done …` (≈2 s later).

**Figure 8: MongoDB Compass**
Connect Compass to your `MONGO_URI`, open `medislot` → `appointments`, and expand one document so `appointmentNo`, `patientId`, `doctorId`, `date` (midnight UTC), `timeSlot`, `visitType`, `fee`, `status`, `createdAt` and `updatedAt` are visible. Optionally also show the **Indexes** tab (`uniq_active_doctor_slot`, `patientId_1_date_-1`).

## 4. Performance tables
- Lazy-loading bundle comparison (README §12A, with **your** numbers).
- Cache MISS/HIT response times (README §12C, with **your** Postman timings and the averages calculated from them).

## 5. Richardson Maturity Model
Copy README §11.

## 6. Scaling analysis
Copy README §13.

## 7. Conclusion
2–3 sentences on what works and what you would improve (e.g. Redis, a message broker, HATEOAS links).
