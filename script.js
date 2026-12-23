// script.js — Global UI, mobile nav & Orbitto real-time chat (Sarvam AI proxy with local demo fallback)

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

    const API_BASE = (window.ORBITTO_API_URL || "http://127.0.0.1:3001").replace(/\/+$/, "");
    const HISTORY_KEY = "orbitto_chat_history";
    const SESSION_KEY = "orbitto_session_id";
    const MAX_HISTORY = 12;

    const chatToggleBtn = document.getElementById("orbitto-toggle-btn");
    const chatWindow = document.getElementById("orbitto-chat-window");
    const closeChatBtn = document.getElementById("close-chat-btn");
    const chatInput = document.getElementById("chat-input");
    const chatSendBtn = document.getElementById("chat-send-btn");
    const chatBody = document.getElementById("chat-body");
    const chatHeader = chatWindow ? chatWindow.querySelector(".chat-header") : null;

    let isSending = false;
    let statusBadge = null;

    function getSessionId() {
        try {
            let sid = sessionStorage.getItem(SESSION_KEY);
            if (!sid) {
                sid = typeof crypto !== "undefined" && crypto.randomUUID
                    ? crypto.randomUUID()
                    : `orb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                sessionStorage.setItem(SESSION_KEY, sid);
            }
            return sid;
        } catch {
            return `orb-${Date.now()}`;
        }
    }

    function loadHistory() {
        try {
            const raw = sessionStorage.getItem(HISTORY_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.slice(-MAX_HISTORY) : [];
        } catch {
            return [];
        }
    }

    function saveHistory(messages) {
        try {
            sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-MAX_HISTORY)));
        } catch {
            // ignore storage quota errors
        }
    }

    let chatHistory = loadHistory();

    // Add live connection status pill to chat header
    if (chatHeader && closeChatBtn) {
        const titleEl = chatHeader.querySelector("h3");
        if (titleEl) {
            const titleWrap = document.createElement("div");
            titleWrap.className = "chat-header-title";
            chatHeader.insertBefore(titleWrap, titleEl);
            titleWrap.appendChild(titleEl);

            statusBadge = document.createElement("span");
            statusBadge.id = "orbitto-status-badge";
            statusBadge.className = "orbitto-status-badge status-demo";
            statusBadge.textContent = "Checking AI…";
            titleWrap.appendChild(statusBadge);
        }
    }

    function setStatusBadge(mode, text) {
        if (!statusBadge) return;
        statusBadge.classList.remove("status-online", "status-demo", "status-warn");
        statusBadge.classList.add(`status-${mode}`);
        statusBadge.textContent = text;
    }

    async function checkBackendHealth() {
        if (!chatWindow || !statusBadge) return;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2000);
        try {
            const res = await fetch(`${API_BASE}/api/health`, { signal: controller.signal });
            clearTimeout(timer);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data.configured) {
                setStatusBadge("online", "● Sarvam AI Live");
            } else {
                setStatusBadge("warn", "● Add API key (Demo)");
            }
        } catch {
            clearTimeout(timer);
            setStatusBadge("demo", "● Demo mode");
        }
    }

    function openChat() {
        if (!chatWindow) return;
        chatWindow.classList.remove("hidden");
        if (chatInput) chatInput.focus();
        checkBackendHealth();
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

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && chatWindow && !chatWindow.classList.contains("hidden")) {
            closeChat();
        }
    });

    // Safe inline formatter: converts **bold** and *italic* into DOM nodes without innerHTML
    function appendFormattedText(container, text) {
        const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
        let lastIndex = 0;
        let match;
        while ((match = pattern.exec(text)) !== null) {
            if (match.index > lastIndex) {
                container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
            }
            const token = match[0];
            if (token.startsWith("**") && token.endsWith("**")) {
                const strong = document.createElement("strong");
                strong.textContent = token.slice(2, -2);
                container.appendChild(strong);
            } else {
                const em = document.createElement("em");
                em.textContent = token.slice(1, -1);
                container.appendChild(em);
            }
            lastIndex = pattern.lastIndex;
        }
        if (lastIndex < text.length) {
            container.appendChild(document.createTextNode(text.slice(lastIndex)));
        }
    }

    // Helper: append message bubble (XSS-safe DOM rendering)
    function appendMessage(text, sender = "bot") {
        if (!chatBody) return null;

        const msg = document.createElement("p");
        msg.classList.add("chat-message");
        msg.classList.add(sender === "user" ? "user-message" : "bot-message");
        if (sender === "bot") {
            appendFormattedText(msg, text);
        } else {
            msg.textContent = text;
        }

        chatBody.appendChild(msg);
        chatBody.scrollTop = chatBody.scrollHeight;
        return msg;
    }

    function appendTypingIndicator() {
        if (!chatBody) return null;
        const el = document.createElement("div");
        el.className = "chat-message bot-message typing-indicator";
        el.setAttribute("aria-label", "Orbitto is thinking");
        el.innerHTML = "<span></span><span></span><span></span>";
        chatBody.appendChild(el);
        chatBody.scrollTop = chatBody.scrollHeight;
        return el;
    }

    // Restore prior multi-turn messages for the current browser session
    if (chatBody && chatHistory.length) {
        chatHistory.forEach((m) => {
            appendMessage(m.content, m.role === "user" ? "user" : "bot");
        });
    }

    // ============================
    // ORBITTO LOCAL FALLBACK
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

    function highlightGuideCard(card) {
        const guidesList = document.getElementById("guides-list");
        if (!guidesList || !card) return;
        guidesList.querySelectorAll(".guide-card").forEach((c) => c.classList.remove("guide-recommended"));
        card.classList.add("guide-recommended");
        card.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function highlightGuideFromAiReply(replyText) {
        const guidesList = document.getElementById("guides-list");
        if (!guidesList || !replyText) return false;
        const cards = Array.from(guidesList.querySelectorAll(".guide-card"));
        if (!cards.length) return false;

        // Normalize curly vs straight apostrophes so "Rohan D'Souza" matches "Rohan D’Souza"
        const normalizedReply = replyText.toLowerCase().replace(/[’‘]/g, "'");
        let bestCard = null;
        let bestIndex = Infinity;

        cards.forEach((card) => {
            const name = (card.querySelector("h3")?.textContent || "").trim().toLowerCase().replace(/[’‘]/g, "'");
            if (!name) return;
            const idx = normalizedReply.indexOf(name);
            if (idx !== -1 && idx < bestIndex) {
                bestIndex = idx;
                bestCard = card;
            }
        });

        if (bestCard) {
            highlightGuideCard(bestCard);
            return true;
        }
        return false;
    }

    function recommendGuideFromText(userText) {
        const guidesList = document.getElementById("guides-list");
        if (!guidesList) return;

        const guideCards = guidesList.querySelectorAll(".guide-card");
        if (!guideCards.length) return;

        const text = userText.toLowerCase();

        let city = null;
        if (text.includes("varanasi")) city = "varanasi";
        else if (text.includes("goa")) city = "goa";
        else if (text.includes("delhi")) city = "delhi";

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
            return Array.from(guideCards).find((card) => card.dataset.guideId === id);
        }

        let chosenCard = null;
        if (city === "varanasi" && mood === "spiritual") {
            chosenCard = findCardById("g1");
        } else if (city === "varanasi" && mood === "foodie") {
            chosenCard = findCardById("g2");
        } else if (city === "varanasi") {
            chosenCard = findCardById("g1") || findCardById("g2");
        } else if (city === "goa") {
            chosenCard = findCardById("g3");
        } else if (city === "delhi") {
            chosenCard = findCardById("g4");
        }

        if (!chosenCard && mood === "foodie") {
            chosenCard = findCardById("g2") || findCardById("g4") || guideCards[0];
        } else if (!chosenCard && mood === "spiritual") {
            chosenCard = findCardById("g1") || guideCards[0];
        } else if (!chosenCard && mood === "chill") {
            chosenCard = findCardById("g3") || guideCards[0];
        }

        if (!chosenCard) {
            chosenCard = guideCards[0];
        }

        highlightGuideCard(chosenCard);

        const nameEl = chosenCard.querySelector("h3");
        const name = nameEl ? nameEl.textContent.trim() : "this guide";

        appendMessage(
            `Based on what you said, I’d recommend ${name} for you. I've highlighted their card below – you can tap "Book this guide" to continue.`,
            "bot"
        );
    }

    // ============================
    // HANDLE USER MESSAGE (SARVAM AI + FALLBACK)
    // ============================

    async function callSarvamProxy(history) {
        const pageContext = document.title || window.location.pathname;
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                messages: history,
                sessionId: getSessionId(),
                pageContext
            })
        });

        let data = {};
        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (!response.ok) {
            const err = new Error(data.error || `HTTP ${response.status}`);
            err.status = response.status;
            throw err;
        }

        if (!data.reply) {
            throw new Error("Empty reply from Sarvam AI.");
        }

        return data;
    }

    async function handleUserMessage() {
        if (isSending || !chatInput || !chatInput.value.trim()) return;

        const userText = chatInput.value.trim();
        chatInput.value = "";
        isSending = true;
        if (chatSendBtn) chatSendBtn.disabled = true;

        appendMessage(userText, "user");
        chatHistory.push({ role: "user", content: userText });
        saveHistory(chatHistory);

        const typingEl = appendTypingIndicator();

        try {
            const data = await callSarvamProxy(chatHistory);
            if (typingEl) typingEl.remove();
            appendMessage(data.reply, "bot");
            chatHistory.push({ role: "assistant", content: data.reply });
            saveHistory(chatHistory);
            setStatusBadge("online", "● Sarvam AI Live");
            // Highlight whichever guide Sarvam AI actually recommended (no conflicting canned message)
            highlightGuideFromAiReply(data.reply);
        } catch (err) {
            if (typingEl) typingEl.remove();
            if (err && err.status === 503) {
                setStatusBadge("warn", "● Add API key (Demo)");
            } else {
                setStatusBadge("demo", "● Demo mode");
            }
            recommendGuideFromText(userText);
            const fallbackReply = generateMockOrbittoReply(userText);
            appendMessage(fallbackReply, "bot");
            chatHistory.push({ role: "assistant", content: fallbackReply });
            saveHistory(chatHistory);
        } finally {
            isSending = false;
            if (chatSendBtn) chatSendBtn.disabled = false;
            if (chatInput) chatInput.focus();
        }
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
    } else if (chatWindow) {
        checkBackendHealth();
    }
});
