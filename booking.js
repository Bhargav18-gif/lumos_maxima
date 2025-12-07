// booking.js

// Hard-coded same guide data used in guides.html.
// Later you can move this to Firestore.
const GUIDE_DATA = {
    g1: {
        name: "Arjun Sharma",
        city: "Varanasi",
        langs: "Hindi, English",
        rating: "★ 4.8",
        baseFee: 1500,
        photo: "https://via.placeholder.com/80?text=A"
    },
    g2: {
        name: "Neha Verma",
        city: "Varanasi",
        langs: "Hindi, English, Bhojpuri",
        rating: "★ 4.9",
        baseFee: 1700,
        photo: "https://via.placeholder.com/80?text=N"
    },
    g3: {
        name: "Rohan D’Souza",
        city: "Goa",
        langs: "English, Konkani, Hindi",
        rating: "★ 4.7",
        baseFee: 2000,
        photo: "https://via.placeholder.com/80?text=R"
    },
    g4: {
        name: "Sana Khan",
        city: "Delhi",
        langs: "Hindi, English, Urdu",
        rating: "★ 4.6",
        baseFee: 1600,
        photo: "https://via.placeholder.com/80?text=S"
    }
};

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const guideId = params.get("guideId");
    const service = params.get("service") || "guide";

    const guide = guideId && GUIDE_DATA[guideId] ? GUIDE_DATA[guideId] : null;

    // Elements
    const guideNameEl = document.getElementById("guide-name");
    const guideCityEl = document.getElementById("guide-city");
    const guideLangsEl = document.getElementById("guide-langs");
    const guideRatingEl = document.getElementById("guide-rating");
    const guidePhotoEl = document.getElementById("guide-photo");

    const baseFeeEl = document.getElementById("base-fee");
    const serviceFeeEl = document.getElementById("service-fee");
    const taxFeeEl = document.getElementById("tax-fee");
    const totalFeeEl = document.getElementById("total-fee");

    const paymentForm = document.getElementById("payment-form");
    const bookingStatus = document.getElementById("booking-status");

    // Default fees
    let baseFee = guide ? guide.baseFee : 1500;
    let serviceFee = 200;
    let taxFee = 150;

    function updatePriceUI() {
        baseFeeEl.textContent = `₹${baseFee}`;
        serviceFeeEl.textContent = `₹${serviceFee}`;
        taxFeeEl.textContent = `₹${taxFee}`;
        totalFeeEl.textContent = `₹${baseFee + serviceFee + taxFee}`;
    }

    // Fill guide info
    if (guide) {
        if (guideNameEl) guideNameEl.textContent = guide.name;
        if (guideCityEl) guideCityEl.textContent = `City: ${guide.city}`;
        if (guideLangsEl) guideLangsEl.textContent = `Languages: ${guide.langs}`;
        if (guideRatingEl) guideRatingEl.textContent = `Rating: ${guide.rating}`;
        if (guidePhotoEl) guidePhotoEl.src = guide.photo;
    } else {
        if (guideNameEl) guideNameEl.textContent = "Selected Guide";
        if (guideCityEl) guideCityEl.textContent = "City: (not specified)";
    }

    updatePriceUI();

    // Handle mock payment
    if (paymentForm) {
        paymentForm.addEventListener("submit", (e) => {
            e.preventDefault();

            if (!bookingStatus) return;

            bookingStatus.style.color = "#fbbf24";
            bookingStatus.textContent = "Processing your booking (mock)...";

            setTimeout(() => {
                bookingStatus.style.color = "#4ade80";
                bookingStatus.textContent =
                    `✅ Booking confirmed for ${guide ? guide.name : "your guide"} ` +
                    `under service: ${service}. A confirmation email would be sent in a real app.`;
            }, 800);
        });
    }
});
