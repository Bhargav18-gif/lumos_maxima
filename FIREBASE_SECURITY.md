# Firebase Security & Data Monitoring Guide

This project (`lumos-maxima-3d72c`) now includes production-oriented Firestore Security Rules and index definitions:

- [`firestore.rules`](./firestore.rules) — Strict auth ownership, schema/type validation, price-integrity checks, no full card storage, immutable booking audit trail, read-only public catalog (`guides`, `experiences`), append-only `audit_logs`, and default deny.
- [`firestore.indexes.json`](./firestore.indexes.json) — Composite indexes for booking status filtering and `audit_logs` monitoring queries.
- [`firebase.json`](./firebase.json) — Connects Firestore rules/indexes and excludes config/docs from Hosting deploys.

## 1. Deploy Rules & Indexes

Run from `d:\lumos_maxima-main\lumos_maxima-main`:

```powershell
npm install -g firebase-tools
firebase login
firebase use lumos-maxima-3d72c
firebase deploy --only firestore:rules,firestore:indexes
```

> **Note:** Check the **Rules Playground** in Firebase Console → Firestore Database → Rules before deploying to test allowed and denied reads/writes.

## 2. Authentication Security Checklist (Firebase Console)

1. **Email Enumeration Protection:** Ensure it stays **Enabled** under Authentication → Settings → User actions (matches `auth/invalid-credential` handling in `firebase-auth.js`).
2. **Authorized Domains:** Under Authentication → Settings → Authorized domains, allow only your production domain(s) and `127.0.0.1` / `localhost` during development.
3. **Password Policy:** Enforce a minimum length (8+ chars recommended) under Authentication → Settings → Password policy.
4. **Email Verification (recommended):** Require `request.auth.token.email_verified == true` inside `isOwner(userId)` once email verification is added to the signup flow.
5. **Firebase App Check:** Register your web app with reCAPTCHA v3 / Enterprise and enforce App Check for Cloud Firestore to block automated scripts abusing your public Firebase Web API key.

## 3. Real-Time Data Monitoring & Alerts

1. **Firestore Usage & Rules Monitoring:** Firebase Console → Firestore → **Usage** tracks read/write/delete spikes and denied rules evaluations (`PERMISSION_DENIED`) in real time.
2. **Google Cloud Audit Logs:** In Google Cloud Console for project `lumos-maxima-3d72c`, enable **Data Access Audit Logs** for `firestore.googleapis.com` to track who accessed or modified data.
3. **Budget & Anomaly Alerts:** Set Cloud Billing budget alerts and Firestore quota alerts (e.g., sudden read/write spikes or elevated denied requests).
4. **App-Level `audit_logs` Collection:** Rules already allow signed-in users to **append** validated events to `audit_logs` while blocking client reads/edits/deletes. You can wire writes from `firebase-auth.js`, `planner.js`, and `payment.js` when you want custom application event auditing.

## 4. What These Rules Enforce

| Collection | Client Access | Key Protections |
| :--- | :--- | :--- |
| `users/{uid}` | Owner read/create/update (no delete) | Allowed keys & length limits only |
| `users/{uid}/trips/{tripId}` | Owner CRUD | Required `destination`, `dates`, ISO `createdAt`; immutable `createdAt` on update; lat/lng bounds |
| `users/{uid}/bookings/{bookingId}` | Owner read/create/cancel (no delete) | `cardLast4` only (4 digits, never full PAN); `guideFee`, 10% `serviceFee`, `total` math verified; `hours` 4–10; only `Confirmed → Cancelled` updates |
| `guides/{guideId}`, `experiences/{experienceId}` | Public read-only | Zero client writes (Admin SDK / Console only) |
| `audit_logs/{logId}` | Signed-in append-only | Strict event allowlist, `uid == request.auth.uid`, no client reads/updates/deletes |
| Everything else (`/{document=**}`) | Denied | Default deny |
