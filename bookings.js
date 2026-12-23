// bookings.js — View, filter & cancel bookings (Firestore for signed-in users + localStorage demo bookings)

import {
    getFirestore,
    collection,
    getDocs,
    updateDoc,
    doc,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

import {
    formatINR,
    loadLocalBookings,
    cancelLocalBooking
} from "./guides-data.js";
import { logAuditEvent } from "./audit-logger.js";

const auth = getAuth();
const db = getFirestore();

let currentUser = null;
let allBookings = [];
let activeFilter = "all";
let pendingCancelKey = null;

function setStatus(message, isError = false) {
    const el = document.getElementById("bookings-status");
    if (!el) return;
    el.textContent = message || "";
    el.style.color = isError ? "#fca5a5" : "rgba(226, 232, 240, 0.9)";
}

function getBookingKey(booking) {
    return `${booking.storage}:${booking.id}`;
}

async function fetchBookings() {
    const localItems = loadLocalBookings().map((b) => ({
        ...b,
        storage: "local"
    }));

    if (!currentUser) {
        allBookings = localItems.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        setStatus(
            allBookings.length
                ? "Showing bookings saved locally in this browser (demo mode)."
                : "Not signed in. Book a guide to test demo bookings or sign in to sync your account."
        );
        renderBookings();
        return;
    }

    try {
        setStatus("Loading your bookings...");
        const bookingsRef = collection(db, "users", currentUser.uid, "bookings");
        const q = query(bookingsRef, orderBy("createdAt", "desc"));
        const snap = await getDocs(q);

        const cloudItems = snap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
            storage: "cloud"
        }));

        allBookings = [...cloudItems, ...localItems].sort((a, b) =>
            (b.createdAt || "").localeCompare(a.createdAt || "")
        );
        setStatus(`Signed in as ${currentUser.email}`);
    } catch (err) {
        console.warn("Could not fetch cloud bookings; showing local bookings:", err);
        allBookings = localItems.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        setStatus("Could not load account bookings. Showing locally saved bookings.", true);
    }

    renderBookings();
}

async function handleCancelBooking(booking) {
    try {
        if (booking.storage === "cloud" && currentUser) {
            const ref = doc(db, "users", currentUser.uid, "bookings", booking.id);
            await updateDoc(ref, {
                status: "Cancelled",
                cancelledAt: new Date().toISOString()
            });
            await logAuditEvent(
                "booking_cancelled",
                `users/${currentUser.uid}/bookings/${booking.id}`,
                {
                    reference: booking.reference || booking.id,
                    guideId: booking.guideId || ""
                },
                currentUser
            );
        } else {
            cancelLocalBooking(booking.id);
        }
        pendingCancelKey = null;
        await fetchBookings();
    } catch (err) {
        console.error("Cancel booking error:", err);
        setStatus("Failed to cancel booking. Please try again.", true);
    }
}

function createBookingCard(booking) {
    const card = document.createElement("div");
    card.className = "experience-card booking-card";

    const header = document.createElement("div");
    header.className = "booking-card-header";

    const title = document.createElement("h3");
    title.textContent = booking.guideName || "Local Guide";

    const statusBadge = document.createElement("span");
    const isCancelled = booking.status === "Cancelled";
    statusBadge.className = isCancelled ? "status-badge status-cancelled" : "status-badge status-confirmed";
    statusBadge.textContent = isCancelled ? "Cancelled" : "Confirmed";

    header.appendChild(title);
    header.appendChild(statusBadge);

    const refP = document.createElement("p");
    refP.className = "booking-ref";
    refP.textContent = `Ref: ${booking.reference || booking.id} • ${booking.storage === "cloud" ? "Account" : "Saved locally (demo)"}`;

    const detailsP = document.createElement("p");
    detailsP.textContent = `${booking.city || "India"} • ${booking.date} at ${booking.time} (${booking.hours} hrs)`;

    const totalP = document.createElement("p");
    const totalStrong = document.createElement("strong");
    totalStrong.textContent = `Total: ${formatINR(booking.total || 0)}`;
    totalP.appendChild(totalStrong);
    if (booking.cardLast4) {
        totalP.appendChild(document.createTextNode(` • Card •••• ${booking.cardLast4}`));
    }

    card.appendChild(header);
    card.appendChild(refP);
    card.appendChild(detailsP);
    card.appendChild(totalP);

    if (booking.notes) {
        const notesP = document.createElement("p");
        notesP.style.marginTop = "6px";
        const notesLabel = document.createElement("strong");
        notesLabel.textContent = "Notes: ";
        notesP.appendChild(notesLabel);
        notesP.appendChild(document.createTextNode(booking.notes));
        card.appendChild(notesP);
    }

    const actions = document.createElement("div");
    actions.className = "booking-card-actions";

    const rebookLink = document.createElement("a");
    rebookLink.href = `payment.html?service=guide&guideId=${encodeURIComponent(booking.guideId || "g1")}`;
    rebookLink.className = "btn secondary-btn";
    rebookLink.textContent = "Book Again";
    actions.appendChild(rebookLink);

    const bookingKey = getBookingKey(booking);
    if (!isCancelled) {
        if (pendingCancelKey === bookingKey) {
            const confirmBtn = document.createElement("button");
            confirmBtn.type = "button";
            confirmBtn.className = "btn danger-btn";
            confirmBtn.textContent = "Confirm Cancel";
            confirmBtn.addEventListener("click", () => handleCancelBooking(booking));

            const keepBtn = document.createElement("button");
            keepBtn.type = "button";
            keepBtn.className = "btn secondary-btn";
            keepBtn.textContent = "Keep";
            keepBtn.addEventListener("click", () => {
                pendingCancelKey = null;
                renderBookings();
            });

            actions.appendChild(confirmBtn);
            actions.appendChild(keepBtn);
        } else {
            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn secondary-btn";
            cancelBtn.textContent = "Cancel Booking";
            cancelBtn.addEventListener("click", () => {
                pendingCancelKey = bookingKey;
                renderBookings();
            });
            actions.appendChild(cancelBtn);
        }
    }

    card.appendChild(actions);
    return card;
}

function renderBookings() {
    const list = document.getElementById("bookings-list");
    const emptyState = document.getElementById("bookings-empty");
    if (!list) return;

    const filtered = allBookings.filter((b) => {
        if (activeFilter === "confirmed") return b.status !== "Cancelled";
        if (activeFilter === "cancelled") return b.status === "Cancelled";
        return true;
    });

    list.innerHTML = "";
    if (!filtered.length) {
        if (emptyState) emptyState.classList.remove("hidden");
        return;
    }

    if (emptyState) emptyState.classList.add("hidden");
    filtered.forEach((booking) => list.appendChild(createBookingCard(booking)));
}

document.addEventListener("DOMContentLoaded", () => {
    const filterButtons = document.querySelectorAll(".booking-filter-btn");
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            activeFilter = btn.dataset.filter || "all";
            pendingCancelKey = null;
            filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
            renderBookings();
        });
    });

    renderBookings();
});

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    fetchBookings();
});
