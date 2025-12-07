// guides.js

document.addEventListener("DOMContentLoaded", () => {
    const cityInput = document.getElementById("guide-city-filter");
    const filterBtn = document.getElementById("guide-filter-btn");
    const guideCards = document.querySelectorAll(".guide-card");

    function applyGuideFilter() {
        const query = cityInput ? cityInput.value.trim().toLowerCase() : "";
        guideCards.forEach((card) => {
            const city = (card.dataset.city || "").toLowerCase();
            const match = !query || city.includes(query);
            card.style.display = match ? "" : "none";
        });
    }

    if (filterBtn && cityInput) {
        filterBtn.addEventListener("click", (e) => {
            e.preventDefault();
            applyGuideFilter();
        });

        cityInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                applyGuideFilter();
            }
        });
    }

    // “Ask Orbitto if this guide fits me”
    const guideChatButtons = document.querySelectorAll(".guide-chat-btn");
    guideChatButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const guideName = btn.dataset.guideName || "this guide";
            const chatWindow = document.getElementById("orbitto-chat-window");
            const chatInput = document.getElementById("chat-input");
            if (chatWindow) chatWindow.classList.remove("hidden");
            if (chatInput) {
                chatInput.value =
                    `Can you tell me if ${guideName} is a good fit for a solo traveler ` +
                    `who likes hidden spots, safe neighborhoods, and photo-worthy places?`;
                chatInput.focus();
            }
        });
    });
});
