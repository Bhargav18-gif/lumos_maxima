// script.js

document.addEventListener("DOMContentLoaded", () => {
    // ============================
    // MOBILE NAV TOGGLE
    // ============================
    const toggleMenuBtn = document.getElementById("toggle-menu");
    const nav = document.querySelector("header nav");

    if (toggleMenuBtn && nav) {
        toggleMenuBtn.addEventListener("click", () => {
            nav.classList.toggle("active");
        });
    }

    // ============================
    // ORBITTO CHAT WIDGET
    // ============================

    const chatToggleBtn = document.getElementById("orbitto-toggle-btn");
    const chatWindow = document.getElementById("orbitto-chat-window");
    const closeChatBtn = document.getElementById("close-chat-btn");
    const chatInput = document.getElementById("chat-input");
    const chatSendBtn = document.getElementById("chat-send-btn");
    const chatBody = document.getElementById("chat-body");

    function openChat() {
        if (!chatWindow) return;
        chatWindow.classList.remove("hidden");
        if (chatInput) chatInput.focus();
    }

    function closeChat() {
        if (!chatWindow) return;
        chatWindow.classList.add("hidden");
    }

    if (chatToggleBtn) {
        chatToggleBtn.addEventListener("click", openChat);
    }
    if (closeChatBtn) {
        closeChatBtn.addEventListener("click", closeChat);
    }

    // Helper: append message bubble
    function appendMessage(text, sender = "bot") {
        if (!chatBody) return;

        const msg = document.createElement("p");
        msg.classList.add("chat-message");
        if (sender === "user") {
            msg.classList.add("user-message");
        } else {
            msg.classList.add("bot-message");
        }
        msg.textContent = text;

        chatBody.appendChild(msg);
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    // ============================
    // ORBITTO MOCK INTELLIGENCE
    // ============================

    function generateMockOrbittoReply(userText) {
        const text = userText.toLowerCase();

        if (text.includes("varanasi")) {
            return (
                "Varanasi is an intense but beautiful choice 🌅\n" +
                "Think sunrise boat rides, ghats, narrow lanes, and strong chai.\n" +
                "I’ve suggested a guide below if possible, or you can tell me:\n" +
                "• Spiritual / foodie / photo-heavy?\n" +
                "• Daytime or evening focus?"
            );
        }

        if (text.includes("street food") || text.includes("foodie")) {
            return (
                "Foodie mode activated 😋\n" +
                "My general advice:\n" +
                "• Stick to places where locals are lining up\n" +
                "• Try many small bites instead of one big meal\n" +
                "• I’ve highlighted a guide below who’s good with food walks if I can detect your city."
            );
        }

        if (text.includes("plan trip") || text.includes("itinerary")) {
            return (
                "I can help you plan a full itinerary.\n" +
                "Tell me:\n" +
                "1) Destination\n" +
                "2) Dates\n" +
                "3) Mood (chill / adventure / spiritual / romantic)\n" +
                "4) Approx budget\n\n" +
                "Or use the Plan Trip page and I’ll treat that as your base."
            );
        }

        if (text.includes("hidden") || text.includes("secret")) {
            return (
                "Hidden gems? My favourite topic 😉\n" +
                "Move 1–2 streets away from the main tourist road and look for:\n" +
                "• Tiny cafés\n" +
                "• Rooftops\n" +
                "• Local temples or small shrines\n" +
                "I’ll also recommend a guide below if I can match your city."
            );
        }

        // Default generic answer
        return (
            "Got it! I’m thinking about options for you.\n" +
            "If you share your destination + dates + mood, I can suggest:\n" +
            "• 3–5 must-visit spots\n" +
            "• 1 hidden gem\n" +
            "• A simple walking route you can follow."
        );
    }

    // ============================
    // GUIDE RECOMMENDATION LOGIC
    // ============================

    function recommendGuideFromText(userText) {
        // Only do this on the guides page
        const guidesList = document.getElementById("guides-list");
        if (!guidesList) return;

        const guideCards = guidesList.querySelectorAll(".guide-card");
        if (!guideCards.length) return;

        const text = userText.toLowerCase();

        // Detect city
        let city = null;
        if (text.includes("varanasi")) city = "varanasi";
        else if (text.includes("goa")) city = "goa";
        else if (text.includes("delhi")) city = "delhi";

        // Detect mood / vibe
        let mood = null;
        if (text.includes("spiritual") || text.includes("temple") || text.includes("ghat")) {
            mood = "spiritual";
        } else if (text.includes("food") || text.includes("street food") || text.includes("foodie") || text.includes("chai")) {
            mood = "foodie";
        } else if (text.includes("chill") || text.includes("romantic") || text.includes("sunset") || text.includes("beach")) {
            mood = "chill";
        } else if (text.includes("history") || text.includes("market") || text.includes("old")) {
            mood = "history";
        }

        function findCardById(id) {
            return Array.from(guideCards).find(
                (card) => card.dataset.guideId === id
            );
        }

        // Choose guide based on city + mood
        let chosenCard = null;

        if (city === "varanasi" && mood === "spiritual") {
            chosenCard = findCardById("g1"); // Arjun
        } else if (city === "varanasi" && mood === "foodie") {
            chosenCard = findCardById("g2"); // Neha
        } else if (city === "varanasi") {
            // Default Varanasi
            chosenCard = findCardById("g1") || findCardById("g2");
        } else if (city === "goa") {
            chosenCard = findCardById("g3"); // Rohan
        } else if (city === "delhi") {
            chosenCard = findCardById("g4"); // Sana
        }

        // If no city recognized, try mood-only
        if (!chosenCard && mood === "foodie") {
            chosenCard =
                findCardById("g2") || findCardById("g4") || guideCards[0];
        } else if (!chosenCard && mood === "spiritual") {
            chosenCard = findCardById("g1") || guideCards[0];
        } else if (!chosenCard && mood === "chill") {
            chosenCard = findCardById("g3") || guideCards[0];
        }

        // Final fallback: first visible card
        if (!chosenCard) {
            chosenCard = guideCards[0];
        }

        // Clear previous recommendation
        guideCards.forEach((card) =>
            card.classList.remove("guide-recommended")
        );

        if (!chosenCard) return;

        chosenCard.classList.add("guide-recommended");
        chosenCard.scrollIntoView({ behavior: "smooth", block: "center" });

        const nameEl = chosenCard.querySelector("h3");
        const name = nameEl ? nameEl.textContent.trim() : "this guide";

        // Let the user know in chat
        appendMessage(
            `Based on what you said, I’d recommend ${name} for you. I've highlighted their card below – you can tap "Book this guide" to continue.`,
            "bot"
        );
    }

    // ============================
    // HANDLE USER MESSAGE
    // ============================

    async function handleUserMessage() {
        if (!chatInput || !chatInput.value.trim()) return;

        const userText = chatInput.value.trim();
        chatInput.value = "";

        appendMessage(userText, "user");

        // Tiny delay to feel like "thinking"
        setTimeout(() => {
            // Let Orbitto recommend a guide if we're on guides page
            recommendGuideFromText(userText);

            // Then send the general travel advice reply
            const reply = generateMockOrbittoReply(userText);
            appendMessage(reply, "bot");
        }, 400);
    }

    if (chatSendBtn) {
        chatSendBtn.addEventListener("click", (e) => {
            e.preventDefault();
            handleUserMessage();
        });
    }

    if (chatInput) {
        chatInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                handleUserMessage();
            }
        });
    }

    // Optional: auto-open chat if URL has ?chat=1
    if (window.location.search.includes("chat=1")) {
        openChat();
    }
});
