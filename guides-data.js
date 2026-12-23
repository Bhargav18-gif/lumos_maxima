// guides-data.js — Single source of truth for local guides and booking helpers

export const MIN_BOOKING_HOURS = 4;
export const MAX_BOOKING_HOURS = 10;
export const SERVICE_FEE_RATE = 0.1;
export const LOCAL_BOOKINGS_KEY = "orbitto_demo_bookings";

export const GUIDES = [
    {
        id: "g1",
        name: "Arjun Sharma",
        firstName: "Arjun",
        city: "Varanasi",
        specialty: "Old-city walks, ghats & spiritual experiences",
        bio: "Specializes in old-city walks, ghats, and spiritual experiences. Knows hidden rooftops and tea corners.",
        languages: ["Hindi", "English"],
        rating: 4.8,
        reviewCount: 42,
        hourlyRate: 600,
        highlights: [
            "Sunrise boat & quiet ghat routes",
            "Hidden rooftop viewpoints",
            "History of centuries-old akhadas & shrines"
        ],
        reviews: [
            { author: "Meera R.", rating: 5, text: "Took us past every tourist crowd and into a calm sunrise lane with incredible kulhad chai." },
            { author: "Daniel K.", rating: 5, text: "Deep knowledge of old Varanasi without feeling like a scripted lecture." }
        ]
    },
    {
        id: "g2",
        name: "Neha Verma",
        firstName: "Neha",
        city: "Varanasi",
        specialty: "Food walks, chai spots & night aarti",
        bio: "Loves food walks, hidden chai spots, and safe solo traveler experiences. Night aarti expert.",
        languages: ["Hindi", "English", "Bhojpuri"],
        rating: 4.9,
        reviewCount: 68,
        hourlyRate: 650,
        highlights: [
            "Family-run kachori & chaat alleys",
            "Safe solo evening aarti viewpoints",
            "Seasonal Banarasi sweets tasting"
        ],
        reviews: [
            { author: "Priya S.", rating: 5, text: "Felt completely safe exploring solo at night and tasted the best malaiyyo of my trip." },
            { author: "Tom H.", rating: 5, text: "Neha knows every shop owner by name—authentic from start to finish." }
        ]
    },
    {
        id: "g3",
        name: "Rohan D’Souza",
        firstName: "Rohan",
        city: "Goa",
        specialty: "Beach sunsets, secret coves & café hopping",
        bio: "Beach sunsets, secret coves, and café hopping. Great for chill, romantic, or photography-heavy trips.",
        languages: ["English", "Konkani", "Hindi"],
        rating: 4.7,
        reviewCount: 35,
        hourlyRate: 700,
        highlights: [
            "Quiet coastal cliffs away from beach clubs",
            "Fontainhas backstreet café & bakery crawl",
            "Golden-hour photography spots"
        ],
        reviews: [
            { author: "Ananya M.", rating: 5, text: "Discovered three coves we never would have found on maps. Unbelievable sunset views!" },
            { author: "Liam W.", rating: 4, text: "Relaxed pace and awesome café picks in Panjim." }
        ]
    },
    {
        id: "g4",
        name: "Sana Khan",
        firstName: "Sana",
        city: "Delhi",
        specialty: "Old Delhi food trails, markets & history walks",
        bio: "Old Delhi food trails, markets, and history walks. Knows silent pockets in a loud city.",
        languages: ["Hindi", "English", "Urdu"],
        rating: 4.6,
        reviewCount: 51,
        hourlyRate: 600,
        highlights: [
            "Hidden havelis & quiet courtyards",
            "Spice market & heritage storytelling",
            "Evening Old Delhi kebab & chai route"
        ],
        reviews: [
            { author: "Ritesh G.", rating: 5, text: "Showed us serene courtyards five minutes from the busiest lanes of Chandni Chowk." },
            { author: "Chloe B.", rating: 4, text: "Great mix of architecture, market navigation, and delicious street snacks." }
        ]
    }
];

export function getGuideById(guideId) {
    if (!guideId) return null;
    return GUIDES.find((g) => g.id === guideId) || null;
}

export function getAllLanguages() {
    const langs = new Set();
    GUIDES.forEach((g) => g.languages.forEach((l) => langs.add(l)));
    return Array.from(langs).sort();
}

export function formatINR(amount) {
    return `₹${Number(amount).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

export function calculateBookingTotals(hourlyRate, hours) {
    const guideFee = hourlyRate * hours;
    const serviceFee = guideFee * SERVICE_FEE_RATE;
    const total = guideFee + serviceFee;
    return { guideFee, serviceFee, total };
}

export function loadLocalBookings() {
    try {
        const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function saveLocalBookings(bookings) {
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
}

export function addLocalBooking(booking) {
    const bookings = loadLocalBookings();
    bookings.unshift(booking);
    saveLocalBookings(bookings);
}

export function cancelLocalBooking(bookingId) {
    const bookings = loadLocalBookings();
    const updated = bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "Cancelled", cancelledAt: new Date().toISOString() } : b
    );
    saveLocalBookings(updated);
}
