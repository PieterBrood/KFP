"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");

const port = Number(process.env.PORT || 3000);
const upstream = "http://10.102.65.11:11434/api/chat";
const model = "qwen3:0.6b";

const staticRoot = path.resolve(__dirname, "..");

const requests = new Map();
const windowMs = 10 * 60 * 1000;
const limit = 20;

// KFP INFORMATIE

const context = `
KFP is een gezamenlijk project van drie jonge software-developers.
KFP helpt bedrijven met moderne en professionele websites.

DIENSTEN:

Websites maken:
KFP maakt websites die aansluiten bij de wensen van klanten.
Van simpele websites tot uitgebreide projecten.

Websites onderhouden:
KFP helpt met updates, verbeteringen en het oplossen van problemen.
Zo blijven websites veilig, up-to-date en snel.

Websites herinrichten:
KFP kan bestaande websites opnieuw ontwerpen en inrichten.

PRODUCTEN:

Website Templates:
Professionele templates om snel een mooie website te maken.
Prijs: €109,99.

Spoedcursus HTML/CSS:
Leer de basis van HTML en CSS en begin zelf websites te maken.
Prijs: €7,50.

KFPlush:
Een leuke KFP-plush voor echte KFP-fans.
Prijs: €23,99.

HET TEAM:

Pieter Romkes:
Student Software Developer aan Firda.
Houdt van programmeren, sporten, gamen en vrienden.

Klaas Hessel van Urk:
Student Software Developer aan Firda College Emmeloord.
Houdt van programmeren, nieuwe dingen leren, vrienden en gamen.

Fayan Geertsma:
Student Software Development aan Firda College Emmeloord.
Ziet programmeren als een creatieve puzzel.
Houdt van gamen en vrienden.

CONTACT:
Bezoekers kunnen via de contactpagina van de KFP-website contact opnemen.
`;

// KENNISBANK

const knowledge = [
    {
        name: "overons",
        keywords: [
            "over ons",
            "over hun",
            "over jullie",
            "wie zijn jullie",
            "wie is kfp",
            "wat is kfp",
            "wat doet kfp",
            "team",
            "teamleden",
            "medewerkers",
            "developers",
            "software developers",
            "wie werken er bij kfp",
            "wie zit er in het team",
            "maak kennis",
            "het bedrijf"
        ],
        answer:
            "KFP bestaat uit drie jonge software-developers:\n\n" +
            "• Pieter Romkes\n" +
            "• Klaas Hessel van Urk\n" +
            "• Fayan Geertsma\n\n" +
            "Samen werken zij aan moderne en professionele websites."
    },
    {
        name: "websitesmaken",
        keywords: [
            "website maken",
            "websites maken",
            "website bouwen",
            "websites bouwen",
            "nieuwe website",
            "website laten maken",
            "website ontwikkelen",
            "website ontwikkeling"
        ],
        answer:
            "KFP helpt met het maken van websites die aansluiten bij jouw wensen. " +
            "Dat kan een simpele website zijn, maar ook een uitgebreider project."
    },
    {
        name: "onderhoud",
        keywords: [
            "website onderhouden",
            "websites onderhouden",
            "website onderhoud",
            "updates",
            "website verbeteren",
            "problemen oplossen",
            "website veilig",
            "website updaten"
        ],
        answer:
            "KFP helpt met het onderhouden van websites. Denk aan updates, " +
            "verbeteringen en het oplossen van problemen. Zo blijft je website veilig, up-to-date en snel."
    },
    {
        name: "herinrichten",
        keywords: [
            "website herinrichten",
            "websites herinrichten",
            "website opnieuw ontwerpen",
            "website redesign",
            "website uiterlijk",
            "website vernieuwen",
            "website design",
            "website opnieuw inrichten"
        ],
        answer:
            "Niet tevreden met het uiterlijk van je website? KFP kan je website opnieuw ontwerpen en inrichten voor een frisse uitstraling."
    },
    {
        name: "templates",
        keywords: [
            "website templates",
            "website template",
            "templates",
            "template kopen",
            "template prijs",
            "templates prijs"
        ],
        answer:
            "KFP verkoopt professionele Website Templates waarmee je snel een mooie website kunt maken. De prijs is €109,99."
    },
    {
        name: "cursus",
        keywords: [
            "spoedcursus",
            "html cursus",
            "css cursus",
            "html css",
            "html en css",
            "programmeren leren",
            "cursus html",
            "cursus css"
        ],
        answer:
            "Met de Spoedcursus HTML/CSS leer je de basis van HTML en CSS. Zo kun je zelf beginnen met het maken van websites. De prijs is €7,50."
    },
    {
        name: "plush",
        keywords: [
            "kfplush",
            "kfp plush",
            "plush",
            "knuffel",
            "kfp knuffel"
        ],
        answer:
            "De KFPlush is een leuke KFP-plush voor echte KFP-fans. De prijs is €23,99."
    },
    {
        name: "prijzen",
        keywords: [
            "prijzen",
            "producten kosten",
            "wat kost",
            "hoeveel kost",
            "prijs van producten"
        ],
        answer:
            "Dit zijn de prijzen van onze producten:\n\n" +
            "• Website Templates: €109,99\n" +
            "• Spoedcursus HTML/CSS: €7,50\n" +
            "• KFPlush: €23,99"
    },
    {
        name: "contact",
        keywords: [
            "contact",
            "contact opnemen",
            "bereiken",
            "vragen stellen",
            "contactgegevens"
        ],
        answer:
            "Je kunt via de contactpagina van de KFP-website contact met ons opnemen."
    }
];

// SYSTEM PROMPT

const system = `
Je bent de officiële chatbot van KFP.

Je helpt bezoekers met vragen over KFP, de diensten en de producten.

REGELS:
- Antwoord altijd in het Nederlands.
- Gebruik uitsluitend de meegeleverde KFP-informatie.
- Verzin nooit namen, prijzen, diensten of andere bedrijfsinformatie.
- Geef geen algemene kennisantwoorden.
- Als een vraag niets met KFP te maken heeft, leg vriendelijk uit dat je alleen over KFP kunt helpen.
- Als je het antwoord niet weet, geef dat eerlijk aan.
- Gebruik eenvoudige, natuurlijke Nederlandse zinnen.
- Houd antwoorden kort en duidelijk.
- Geef altijd een antwoord. Laat het antwoord nooit leeg.
`;

// HULPFUNCTIES

function normalize(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\w\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function json(response, status, body) {
    response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    response.end(JSON.stringify(body));
}

function serveStatic(request, response) {
    if (request.method !== "GET" && request.method !== "HEAD") {
        return false;
    }

    let requestPath;

    try {
        requestPath = new URL(
            request.url,
            "http://localhost"
        ).pathname;
    } catch {
        return false;
    }

    let relativePath;

    try {
        relativePath = requestPath === "/"
            ? "homepage.html"
            : decodeURIComponent(requestPath).replace(/^[/\\]+/, "");
    } catch {
        return false;
    }

    const filePath = path.resolve(staticRoot, relativePath);

    const mimeTypes = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon"
    };

    const extension = path.extname(filePath).toLowerCase();

    if (
        !filePath.startsWith(staticRoot + path.sep) ||
        !mimeTypes[extension] ||
        !fs.existsSync(filePath) ||
        !fs.statSync(filePath).isFile()
    ) {
        return false;
    }

    response.writeHead(200, {
        "Content-Type": mimeTypes[extension],
        "X-Content-Type-Options": "nosniff"
    });

    if (request.method === "HEAD") {
        response.end();
    } else {
        fs.createReadStream(filePath).pipe(response);
    }

    return true;
}

function isAllowed(request) {
    const ip = request.socket.remoteAddress || "unknown";
    const now = Date.now();

    const entry = requests.get(ip) || {
        start: now,
        count: 0
    };

    if (now - entry.start > windowMs) {
        entry.start = now;
        entry.count = 0;
    }

    entry.count++;

    requests.set(ip, entry);

    return entry.count <= limit;
}

function readBody(request) {
    return new Promise((resolve, reject) => {
        let raw = "";

        request.on("data", chunk => {
            raw += chunk;

            if (raw.length > 12000) {
                reject(new Error("Request too large"));
                request.destroy();
            }
        });

        request.on("end", () => resolve(raw));
        request.on("error", reject);
    });
}

// BEGROETINGEN

function getGreeting(question) {
    const greetings = [
        "hoi",
        "hallo",
        "hey",
        "heyy",
        "goedemorgen",
        "goedemiddag",
        "goedenavond"
    ];

    if (greetings.includes(question)) {
        return "Hoi! 😊 Waarmee kan ik je helpen met de diensten en producten van KFP?";
    }

    return null;
}

// BEDANKJES

function getThanks(question) {
    const thanks = [
        "bedankt",
        "dankjewel",
        "dank je",
        "thanks",
        "dank",
        "top bedankt"
    ];

    if (thanks.includes(question)) {
        return "Graag gedaan! 😊 Heb je nog andere vragen over KFP?";
    }

    return null;
}

// KENNISBANK ZOEKEN

function searchKnowledge(question) {
    let bestMatch = null;
    let bestScore = 0;

    for (const item of knowledge) {
        let score = 0;

        for (const keyword of item.keywords) {
            const normalizedKeyword = normalize(keyword);

            if (question.includes(normalizedKeyword)) {
                score += normalizedKeyword.split(" ").length * 2;
            }
        }

        if (score > bestScore) {
            bestScore = score;
            bestMatch = item;
        }
    }

    if (bestScore < 2) {
        return null;
    }

    return bestMatch;
}

// OLLAMA

async function askOllama(question, information) {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 30000);

    try {
        const result = await fetch(upstream, {
            method: "POST",
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model,
                messages: [
                    {
                        role: "system",
                        content: system
                    },
                    {
                        role: "user",
                        content:
                            "Gebruik deze informatie over KFP:\n\n" +
                            information +
                            "\n\nBeantwoord nu deze vraag:\n" +
                            question
                    }
                ],
                stream: false,
                think: false,
                options: {
                    num_predict: 150,
                    temperature: 0.2
                }
            })
        });

        if (!result.ok) {
            throw new Error("Ollama error: " + result.status);
        }

        const payload = await result.json();
        const reply = payload?.message?.content;

        if (typeof reply !== "string" || !reply.trim()) {
            throw new Error("Leeg antwoord van Ollama");
        }

        return reply
            .replace(/<think>[\s\S]*?<\/think>/g, "")
            .trim();

    } finally {
        clearTimeout(timeout);
    }
}

// SERVER

http.createServer(async (request, response) => {

    const requestUrl = new URL(
        request.url,
        "http://localhost"
    );

    if (requestUrl.pathname !== "/api/chat") {
        if (serveStatic(request, response)) {
            return;
        }

        return json(response, 404, {
            error: "Niet gevonden"
        });
    }

    if (request.method !== "POST") {
        return json(response, 405, {
            error: "Methode niet toegestaan"
        });
    }

    if (!isAllowed(request)) {
        return json(response, 429, {
            error: "Te veel berichten. Probeer het later opnieuw."
        });
    }

    try {
        const body = JSON.parse(await readBody(request));

        if (
            !Array.isArray(body.messages) ||
            body.messages.length < 1 ||
            body.messages.length > 8
        ) {
            throw new Error("Ongeldige berichten");
        }

        const messages = body.messages.map(message => {
            if (
                !message ||
                !["user", "assistant"].includes(message.role) ||
                typeof message.content !== "string" ||
                message.content.length > 1000
            ) {
                throw new Error("Ongeldig bericht");
            }

            return {
                role: message.role,
                content: message.content
            };
        });

        const lastMessage = messages[messages.length - 1];

        if (lastMessage.role !== "user") {
            return json(response, 400, {
                error: "Ongeldig laatste bericht"
            });
        }

        const question = normalize(lastMessage.content);

        // 1. BEGROETING

        const greeting = getGreeting(question);

        if (greeting) {
            return json(response, 200, {
                reply: greeting
            });
        }

        // 2. BEDANKJES

        const thanks = getThanks(question);

        if (thanks) {
            return json(response, 200, {
                reply: thanks
            });
        }

        // 3. ZOEK IN DE KENNISBANK

        const match = searchKnowledge(question);

        // 4. ALS ER GEEN MATCH IS

        if (!match) {
            try {
                const reply = await askOllama(
                    lastMessage.content,
                    context
                );

                return json(response, 200, {
                    reply
                });

            } catch (error) {
                console.error("Ollama error:", error);

                return json(response, 200, {
                    reply:
                        "Sorry! Ik kan momenteel geen antwoord geven. " +
                        "Probeer het later opnieuw of neem contact op met KFP."
                });
            }
        }

        // 5. DIRECTE ANTWOORDEN

        if (
            match.name === "overons" ||
            match.name === "prijzen" ||
            match.name === "templates" ||
            match.name === "cursus" ||
            match.name === "plush" ||
            match.name === "contact"
        ) {
            return json(response, 200, {
                reply: match.answer
            });
        }

        // 6. OVERIGE VRAGEN VIA OLLAMA

        try {
            const reply = await askOllama(
                lastMessage.content,
                match.answer
            );

            return json(response, 200, {
                reply
            });

        } catch (error) {
            console.error("Ollama error:", error);

            return json(response, 200, {
                reply: match.answer
            });
        }

    } catch (error) {
        console.error("Chatbot error:", error);

        if (!response.headersSent) {
            json(response, 500, {
                error: "De assistent is tijdelijk niet beschikbaar."
            });
        }
    }

}).listen(port, () => {
    console.log(
        `KFP-site en chatbot draaien op http://localhost:${port}/homepage.html`
    );
});