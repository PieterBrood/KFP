"use strict";

const http = require("node:http");
const { URL } = require("node:url");

const port = Number(process.env.PORT || 3000);
const upstream = process.env.KLM_API_URL;
const upstreamKey = process.env.KLM_API_KEY;
const model = process.env.KLM_MODEL || "MinimaLabs/KLM-1.6-Chat";
const requests = new Map();
const windowMs = 10 * 60 * 1000;
const limit = 20;
const system = "You are KFP's helpful website assistant. Answer only questions about KFP's website services and products. Do not invent prices, policies, capabilities, or orders. Be concise, friendly, and answer in English.";

function json(response, status, body) {
    response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    response.end(JSON.stringify(body));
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
    if (request.method !== "POST" || request.url !== "/api/chat") return json(response, 404, { error: "Not found" });
    if (!upstream) return json(response, 503, { error: "Chat is not configured yet." });
    if (!isAllowed(request)) return json(response, 429, { error: "Too many requests. Please try again later." });

    try {
        const body = JSON.parse(await readBody(request));
        if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 8) throw new Error("Invalid messages");
        const messages = body.messages.map(message => {
            if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string" || message.content.length > 1000) throw new Error("Invalid message");
            return { role: message.role, content: message.content };
        });
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        let result;
        try {
            result = await fetch(new URL(upstream), {
                method: "POST",
                signal: controller.signal,
                headers: { "Content-Type": "application/json", ...(upstreamKey ? { Authorization: `Bearer ${upstreamKey}` } : {}) },
                body: JSON.stringify({ model, messages: [{ role: "system", content: system }, ...messages], max_tokens: 300, temperature: 0.3 })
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
        json(response, 400, { error: error.name === "AbortError" ? "The assistant took too long to respond." : "The assistant is temporarily unavailable." });
    }
}).listen(port, () => console.log(`KFP chat proxy listening on ${port}`));
