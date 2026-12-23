// payment.js — Shared guide selector, live pricing, validation & booking persistence (Firestore / localStorage fallback)

import {
    getFirestore,
    collection,
    addDoc
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

import {
    GUIDES,
    MIN_BOOKING_HOURS,
    MAX_BOOKING_HOURS,
    getGuideById,
    formatINR,
    calculateBookingTotals,
    addLocalBooking
} from "./guides-data.js";
import { logAuditEvent } from "./audit-logger.js";

const auth = getAuth();
const db = getFirestore();
let currentUser = null;

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    const notice = document.getElementById("booking-storage-note");
    if (!notice) return;
    if (user) {
        notice.textContent = `Signed in as ${user.email} — confirmed bookings will be saved to your account.`;
    } else {
        notice.textContent = "Not signed in — confirmed bookings will be saved locally in this browser (demo mode).";
    }
});

function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getTomorrowISO() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const d = String(tomorrow.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function validateExpiry(expiryValue) {
    const match = expiryValue.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!match) return "Enter expiry as MM/YY (e.g., 08/28).";
    const expMonth = Number(match[1]);
    const expYear = 2000 + Number(match[2]);
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    if (expYear < curYear || (expYear === curYear && expMonth < curMonth)) {
        return "Card expiry date cannot be in the past.";
    }
    return null;
}

function generateReference() {
    const part = Math.random().toString(36).slice(2, 8).padEnd(6, "0").toUpperCase();
    return `HG-${part}`;
}

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const initialGuideId = params.get("guideId");
    let selectedGuide = getGuideById(initialGuideId) || GUIDES[0];

    const guideSelect = document.getElementById("guide-select");
    const headingEl = document.getElementById("selected-guide-heading");
    const nameEl = document.getElementById("selected-guide-name");
    const summaryEl = document.getElementById("selected-guide-summary");
    const rateEl = document.getElementById("selected-guide-rate");

    const dateInput = document.getElementById("booking-date");
    const timeInput = document.getElementById("booking-time");
    const hoursInput = document.getElementById("hours");
    const notesInput = document.getElementById("notes");

    const guideFeeLabel = document.getElementById("guide-fee-label");
    const guideFeeAmount = document.getElementById("guide-fee-amount");
    const serviceFeeAmount = document.getElementById("service-fee-amount");
    const totalDueAmount = document.getElementById("total-due-amount");
    const cardNumberInput = document.getElementById("card-number");
    const expiryInput = document.getElementById("expiry");
    const cvcInput = document.getElementById("cvc");
    const errorBox = document.getElementById("payment-error");
    const paySubmitBtn = document.getElementById("pay-submit-btn");
    const paymentForm = document.getElementById("payment-form");
    const confirmationBox = document.getElementById("booking-confirmation");

    // Populate date min/default (no past dates)
    if (dateInput) {
        const today = getTodayISO();
        dateInput.min = today;
        if (!dateInput.value || dateInput.value < today) {
            dateInput.value = getTomorrowISO();
        }
    }

    // Populate guide selector from shared GUIDES list
    if (guideSelect) {
        guideSelect.innerHTML = "";
        GUIDES.forEach((guide) => {
            const option = document.createElement("option");
            option.value = guide.id;
            option.textContent = `${guide.name} — ${guide.city} (₹${guide.hourlyRate}/hr • ★ ${guide.rating.toFixed(1)})`;
            guideSelect.appendChild(option);
        });
        guideSelect.value = selectedGuide.id;
    }

    function showError(msg) {
        if (!errorBox) return;
        if (!msg) {
            errorBox.textContent = "";
            errorBox.classList.add("hidden");
            return;
        }
        errorBox.textContent = msg;
        errorBox.classList.remove("hidden");
    }

    function renderSelectedGuide() {
        if (headingEl) headingEl.textContent = `Your Selected Guide: ${selectedGuide.name}`;
        if (nameEl) nameEl.textContent = selectedGuide.name;
        if (summaryEl) {
            summaryEl.textContent = `★ ${selectedGuide.rating.toFixed(1)} (${selectedGuide.reviewCount} reviews) | ${selectedGuide.city} • ${selectedGuide.specialty} (${selectedGuide.languages.join(", ")})`;
        }
        if (rateEl) {
            rateEl.innerHTML = "";
            rateEl.appendChild(document.createTextNode("Rate: "));
            const strong = document.createElement("strong");
            strong.textContent = `₹${selectedGuide.hourlyRate.toLocaleString("en-IN")} / hour`;
            rateEl.appendChild(strong);
            rateEl.appendChild(document.createTextNode(` (${MIN_BOOKING_HOURS}-hour minimum)`));
        }
    }

    function getValidHours() {
        const parsed = parseInt(hoursInput ? hoursInput.value : String(MIN_BOOKING_HOURS), 10);
        if (Number.isNaN(parsed)) return MIN_BOOKING_HOURS;
        return Math.min(MAX_BOOKING_HOURS, Math.max(MIN_BOOKING_HOURS, parsed));
    }

    function updatePricing() {
        const hours = getValidHours();
        const { guideFee, serviceFee, total } = calculateBookingTotals(selectedGuide.hourlyRate, hours);

        if (guideFeeLabel) {
            guideFeeLabel.textContent = `Guide Fee (${hours} hrs @ ₹${selectedGuide.hourlyRate.toLocaleString("en-IN")}):`;
        }
        if (guideFeeAmount) guideFeeAmount.textContent = formatINR(guideFee);
        if (serviceFeeAmount) serviceFeeAmount.textContent = formatINR(serviceFee);
        if (totalDueAmount) totalDueAmount.textContent = formatINR(total);
        if (paySubmitBtn) paySubmitBtn.textContent = `Confirm & Pay ${formatINR(total)}`;

        return { hours, guideFee, serviceFee, total };
    }

    if (guideSelect) {
        guideSelect.addEventListener("change", () => {
            const next = getGuideById(guideSelect.value);
            if (!next) return;
            selectedGuide = next;
            renderSelectedGuide();
            updatePricing();
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set("service", "guide");
            nextUrl.searchParams.set("guideId", selectedGuide.id);
            window.history.replaceState({}, "", nextUrl);
        });
    }

    if (hoursInput) {
        hoursInput.addEventListener("input", updatePricing);
        hoursInput.addEventListener("change", () => {
            hoursInput.value = String(getValidHours());
            updatePricing();
        });
    }

    // Gentle input formatting for demo card fields
    if (cardNumberInput) {
        cardNumberInput.addEventListener("input", () => {
            const digits = cardNumberInput.value.replace(/\D/g, "").slice(0, 16);
            cardNumberInput.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
        });
    }
    if (expiryInput) {
        expiryInput.addEventListener("input", () => {
            const digits = expiryInput.value.replace(/\D/g, "").slice(0, 4);
            expiryInput.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
        });
    }
    if (cvcInput) {
        cvcInput.addEventListener("input", () => {
            cvcInput.value = cvcInput.value.replace(/\D/g, "").slice(0, 4);
        });
    }

    renderSelectedGuide();
    updatePricing();

    if (paymentForm) {
        paymentForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            showError("");

            const date = dateInput?.value || "";
            const time = timeInput?.value || "";
            const today = getTodayISO();

            if (!date || date < today) {
                showError("Please choose today or a future booking date.");
                dateInput?.focus();
                return;
            }
            if (!time) {
                showError("Please choose a start time.");
                timeInput?.focus();
                return;
            }

            const cardDigits = (cardNumberInput?.value || "").replace(/\D/g, "");
            if (cardDigits.length < 13 || cardDigits.length > 19) {
                showError("Enter a valid card number (13–19 digits; demo mode does not charge).");
                cardNumberInput?.focus();
                return;
            }

            const expiryError = validateExpiry(expiryInput?.value || "");
            if (expiryError) {
                showError(expiryError);
                expiryInput?.focus();
                return;
            }

            const cvcDigits = (cvcInput?.value || "").replace(/\D/g, "");
            if (cvcDigits.length < 3 || cvcDigits.length > 4) {
                showError("Enter a valid 3- or 4-digit CVC.");
                cvcInput?.focus();
                return;
            }

            const { hours, guideFee, serviceFee, total } = updatePricing();
            const reference = generateReference();
            const bookingRecord = {
                reference,
                guideId: selectedGuide.id,
                guideName: selectedGuide.name,
                city: selectedGuide.city,
                hourlyRate: selectedGuide.hourlyRate,
                date,
                time,
                hours,
                notes: (notesInput?.value || "").trim(),
                guideFee,
                serviceFee,
                total,
                cardLast4: cardDigits.slice(-4),
                status: "Confirmed",
                createdAt: new Date().toISOString()
            };

            if (paySubmitBtn) paySubmitBtn.disabled = true;

            let savedLocation = "local";
            if (currentUser) {
                try {
                    const bookingsRef = collection(db, "users", currentUser.uid, "bookings");
                    const docRef = await addDoc(bookingsRef, bookingRecord);
                    await logAuditEvent(
                        "booking_created",
                        `users/${currentUser.uid}/bookings/${docRef.id}`,
                        {
                            reference,
                            guideId: selectedGuide.id,
                            city: selectedGuide.city,
                            hours,
                            total
                        },
                        currentUser
                    );
                    savedLocation = "cloud";
                } catch (err) {
                    console.warn("Firestore booking save failed; falling back to localStorage:", err);
                    addLocalBooking({ id: `local-${Date.now()}`, ...bookingRecord, storage: "local" });
                    savedLocation = "local-fallback";
                }
            } else {
                addLocalBooking({ id: `local-${Date.now()}`, ...bookingRecord, storage: "local" });
            }

            if (paySubmitBtn) paySubmitBtn.disabled = false;

            if (confirmationBox) {
                confirmationBox.classList.remove("hidden");
                confirmationBox.innerHTML = "";

                const title = document.createElement("h4");
                title.textContent = `Booking Confirmed • Ref ${reference}`;

                const details = document.createElement("p");
                details.textContent =
                    `Reserved ${selectedGuide.name} (${selectedGuide.city}) for ${hours} hrs on ${date} at ${time}. ` +
                    `Total: ${formatINR(total)} (card ending •••• ${bookingRecord.cardLast4}).`;

                const storageMsg = document.createElement("p");
                storageMsg.className = "booking-confirm-note";
                if (savedLocation === "cloud") {
                    storageMsg.textContent = "Saved to your account bookings. No real payment was charged (prototype checkout).";
                } else if (savedLocation === "local-fallback") {
                    storageMsg.textContent = "Saved locally in this browser (cloud booking rules unavailable). No real payment was charged.";
                } else {
                    storageMsg.textContent = "Saved locally in this browser (demo mode). Sign in to sync future bookings. No real payment was charged.";
                }

                const linkWrap = document.createElement("div");
                linkWrap.style.marginTop = "10px";
                const viewLink = document.createElement("a");
                viewLink.href = "bookings.html";
                viewLink.className = "btn secondary-btn";
                viewLink.textContent = "View My Bookings";
                linkWrap.appendChild(viewLink);

                confirmationBox.appendChild(title);
                confirmationBox.appendChild(details);
                confirmationBox.appendChild(storageMsg);
                confirmationBox.appendChild(linkWrap);
            }

            paymentForm.reset();
            if (notesInput) notesInput.value = "";
        });
    }
});
