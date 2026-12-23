// app.js — Local discovery cards, mood/event filters, and search for index.html

const EXPERIENCES = [
    {
        id: "exp-1",
        title: "Dawn Boat & Quiet Ghats Walk",
        city: "Varanasi",
        mood: "cultural",
        isLiveEvent: false,
        description: "Slip past the crowds at Assi Ghat for sunrise light, quiet shrines, and kulhad chai along hidden stone steps.",
        tags: ["sunrise", "spiritual", "ghats", "quiet", "temples", "viewpoints"],
        bestTime: "5:30 AM – 8:00 AM"
    },
    {
        id: "exp-2",
        title: "Midnight Kachori & Chaat Trail",
        city: "Varanasi",
        mood: "culinary",
        isLiveEvent: false,
        description: "Family-run lane-side stalls serving crisp kachoris, malaiyyo, and masala chai in the old city alleys.",
        tags: ["street food", "foodie", "midnight", "chai", "lanes", "late-night"],
        bestTime: "8:30 PM – 11:30 PM"
    },
    {
        id: "exp-3",
        title: "Evening Subah-e-Banaras Classical Session",
        city: "Varanasi",
        mood: "cultural",
        isLiveEvent: true,
        description: "Open-air classical raga recital and riverfront aarti gathering hosted by local musicians.",
        tags: ["live", "music", "spiritual", "aarti", "evening", "ghats"],
        bestTime: "Live tonight • 6:00 PM"
    },
    {
        id: "exp-4",
        title: "Hidden Cliff Cove & Sunset Trail",
        city: "Goa",
        mood: "adventure",
        isLiveEvent: false,
        description: "Short coastal ridge walk to a secluded South Goa viewpoint and calm rocky cove well away from beach clubs.",
        tags: ["sunrise", "sunset", "viewpoints", "beach", "coastal", "hike"],
        bestTime: "4:30 PM – 6:45 PM"
    },
    {
        id: "exp-5",
        title: "Old Bakery & Konkani Kitchen Hop",
        city: "Goa",
        mood: "culinary",
        isLiveEvent: false,
        description: "Sample warm poee bread, local spice blends, and courtyard cafés tucked inside Fontainhas backstreets.",
        tags: ["foodie", "cafes", "bakery", "art", "alleys", "walk"],
        bestTime: "8:00 AM – 11:00 AM"
    },
    {
        id: "exp-6",
        title: "Indi-Folk Rooftop Jam Night",
        city: "Goa",
        mood: "cultural",
        isLiveEvent: true,
        description: "Intimate courtyard acoustic session with local indie artists and homemade kokum coolers.",
        tags: ["live", "music", "rooftop", "late-night", "chill"],
        bestTime: "Live tonight • 8:00 PM"
    },
    {
        id: "exp-7",
        title: "Old Delhi Havelis & Art Alleys",
        city: "Delhi",
        mood: "cultural",
        isLiveEvent: false,
        description: "Explore tucked-away courtyards, hand-painted signage, and silent heritage pockets minutes from Chandni Chowk.",
        tags: ["art", "alleys", "history", "heritage", "hidden", "walk"],
        bestTime: "7:00 AM – 10:00 AM"
    },
    {
        id: "exp-8",
        title: "Late-Night Paranthe & Chai Run",
        city: "Delhi",
        mood: "culinary",
        isLiveEvent: false,
        description: "Classic family kitchens, smoky kebabs, and saffron chai corners locals queue up for after dark.",
        tags: ["street food", "foodie", "midnight", "chai", "late-night"],
        bestTime: "9:00 PM – 12:00 AM"
    },
    {
        id: "exp-9",
        title: "Sanjay Gandhi Dawn Ridge Trek",
        city: "Mumbai",
        mood: "adventure",
        isLiveEvent: false,
        description: "Misty forest trail leading to panoramic views and quiet ancient rock-cut caves inside the city.",
        tags: ["adventure", "hike", "nature", "sunrise", "viewpoints"],
        bestTime: "6:00 AM – 9:00 AM"
    },
    {
        id: "exp-10",
        title: "Pop-Up Night Market & Street Art Walk",
        city: "Mumbai",
        mood: "adventure",
        isLiveEvent: true,
        description: "Weekend open-air indie stalls, mural sketching, and late-night snack carts in Bandra's side lanes.",
        tags: ["live", "market", "art", "alleys", "night", "street food"],
        bestTime: "Live this weekend • 7:30 PM"
    }
];

document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("interest-search");
    const searchBtn = document.getElementById("search-btn");
    const moodSelect = document.getElementById("filter-mood");
    const liveToggle = document.getElementById("realtime-events");
    const experienceList = document.getElementById("experience-list");

    if (!experienceList) return;

    function askOrbittoAbout(exp) {
        const chatWindow = document.getElementById("orbitto-chat-window");
        const chatInput = document.getElementById("chat-input");
        if (chatWindow) chatWindow.classList.remove("hidden");
        if (chatInput) {
            chatInput.value = `Tell me more about "${exp.title}" in ${exp.city} and how to fit it into my day.`;
            chatInput.focus();
        }
    }

    function renderExperiences(items) {
        experienceList.innerHTML = "";

        if (!items.length) {
            const emptyCard = document.createElement("div");
            emptyCard.className = "experience-card";
            const heading = document.createElement("h3");
            heading.textContent = "No exact matches yet";
            const msg = document.createElement("p");
            msg.textContent = "Try a broader keyword (like \"Varanasi\", \"chai\", or \"sunset\"), switch the experience type, or turn off \"Show live events\".";
            emptyCard.appendChild(heading);
            emptyCard.appendChild(msg);
            experienceList.appendChild(emptyCard);
            return;
        }

        items.forEach((exp) => {
            const card = document.createElement("div");
            card.className = exp.isLiveEvent ? "experience-card event-card" : "experience-card";

            const title = document.createElement("h3");
            title.textContent = exp.title;

            const meta = document.createElement("p");
            const cityStrong = document.createElement("strong");
            cityStrong.textContent = exp.city;
            meta.appendChild(cityStrong);
            meta.appendChild(document.createTextNode(` • ${exp.bestTime}`));

            const desc = document.createElement("p");
            desc.textContent = exp.description;
            desc.style.marginTop = "6px";

            const tagsRow = document.createElement("div");
            tagsRow.style.display = "flex";
            tagsRow.style.flexWrap = "wrap";
            tagsRow.style.gap = "8px";
            tagsRow.style.alignItems = "center";

            const moodTag = document.createElement("span");
            moodTag.className = "tag";
            moodTag.textContent = exp.mood.charAt(0).toUpperCase() + exp.mood.slice(1);
            tagsRow.appendChild(moodTag);

            if (exp.isLiveEvent) {
                const liveTag = document.createElement("span");
                liveTag.className = "tag secondary-btn";
                liveTag.textContent = "Live Event";
                tagsRow.appendChild(liveTag);
            }

            const actions = document.createElement("div");
            actions.style.marginTop = "14px";
            actions.style.display = "flex";
            actions.style.gap = "8px";
            actions.style.flexWrap = "wrap";

            const askBtn = document.createElement("button");
            askBtn.type = "button";
            askBtn.className = "btn secondary-btn";
            askBtn.textContent = "Ask Orbitto";
            askBtn.addEventListener("click", () => askOrbittoAbout(exp));

            actions.appendChild(askBtn);

            card.appendChild(title);
            card.appendChild(meta);
            card.appendChild(desc);
            card.appendChild(tagsRow);
            card.appendChild(actions);

            experienceList.appendChild(card);
        });
    }

    function filterExperiences() {
        const rawQuery = searchInput ? searchInput.value.trim().toLowerCase() : "";
        const terms = rawQuery ? rawQuery.split(/\s+/).filter(Boolean) : [];
        const mood = moodSelect ? moodSelect.value : "all";
        const liveOnly = liveToggle ? liveToggle.checked : false;

        const filtered = EXPERIENCES.filter((exp) => {
            if (mood !== "all" && exp.mood !== mood) return false;
            if (liveOnly && !exp.isLiveEvent) return false;
            if (!terms.length) return true;

            const haystack = [
                exp.title,
                exp.city,
                exp.mood,
                exp.description,
                ...exp.tags
            ].join(" ").toLowerCase();

            return terms.some((term) => haystack.includes(term));
        });

        renderExperiences(filtered);
    }

    if (searchBtn) {
        searchBtn.addEventListener("click", (e) => {
            e.preventDefault();
            filterExperiences();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                filterExperiences();
            }
        });
        searchInput.addEventListener("input", filterExperiences);
    }

    if (moodSelect) moodSelect.addEventListener("change", filterExperiences);
    if (liveToggle) liveToggle.addEventListener("change", filterExperiences);

    renderExperiences(EXPERIENCES);
});
