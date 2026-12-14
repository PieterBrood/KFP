"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");

const port = Number(process.env.PORT || 3000);
const upstream = "http://127.0.0.1:11434/v1/chat/completions";
const upstreamKey = "ollama";
const model = "qwen3:0.6b";
const requests = new Map();
const windowMs = 10 * 60 * 1000;
const limit = 20;
const staticRoot = path.resolve(__dirname, "..");
const system = "You are KFP's helpful website assistant. Always answer in Dutch. Answer only questions about KFP's website services and products. Do not invent prices, policies, capabilities, or orders. Be concise and friendly.";
const mimeTypes = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };

function json(response, status, body) {
    response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    response.end(JSON.stringify(body));
}

function serveStatic(request, response) {
    if (request.method !== "GET" && request.method !== "HEAD") return false;
    const requestPath = new URL(request.url, "http://localhost").pathname;
    const relativePath = requestPath === "/" ? "homepage.html" : decodeURIComponent(requestPath).replace(/^[/\\]+/, "");
    const filePath = path.resolve(staticRoot, relativePath);
    const extension = path.extname(filePath).toLowerCase();
    if (!filePath.startsWith(staticRoot + path.sep) || !mimeTypes[extension] || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;
    response.writeHead(200, { "Content-Type": mimeTypes[extension], "X-Content-Type-Options": "nosniff" });
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(filePath).pipe(response);
    return true;
}

function isAllowed(request) {
    const ip = request.socket.remoteAddress || "unknown";
    const now = Date.now();
    const entry = requests.get(ip) || { start: now, count: 0 };
    if (now - entry.start > windowMs) { entry.start = now; entry.count = 0; }
    entry.count += 1;
    requests.set(ip, entry);
    return entry.count <= limit;
}

function readBody(request) {
    return new Promise((resolve, reject) => {
        let raw = "";
        request.on("data", chunk => {
            raw += chunk;
            if (raw.length > 12000) { reject(new Error("Request too large")); request.destroy(); }
        });
        request.on("end", () => resolve(raw));
        request.on("error", reject);
    });
}

http.createServer(async (request, response) => {
    if (request.url !== "/api/chat") {
        if (serveStatic(request, response)) return;
        return json(response, 404, { error: "Niet gevonden" });
    }
    if (request.method !== "POST") return json(response, 405, { error: "Methode niet toegestaan" });
    if (!upstream) return json(response, 503, { error: "De chat is nog niet ingesteld. Vraag de beheerder om KLM_API_URL in te stellen." });
    if (!isAllowed(request)) return json(response, 429, { error: "Te veel berichten. Probeer het later opnieuw." });

    try {
        const body = JSON.parse(await readBody(request));
        if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 8) throw new Error("Invalid messages");
        const messages = body.messages.map(message => {
            if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string" || message.content.length > 1000) throw new Error("Invalid message");
            return { role: message.role, content: message.content };
        });
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 120000);
        let result;
        try {
            result = await fetch(new URL(upstream), {
                method: "POST",
                signal: controller.signal,
                headers: { "Content-Type": "application/json", ...(upstreamKey ? { Authorization: `Bearer ${upstreamKey}` } : {}) },
                body: JSON.stringify({
                    model,
                    messages: [{ role: "system", content: system }, ...messages],
                    max_tokens: 100,
                    temperature: 0.3,
                    stream: false,
                    think: false
                })
            });
        } finally {
            clearTimeout(timeout);
        }
        if (!result.ok) throw new Error("Model service unavailable");
        const payload = await result.json();
        const reply = payload?.choices?.[0]?.message?.content;
        if (typeof reply !== "string" || !reply.trim()) throw new Error("Invalid model response");
        json(response, 200, { reply: reply.replace(/<think>[\s\S]*?<\/think>/g, "").trim() });
    } catch (error) {
        console.error("Chatbot error:", error);

        json(response, 500, {
            error: error.name === "AbortError"
                ? "De assistent doet er te lang over."
                : error.message
        });
    }
}).listen(port, () => console.log(`KFP-site en chat draaien op http://localhost:${port}/homepage.html`));
