// guides.js — Dynamic rendering, multi-facet filtering, sorting, reviews modal & Orbitto handoff

import { GUIDES, getAllLanguages, formatINR } from "./guides-data.js";

document.addEventListener("DOMContentLoaded", () => {
    const guidesList = document.getElementById("guides-list");
    const countLabel = document.getElementById("guides-count");
    const cityInput = document.getElementById("guide-city-filter");
    const filterBtn = document.getElementById("guide-filter-btn");
    const languageSelect = document.getElementById("guide-language-filter");
    const rateSelect = document.getElementById("guide-rate-filter");
    const ratingSelect = document.getElementById("guide-rating-filter");
    const sortSelect = document.getElementById("guide-sort");
    const resetBtn = document.getElementById("guide-reset-btn");

    // Modal elements
    const modal = document.getElementById("guide-details-modal");
    const modalBody = document.getElementById("guide-modal-body");
    const modalCloseBtn = document.getElementById("guide-modal-close");

    if (!guidesList) return;

    // Populate language filter dropdown dynamically from guide data
    if (languageSelect) {
        getAllLanguages().forEach((lang) => {
            const option = document.createElement("option");
            option.value = lang.toLowerCase();
            option.textContent = lang;
            languageSelect.appendChild(option);
        });
    }

    function openGuideChat(guide) {
        const chatWindow = document.getElementById("orbitto-chat-window");
        const chatInput = document.getElementById("chat-input");
        if (chatWindow) chatWindow.classList.remove("hidden");
        if (chatInput) {
            chatInput.value =
                `Can you tell me if ${guide.name} is a good fit for a solo traveler ` +
                `who likes hidden spots, safe neighborhoods, and photo-worthy places?`;
            chatInput.focus();
        }
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.add("hidden");
        modal.setAttribute("aria-hidden", "true");
    }

    function openGuideModal(guide) {
        if (!modal || !modalBody) return;
        modalBody.innerHTML = "";

        const heading = document.createElement("h2");
        heading.id = "guide-modal-title";
        heading.textContent = guide.name;

        const sub = document.createElement("p");
        sub.className = "guide-modal-sub";
        sub.textContent = `${guide.city} • ★ ${guide.rating.toFixed(1)} (${guide.reviewCount} reviews) • ${formatINR(guide.hourlyRate)}/hr`;

        const bio = document.createElement("p");
        bio.className = "guide-modal-bio";
        bio.textContent = guide.bio;

        const langs = document.createElement("p");
        const langsLabel = document.createElement("strong");
        langsLabel.textContent = "Languages: ";
        langs.appendChild(langsLabel);
        langs.appendChild(document.createTextNode(guide.languages.join(", ")));

        const highlightsTitle = document.createElement("h3");
        highlightsTitle.textContent = "Experience Highlights";
        const highlightsList = document.createElement("ul");
        highlightsList.className = "guide-highlights-list";
        guide.highlights.forEach((h) => {
            const li = document.createElement("li");
            li.textContent = h;
            highlightsList.appendChild(li);
        });

        const reviewsTitle = document.createElement("h3");
        reviewsTitle.textContent = "Recent Traveler Reviews";
        const reviewsWrap = document.createElement("div");
        reviewsWrap.className = "guide-reviews-list";
        guide.reviews.forEach((rev) => {
            const item = document.createElement("div");
            item.className = "guide-review-item";
            const meta = document.createElement("div");
            meta.className = "guide-review-meta";
            const author = document.createElement("strong");
            author.textContent = rev.author;
            const stars = document.createElement("span");
            stars.textContent = `★ ${rev.rating}.0`;
            meta.appendChild(author);
            meta.appendChild(stars);

            const text = document.createElement("p");
            text.textContent = rev.text;
            item.appendChild(meta);
            item.appendChild(text);
            reviewsWrap.appendChild(item);
        });

        const actions = document.createElement("div");
        actions.className = "guide-modal-actions";

        const bookLink = document.createElement("a");
        bookLink.href = `payment.html?service=guide&guideId=${encodeURIComponent(guide.id)}`;
        bookLink.className = "btn primary-btn";
        bookLink.textContent = `Book ${guide.firstName}`;

        const askBtn = document.createElement("button");
        askBtn.type = "button";
        askBtn.className = "btn secondary-btn";
        askBtn.textContent = `Ask Orbitto about ${guide.firstName}`;
        askBtn.addEventListener("click", () => {
            closeModal();
            openGuideChat(guide);
        });

        actions.appendChild(bookLink);
        actions.appendChild(askBtn);

        modalBody.appendChild(heading);
        modalBody.appendChild(sub);
        modalBody.appendChild(bio);
        modalBody.appendChild(langs);
        modalBody.appendChild(highlightsTitle);
        modalBody.appendChild(highlightsList);
        modalBody.appendChild(reviewsTitle);
        modalBody.appendChild(reviewsWrap);
        modalBody.appendChild(actions);

        modal.classList.remove("hidden");
        modal.setAttribute("aria-hidden", "false");
        modalCloseBtn?.focus();
    }

    function createGuideCard(guide) {
        const card = document.createElement("div");
        card.className = "experience-card guide-card";
        card.dataset.city = guide.city;
        card.dataset.guideId = guide.id;

        const name = document.createElement("h3");
        name.textContent = guide.name;

        const bio = document.createElement("p");
        bio.textContent = guide.bio;

        const cityP = document.createElement("p");
        const cityStrong = document.createElement("strong");
        cityStrong.textContent = "City: ";
        cityP.appendChild(cityStrong);
        cityP.appendChild(document.createTextNode(guide.city));

        const langP = document.createElement("p");
        const langStrong = document.createElement("strong");
        langStrong.textContent = "Languages: ";
        langP.appendChild(langStrong);
        langP.appendChild(document.createTextNode(guide.languages.join(", ")));

        const ratingP = document.createElement("p");
        const ratingStrong = document.createElement("strong");
        ratingStrong.textContent = "Rating: ";
        ratingP.appendChild(ratingStrong);
        ratingP.appendChild(document.createTextNode(`★ ${guide.rating.toFixed(1)} (${guide.reviewCount} reviews)`));

        const rateP = document.createElement("p");
        const rateStrong = document.createElement("strong");
        rateStrong.textContent = "Rate: ";
        rateP.appendChild(rateStrong);
        rateP.appendChild(document.createTextNode(`₹${guide.hourlyRate.toLocaleString("en-IN")} / hour`));

        const actions = document.createElement("div");
        actions.className = "guide-card-actions";

        const bookLink = document.createElement("a");
        bookLink.href = `payment.html?service=guide&guideId=${encodeURIComponent(guide.id)}`;
        bookLink.className = "btn primary-btn";
        bookLink.textContent = "Book this guide";

        const detailsBtn = document.createElement("button");
        detailsBtn.type = "button";
        detailsBtn.className = "btn secondary-btn guide-details-btn";
        detailsBtn.textContent = "Details & Reviews";
        detailsBtn.addEventListener("click", () => openGuideModal(guide));

        const chatBtn = document.createElement("button");
        chatBtn.type = "button";
        chatBtn.className = "btn secondary-btn guide-chat-btn";
        chatBtn.dataset.guideName = guide.name;
        chatBtn.textContent = `Ask Orbitto if ${guide.firstName} fits me`;
        chatBtn.addEventListener("click", () => openGuideChat(guide));

        actions.appendChild(bookLink);
        actions.appendChild(detailsBtn);
        actions.appendChild(chatBtn);

        card.appendChild(name);
        card.appendChild(bio);
        card.appendChild(cityP);
        card.appendChild(langP);
        card.appendChild(ratingP);
        card.appendChild(rateP);
        card.appendChild(actions);

        return card;
    }

    function applyFiltersAndRender() {
        const query = cityInput ? cityInput.value.trim().toLowerCase() : "";
        const selectedLang = languageSelect ? languageSelect.value : "all";
        const maxRate = rateSelect && rateSelect.value !== "all" ? Number(rateSelect.value) : null;
        const minRating = ratingSelect && ratingSelect.value !== "all" ? Number(ratingSelect.value) : null;
        const sortBy = sortSelect ? sortSelect.value : "recommended";

        let results = GUIDES.filter((guide) => {
            if (query) {
                const haystack = `${guide.city} ${guide.name} ${guide.specialty} ${guide.bio}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            if (selectedLang !== "all") {
                const hasLang = guide.languages.some((l) => l.toLowerCase() === selectedLang);
                if (!hasLang) return false;
            }
            if (maxRate !== null && guide.hourlyRate > maxRate) return false;
            if (minRating !== null && guide.rating < minRating) return false;
            return true;
        });

        if (sortBy === "rating-desc") {
            results = [...results].sort((a, b) => b.rating - a.rating);
        } else if (sortBy === "rate-asc") {
            results = [...results].sort((a, b) => a.hourlyRate - b.hourlyRate);
        } else if (sortBy === "rate-desc") {
            results = [...results].sort((a, b) => b.hourlyRate - a.hourlyRate);
        }

        guidesList.innerHTML = "";

        if (countLabel) {
            countLabel.textContent = `Showing ${results.length} of ${GUIDES.length} local guides`;
        }

        if (!results.length) {
            const emptyCard = document.createElement("div");
            emptyCard.className = "experience-card";
            const h3 = document.createElement("h3");
            h3.textContent = "No guides match your filters";
            const p = document.createElement("p");
            p.textContent = "Try clearing the search query or relaxing language, rating, or budget filters.";
            emptyCard.appendChild(h3);
            emptyCard.appendChild(p);
            guidesList.appendChild(emptyCard);
            return;
        }

        results.forEach((guide) => guidesList.appendChild(createGuideCard(guide)));
    }

    function resetFilters() {
        if (cityInput) cityInput.value = "";
        if (languageSelect) languageSelect.value = "all";
        if (rateSelect) rateSelect.value = "all";
        if (ratingSelect) ratingSelect.value = "all";
        if (sortSelect) sortSelect.value = "recommended";
        applyFiltersAndRender();
    }

    if (filterBtn) {
        filterBtn.addEventListener("click", (e) => {
            e.preventDefault();
            applyFiltersAndRender();
        });
    }
    if (cityInput) {
        cityInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                applyFiltersAndRender();
            }
        });
        cityInput.addEventListener("input", applyFiltersAndRender);
    }
    if (languageSelect) languageSelect.addEventListener("change", applyFiltersAndRender);
    if (rateSelect) rateSelect.addEventListener("change", applyFiltersAndRender);
    if (ratingSelect) ratingSelect.addEventListener("change", applyFiltersAndRender);
    if (sortSelect) sortSelect.addEventListener("change", applyFiltersAndRender);
    if (resetBtn) resetBtn.addEventListener("click", resetFilters);

    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeModal();
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) {
            closeModal();
        }
    });

    applyFiltersAndRender();
});
