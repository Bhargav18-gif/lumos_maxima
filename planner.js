// planner.js — Trip planner CRUD (create, edit/update, two-step delete) + date picker + audit logs

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    doc,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

import { logAuditEvent } from "./audit-logger.js";

const auth = getAuth();
const db = getFirestore();

const tripForm = document.getElementById("trip-form");
const formHeading = document.getElementById("trip-form-heading");
const submitBtn = document.getElementById("trip-submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const authCta = document.getElementById("planner-auth-cta");

const destinationInput = document.getElementById("trip-destination");
const startDateInput = document.getElementById("trip-start-date");
const endDateInput = document.getElementById("trip-end-date");
const durationPreview = document.getElementById("trip-duration-preview");
const moodInput = document.getElementById("trip-mood");
const budgetInput = document.getElementById("trip-budget");
const notesInput = document.getElementById("trip-notes");

const itineraryList = document.getElementById("itinerary-list");
const noTripsText = document.getElementById("no-trips-text");
const plannerStatus = document.getElementById("planner-status");

let currentUser = null;
let cachedTrips = [];
let editingTrip = null;
let pendingDeleteId = null;

function setStatus(message, isError = false) {
    if (!plannerStatus) return;
    plannerStatus.textContent = message || "";
    plannerStatus.style.color = isError ? "#b91c1c" : "#475569";
}

function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function formatDateRange(startISO, endISO) {
    return `${startISO} to ${endISO}`;
}

function parseDateRange(datesStr) {
    if (!datesStr || typeof datesStr !== "string") return { start: "", end: "" };
    const isoRange = datesStr.match(/(\d{4}-\d{2}-\d{2})\s*(?:to|-)\s*(\d{4}-\d{2}-\d{2})/i);
    if (isoRange) {
        return { start: isoRange[1], end: isoRange[2] };
    }
    return { start: "", end: "" };
}

function formatDisplayDateRange(datesStr) {
    const { start, end } = parseDateRange(datesStr);
    if (!start || !end) return datesStr;
    try {
        const opts = { day: "numeric", month: "short", year: "numeric" };
        const s = new Date(`${start}T00:00:00`).toLocaleDateString("en-IN", opts);
        const e = new Date(`${end}T00:00:00`).toLocaleDateString("en-IN", opts);
        return s === e ? s : `${s} – ${e}`;
    } catch {
        return datesStr;
    }
}

function updateDurationPreview() {
    if (!durationPreview) return;
    const start = startDateInput?.value || "";
    const end = endDateInput?.value || "";

    if (!start || !end) {
        durationPreview.textContent = "";
        return;
    }

    const msPerDay = 24 * 60 * 60 * 1000;
    const startMs = Date.parse(`${start}T00:00:00Z`);
    const endMs = Date.parse(`${end}T00:00:00Z`);
    const diffDays = Math.round((endMs - startMs) / msPerDay);

    if (diffDays < 0) {
        durationPreview.textContent = "End date must be on or after the start date.";
        durationPreview.style.color = "#b91c1c";
        return;
    }

    const totalDays = diffDays + 1;
    durationPreview.style.color = "#475569";
    durationPreview.textContent =
        totalDays === 1
            ? "Duration: 1 day (day trip)"
            : `Duration: ${totalDays} days • ${diffDays} ${diffDays === 1 ? "night" : "nights"}`;
}

function initDatePickers() {
    const today = getTodayISO();
    if (startDateInput) startDateInput.min = today;
    if (endDateInput) endDateInput.min = today;

    if (startDateInput) {
        startDateInput.addEventListener("change", () => {
            if (endDateInput) {
                endDateInput.min = startDateInput.value || today;
                if (endDateInput.value && startDateInput.value && endDateInput.value < startDateInput.value) {
                    endDateInput.value = startDateInput.value;
                }
            }
            updateDurationPreview();
        });
    }

    if (endDateInput) {
        endDateInput.addEventListener("change", updateDurationPreview);
    }
}

// Rough coords for supported destinations
function guessCoordsForDestination(destination) {
    if (!destination) return null;
    const d = destination.toLowerCase();

    if (d.includes("varanasi")) return { lat: 25.3176, lng: 82.9739 };
    if (d.includes("goa")) return { lat: 15.4909, lng: 73.8278 };
    if (d.includes("delhi")) return { lat: 28.6139, lng: 77.209 };
    if (d.includes("mumbai")) return { lat: 19.076, lng: 72.8777 };

    return null;
}

function enterEditMode(trip) {
    editingTrip = trip;
    pendingDeleteId = null;

    if (formHeading) formHeading.textContent = "Edit Trip Plan";
    if (submitBtn) submitBtn.textContent = "Update Trip Plan";
    if (cancelEditBtn) cancelEditBtn.classList.remove("hidden");

    if (destinationInput) destinationInput.value = trip.destination || "";
    if (moodInput) moodInput.value = trip.mood || "";
    if (budgetInput) budgetInput.value = trip.budget || "";
    if (notesInput) notesInput.value = trip.notes || "";

    const { start, end } = parseDateRange(trip.dates);
    if (startDateInput) {
        // Allow keeping an existing past date while editing
        startDateInput.removeAttribute("min");
        startDateInput.value = start;
    }
    if (endDateInput) {
        endDateInput.min = start || "";
        endDateInput.value = end;
    }

    updateDurationPreview();
    setStatus(`Editing "${trip.destination}".${!start ? " Pick your start and end dates below." : ""}`);
    tripForm?.scrollIntoView({ behavior: "smooth", block: "start" });
    destinationInput?.focus();
    renderTrips(cachedTrips);
}

function exitEditMode(shouldResetForm = true) {
    editingTrip = null;
    if (formHeading) formHeading.textContent = "Create a Trip Plan";
    if (submitBtn) submitBtn.textContent = "Save Trip Plan";
    if (cancelEditBtn) cancelEditBtn.classList.add("hidden");

    const today = getTodayISO();
    if (startDateInput) startDateInput.min = today;
    if (endDateInput) endDateInput.min = today;

    if (shouldResetForm && tripForm) {
        tripForm.reset();
    }
    updateDurationPreview();
    renderTrips(cachedTrips);
}

function createTripCard(trip) {
    const card = document.createElement("div");
    card.className = "experience-card";
    if (editingTrip && editingTrip.id === trip.id) {
        card.classList.add("trip-editing");
    }

    const title = document.createElement("h3");
    title.textContent = trip.destination;

    const dates = document.createElement("p");
    dates.textContent = `Dates: ${formatDisplayDateRange(trip.dates)}`;

    card.appendChild(title);
    card.appendChild(dates);

    if (trip.mood) {
        const mood = document.createElement("p");
        mood.textContent = `Mood: ${trip.mood}`;
        card.appendChild(mood);
    }

    if (trip.budget) {
        const budget = document.createElement("p");
        budget.textContent = `Budget: ${trip.budget}`;
        card.appendChild(budget);
    }

    if (trip.notes) {
        const notes = document.createElement("p");
        notes.textContent = `Notes: ${trip.notes}`;
        card.appendChild(notes);
    }

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = editingTrip && editingTrip.id === trip.id ? "Editing…" : "Planned Trip";

    const actions = document.createElement("div");
    actions.className = "trip-card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.className = "btn secondary-btn";
    editBtn.addEventListener("click", () => enterEditMode(trip));

    const useBtn = document.createElement("button");
    useBtn.type = "button";
    useBtn.textContent = "Use in Chat";
    useBtn.className = "btn primary-btn";
    useBtn.addEventListener("click", () => {
        const chatInput = document.getElementById("chat-input");
        const chatWindow = document.getElementById("orbitto-chat-window");
        if (chatWindow) chatWindow.classList.remove("hidden");
        if (chatInput) {
            chatInput.value =
                `Help me design a detailed itinerary for my trip to ${trip.destination} between ${formatDisplayDateRange(trip.dates)}. ` +
                `Mood: ${trip.mood || "custom"}. Budget: ${trip.budget || "flexible"}. Notes: ${trip.notes || "none"}.`;
            chatInput.focus();
        }
    });

    actions.appendChild(editBtn);
    actions.appendChild(useBtn);

    if (pendingDeleteId === trip.id) {
        const confirmDelBtn = document.createElement("button");
        confirmDelBtn.type = "button";
        confirmDelBtn.textContent = "Confirm Delete";
        confirmDelBtn.className = "btn danger-btn";
        confirmDelBtn.addEventListener("click", () => deleteTrip(trip));

        const keepBtn = document.createElement("button");
        keepBtn.type = "button";
        keepBtn.textContent = "Keep";
        keepBtn.className = "btn secondary-btn";
        keepBtn.addEventListener("click", () => {
            pendingDeleteId = null;
            renderTrips(cachedTrips);
        });

        actions.appendChild(confirmDelBtn);
        actions.appendChild(keepBtn);
    } else {
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "btn secondary-btn";
        deleteBtn.addEventListener("click", () => {
            pendingDeleteId = trip.id;
            renderTrips(cachedTrips);
        });
        actions.appendChild(deleteBtn);
    }

    card.appendChild(tag);
    card.appendChild(actions);

    return card;
}

function renderTrips(trips) {
    if (!itineraryList) return;
    itineraryList.innerHTML = "";

    if (!trips.length) {
        if (noTripsText) noTripsText.style.display = "block";
        return;
    }

    if (noTripsText) noTripsText.style.display = "none";
    trips.forEach((trip) => itineraryList.appendChild(createTripCard(trip)));
}

async function loadTripsForUser(user) {
    if (!user) {
        cachedTrips = [];
        renderTrips([]);
        setStatus("Please log in to save and manage your trips.", true);
        if (authCta) authCta.classList.remove("hidden");
        return;
    }

    if (authCta) authCta.classList.add("hidden");

    try {
        setStatus("Loading your trips...");
        const tripsRef = collection(db, "users", user.uid, "trips");
        const q = query(tripsRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);

        cachedTrips = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        renderTrips(cachedTrips);
        setStatus(cachedTrips.length ? "" : "No trips yet. Create one using the form.");
    } catch (err) {
        console.error("Error loading trips:", err);
        setStatus("Failed to load trips. Please try again.", true);
    }
}

async function saveTrip(trip) {
    if (!currentUser) {
        setStatus("You must be logged in to save a trip.", true);
        if (authCta) authCta.classList.remove("hidden");
        return false;
    }

    try {
        const tripsRef = collection(db, "users", currentUser.uid, "trips");
        const docRef = await addDoc(tripsRef, {
            ...trip,
            createdAt: new Date().toISOString()
        });
        await logAuditEvent(
            "trip_created",
            `users/${currentUser.uid}/trips/${docRef.id}`,
            { destination: trip.destination, dates: trip.dates },
            currentUser
        );
        await loadTripsForUser(currentUser);
        setStatus("Trip saved!");
        return true;
    } catch (err) {
        console.error("Error saving trip:", err);
        setStatus("Failed to save trip. Please try again.", true);
        return false;
    }
}

async function updateTrip(existingTrip, updatedFields) {
    if (!currentUser) {
        setStatus("You must be logged in to update a trip.", true);
        if (authCta) authCta.classList.remove("hidden");
        return false;
    }

    try {
        const tripDocRef = doc(db, "users", currentUser.uid, "trips", existingTrip.id);
        await updateDoc(tripDocRef, {
            ...updatedFields,
            // Preserve createdAt to satisfy firestore.rules immutability check
            createdAt: existingTrip.createdAt
        });
        await logAuditEvent(
            "trip_updated",
            `users/${currentUser.uid}/trips/${existingTrip.id}`,
            { destination: updatedFields.destination, dates: updatedFields.dates },
            currentUser
        );
        exitEditMode(true);
        await loadTripsForUser(currentUser);
        setStatus("Trip updated!");
        return true;
    } catch (err) {
        console.error("Error updating trip:", err);
        setStatus("Failed to update trip. Please try again.", true);
        return false;
    }
}

async function deleteTrip(trip) {
    if (!currentUser) return;

    try {
        const tripDocRef = doc(db, "users", currentUser.uid, "trips", trip.id);
        await deleteDoc(tripDocRef);
        await logAuditEvent(
            "trip_deleted",
            `users/${currentUser.uid}/trips/${trip.id}`,
            { destination: trip.destination || "" },
            currentUser
        );
        if (editingTrip && editingTrip.id === trip.id) {
            exitEditMode(true);
        }
        pendingDeleteId = null;
        await loadTripsForUser(currentUser);
        setStatus("Trip deleted.");
    } catch (err) {
        console.error("Error deleting trip:", err);
        setStatus("Failed to delete trip.", true);
    }
}

initDatePickers();

if (cancelEditBtn) {
    cancelEditBtn.addEventListener("click", () => {
        exitEditMode(true);
        setStatus("Edit cancelled.");
    });
}

if (tripForm) {
    tripForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const destination = (destinationInput?.value || "").trim();
        const startDate = (startDateInput?.value || "").trim();
        const endDate = (endDateInput?.value || "").trim();
        const mood = (moodInput?.value || "").trim();
        const budget = (budgetInput?.value || "").trim();
        const notes = (notesInput?.value || "").trim();

        if (!destination || !startDate || !endDate) {
            setStatus("Destination, start date, and end date are required.", true);
            return;
        }

        if (endDate < startDate) {
            setStatus("End date must be on or after the start date.", true);
            endDateInput?.focus();
            return;
        }

        const dates = formatDateRange(startDate, endDate);
        const coords = guessCoordsForDestination(destination);

        const tripPayload = {
            destination,
            dates,
            mood,
            budget,
            notes,
            ...(coords || {})
        };

        if (editingTrip) {
            await updateTrip(editingTrip, tripPayload);
        } else {
            const saved = await saveTrip(tripPayload);
            if (saved) {
                tripForm.reset();
                updateDurationPreview();
            }
        }
    });
}

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        setStatus(`Logged in as ${user.email}`);
        if (authCta) authCta.classList.add("hidden");
        loadTripsForUser(user);
    } else {
        setStatus("Not logged in.", true);
        if (authCta) authCta.classList.remove("hidden");
        editingTrip = null;
        cachedTrips = [];
        renderTrips([]);
    }
});
