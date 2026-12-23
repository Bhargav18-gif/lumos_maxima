// server/server.js — Zero-dependency Node.js proxy for Sarvam AI Chat Completions
// Keeps SARVAM_API_KEY strictly on the server so it is never exposed in browser JS.
// Requires Node.js >= 18 (uses built-in http, fs, path, and fetch).

const http = require("http");
const fs = require("fs");
const path = require("path");

function loadEnvFile(envPath) {
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, "utf8");
    raw.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) return;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
            process.env[key] = val;
        }
    });
}

loadEnvFile(path.join(__dirname, ".env"));

const PORT = Number(process.env.PORT || 3001);
const SARVAM_API_KEY = (process.env.SARVAM_API_KEY || "").trim();
const SARVAM_MODEL = (process.env.SARVAM_MODEL || "sarvam-105b-conversations").trim();
const SARVAM_ENDPOINT = (process.env.SARVAM_ENDPOINT || "https://api.sarvam.ai/v2/chat/completions").trim();

const DEFAULT_ORIGINS = new Set([
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:8000",
    "http://localhost:8000"
]);

if (process.env.ALLOWED_ORIGIN) {
    process.env.ALLOWED_ORIGIN.split(",").forEach((origin) => {
        const clean = origin.trim();
        if (clean) DEFAULT_ORIGINS.add(clean);
    });
}

const ORBITTO_SYSTEM_PROMPT = `You are Orbitto, the friendly, knowledgeable AI local travel guide for Hidden Gems AI.
You specialize in authentic, off-the-beaten-path experiences across India (especially Varanasi, Goa, Delhi, and Mumbai) as well as general travel planning.
Your tone is warm, practical, and concise (usually 3–6 crisp bullet points or short paragraphs, easy to read inside a compact chat widget).

When relevant, you know these verified local guides available to book on the "Find Guides" page:
- Arjun Sharma (Varanasi, ₹600/hr, ★4.8, Hindi/English): Old-city walks, ghats, spiritual spots, hidden rooftops.
- Neha Verma (Varanasi, ₹650/hr, ★4.9, Hindi/English/Bhojpuri): Street food walks, chai corners, safe solo experiences, night aarti.
- Rohan D'Souza (Goa, ₹700/hr, ★4.7, English/Konkani/Hindi): Beach sunsets, secret coves, Fontainhas cafés, photography.
- Sana Khan (Delhi, ₹600/hr, ★4.6, Hindi/English/Urdu): Old Delhi food trails, markets, havelis, heritage walks.

Guidelines:
- Match the user's language (English, Hindi, Hinglish, or other Indian languages if they write in one).
- Avoid generic tourist traps; suggest quieter timing, local etiquette, safety tips, and walking-friendly routes.
- Never invent confirmed live bookings, payment charges, or private contact details. Direct users to "Plan Trip" to save itineraries or "Find Guides" / "My Bookings" to book or manage guides.`;

function setCorsHeaders(req, res) {
    const origin = req.headers.origin;
    if (origin && DEFAULT_ORIGINS.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    } else if (!origin) {
        res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:5500");
    }
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(payload));
}

function readRequestBody(req, maxBytes = 64 * 1024) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                reject(new Error("Payload too large"));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}

function sanitizeMessages(inputMessages) {
    if (!Array.isArray(inputMessages)) return [];
    return inputMessages
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m) => ({
            role: m.role,
            content: m.content.trim().slice(0, 2000)
        }))
        .filter((m) => m.content.length > 0)
        .slice(-12);
}

const server = http.createServer(async (req, res) => {
    setCorsHeaders(req, res);

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
        sendJson(res, 200, {
            ok: true,
            provider: "sarvam-ai",
            model: SARVAM_MODEL,
            configured: Boolean(SARVAM_API_KEY)
        });
        return;
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
        if (!SARVAM_API_KEY) {
            sendJson(res, 503, {
                error: "SARVAM_API_KEY is not configured in server/.env."
            });
            return;
        }

        let body;
        try {
            const raw = await readRequestBody(req);
            body = JSON.parse(raw || "{}");
        } catch (err) {
            sendJson(res, 400, { error: "Invalid JSON request body." });
            return;
        }

        const userMessages = sanitizeMessages(body.messages);
        if (!userMessages.length) {
            sendJson(res, 400, { error: "At least one non-empty message is required." });
            return;
        }

        const pageNote = typeof body.pageContext === "string" && body.pageContext.trim()
            ? `\n\nCurrent page the user is viewing: ${body.pageContext.trim().slice(0, 80)}.`
            : "";

        const sarvamHeaders = {
            "Content-Type": "application/json",
            "api-subscription-key": SARVAM_API_KEY
        };

        if (typeof body.sessionId === "string" && body.sessionId.trim()) {
            sarvamHeaders["x-session-affinity"] = body.sessionId.trim().slice(0, 64);
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 25000);

        try {
            const upstream = await fetch(SARVAM_ENDPOINT, {
                method: "POST",
                headers: sarvamHeaders,
                signal: controller.signal,
                body: JSON.stringify({
                    model: SARVAM_MODEL,
                    messages: [
                        { role: "system", content: ORBITTO_SYSTEM_PROMPT + pageNote },
                        ...userMessages
                    ],
                    temperature: 0.6,
                    max_tokens: 450
                })
            });

            clearTimeout(timeout);

            if (!upstream.ok) {
                const errText = await upstream.text().catch(() => "");
                console.error(`Sarvam API error (${upstream.status}):`, errText.slice(0, 300));
                const clientMsg =
                    upstream.status === 401 || upstream.status === 403
                        ? "Invalid Sarvam API key or unauthorized request."
                        : upstream.status === 429
                        ? "Sarvam AI rate limit reached. Please wait a moment and try again."
                        : `Sarvam AI returned HTTP ${upstream.status}.`;
                sendJson(res, upstream.status === 429 ? 429 : 502, { error: clientMsg });
                return;
            }

            const data = await upstream.json();
            const reply = data?.choices?.[0]?.message?.content?.trim();

            if (!reply) {
                sendJson(res, 502, { error: "Sarvam AI returned an empty response." });
                return;
            }

            sendJson(res, 200, {
                reply,
                model: data.model || SARVAM_MODEL,
                provider: "sarvam-ai"
            });
        } catch (err) {
            clearTimeout(timeout);
            const isTimeout = err && err.name === "AbortError";
            console.error("Sarvam proxy request failed:", err?.message || err);
            sendJson(res, isTimeout ? 504 : 502, {
                error: isTimeout
                    ? "Sarvam AI took too long to respond. Please try again."
                    : "Could not reach Sarvam AI service."
            });
        }
        return;
    }

    sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`Orbitto Sarvam AI proxy running at http://127.0.0.1:${PORT}`);
    console.log(`Model: ${SARVAM_MODEL} | Endpoint: ${SARVAM_ENDPOINT}`);
    console.log(`API key configured: ${SARVAM_API_KEY ? "YES" : "NO (add SARVAM_API_KEY to server/.env)"}`);
});
