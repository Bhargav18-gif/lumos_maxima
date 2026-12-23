// audit-logger.js — Appends validated security/activity events to Firestore `audit_logs`
// Matches firestore.rules: uid == request.auth.uid, strict event allowlist, ISO timestamp.
// Non-blocking: failures log a warning and never interrupt primary user flows.

import {
    getFirestore,
    collection,
    addDoc
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

const ALLOWED_EVENTS = new Set([
    "trip_created",
    "trip_updated",
    "trip_deleted",
    "booking_created",
    "booking_cancelled",
    "auth_login",
    "auth_signup",
    "auth_logout"
]);

export async function logAuditEvent(event, resource, metadata = null, explicitUser = null) {
    if (!ALLOWED_EVENTS.has(event)) {
        console.warn("Skipped unknown audit event:", event);
        return false;
    }

    try {
        const auth = getAuth();
        const user = explicitUser || auth.currentUser;
        if (!user || !user.uid) return false;

        const db = getFirestore();
        const payload = {
            uid: user.uid,
            event,
            resource: String(resource || event).trim().slice(0, 160) || event,
            timestamp: new Date().toISOString()
        };

        if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
            payload.metadata = metadata;
        }

        await addDoc(collection(db, "audit_logs"), payload);
        return true;
    } catch (err) {
        console.warn(`Audit log failed (${event}):`, err?.message || err);
        return false;
    }
}
