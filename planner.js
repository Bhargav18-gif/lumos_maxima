// planner.js

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

const auth = getAuth();
const db = getFirestore();

const tripForm = document.getElementById("trip-form");
const itineraryList = document.getElementById("itinerary-list");
const noTripsText = document.getElementById("no-trips-text");
const plannerStatus = document.getElementById("planner-status");

let currentUser = null;

function setStatus(message, isError = false) {
    if (!plannerStatus) return;
    plannerStatus.textContent = message || "";
    plannerStatus.style.color = isError ? "red" : "#555";
}

// Small helper: rough coords for some destinations
function guessCoordsForDestination(destination) {
    if (!destination) return null;
    const d = destination.toLowerCase();

    if (d.includes("varanasi")) {
        return { lat: 25.3176, lng: 82.9739 };
    }
    if (d.includes("goa")) {
        return { lat: 15.4909, lng: 73.8278 };
    }
    if (d.includes("delhi")) {
        return { lat: 28.6139, lng: 77.2090 };
    }
    if (d.includes("mumbai")) {
        return { lat: 19.0760, lng: 72.8777 };
    }
    // add more as you like

    return null; // unknown → no pin
}

function createTripCard(trip, onDeleteClick) {
    const card = document.createElement("div");
    card.className = "experience-card";

    const title = document.createElement("h3");
    title.textContent = trip.destination;

    const dates = document.createElement("p");
    dates.textContent = `Dates: ${trip.dates}`;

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
    tag.textContent = "Planned Trip";

    const actions = document.createElement("div");
    actions.style.marginTop = "10px";
    actions.style.display = "flex";
    actions.style.gap = "8px";

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "btn secondary-btn";
    deleteBtn.style.flex = "1";
    deleteBtn.onclick = onDeleteClick;

    const useBtn = document.createElement("button");
    useBtn.textContent = "Use in Chat";
    useBtn.className = "btn";
    useBtn.style.flex = "1";
    useBtn.onclick = () => {
        const chatInput = document.getElementById("chat-input");
        const chatWindow = document.getElementById("orbitto-chat-window");
        if (chatWindow) chatWindow.classList.remove("hidden");
        if (chatInput) {
            chatInput.value =
                `Help me design a detailed itinerary for my trip to ${trip.destination} between ${trip.dates}. ` +
                `Mood: ${trip.mood || "custom"}. Notes: ${trip.notes || "none"}.`;
            chatInput.focus();
        }
    };

    actions.appendChild(deleteBtn);
    actions.appendChild(useBtn);

    card.appendChild(title);
    card.appendChild(dates);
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

    trips.forEach((trip) => {
        const card = createTripCard(trip, async () => {
            await deleteTrip(trip.id);
        });
        itineraryList.appendChild(card);
    });
}

async function loadTripsForUser(user) {
    if (!user) {
        renderTrips([]);
        setStatus("Please log in to save and view your trips.", true);
        return;
    }

    try {
        setStatus("Loading your trips...");
        const tripsRef = collection(db, "users", user.uid, "trips");
        const q = query(tripsRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);

        const trips = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data()
        }));

        renderTrips(trips);
        setStatus(trips.length ? "" : "No trips yet. Create one using the form.");
    } catch (err) {
        console.error("Error loading trips:", err);
        setStatus("Failed to load trips. Please try again.", true);
    }
}

async function saveTrip(trip) {
    if (!currentUser) {
        setStatus("You must be logged in to save a trip.", true);
        alert("Login first to save trips.");
        return;
    }

    try {
        const tripsRef = collection(db, "users", currentUser.uid, "trips");
        await addDoc(tripsRef, {
            ...trip,
            createdAt: new Date().toISOString()
        });
        await loadTripsForUser(currentUser);
        setStatus("Trip saved ✅");
    } catch (err) {
        console.error("Error saving trip:", err);
        setStatus("Failed to save trip.", true);
    }
}

async function deleteTrip(tripId) {
    if (!currentUser) return;

    try {
        const tripDocRef = doc(db, "users", currentUser.uid, "trips", tripId);
        await deleteDoc(tripDocRef);
        await loadTripsForUser(currentUser);
    } catch (err) {
        console.error("Error deleting trip:", err);
        setStatus("Failed to delete trip.", true);
    }
}

if (tripForm) {
    tripForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const destination = document
            .getElementById("trip-destination")
            .value.trim();
        const dates = document
            .getElementById("trip-dates")
            .value.trim();
        const mood = document
            .getElementById("trip-mood")
            .value.trim();
        const budget = document
            .getElementById("trip-budget")
            .value.trim();
        const notes = document
            .getElementById("trip-notes")
            .value.trim();

        if (!destination || !dates) {
            alert("Destination and trip dates are required.");
            return;
        }

        const coords = guessCoordsForDestination(destination);

        const newTrip = {
            destination,
            dates,
            mood,
            budget,
            notes,
            ...(coords || {}) // adds lat/lng if known
        };

        await saveTrip(newTrip);
        tripForm.reset();
    });
}

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        setStatus(`Logged in as ${user.email}`);
        loadTripsForUser(user);
    } else {
        setStatus("Not logged in.", true);
        renderTrips([]);
    }
});
