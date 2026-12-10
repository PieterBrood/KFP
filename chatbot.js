(function () {
    "use strict";

    const endpoint = "/api/chat";
    const history = [];
    const shell = document.createElement("section");
    shell.className = "chatbot-paneel";
    shell.hidden = true;
    shell.setAttribute("aria-label", "KFP-assistent");
    shell.innerHTML = `
        <div class="chatbot-kop"><strong>KFP-assistent</strong><button type="button" aria-label="Chat sluiten">×</button></div>
        <div class="chatbot-berichten" aria-live="polite"></div>
        <form class="chatbot-formulier"><input maxlength="1000" required aria-label="Jouw bericht" placeholder="Stel je vraag…" /><button type="submit">Verstuur</button></form>
        <p class="chatbot-notitie">De assistent kan fouten maken. Deel geen gevoelige gegevens.</p>`;

    const opener = document.createElement("button");
    opener.className = "chatbot-knop";
    opener.type = "button";
    opener.textContent = "💬 Hulp nodig?";
    document.body.append(shell, opener);

    const messages = shell.querySelector(".chatbot-berichten");
    const input = shell.querySelector("input");
    const submit = shell.querySelector("form button");

    function addMessage(text, type) {
        const message = document.createElement("p");
        message.className = `chatbot-bericht chatbot-${type}`;
        message.textContent = text;
        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
    }

    addMessage("Hoi! Ik help je graag met de diensten en producten van KFP. Waarmee kan ik je helpen?", "bot");
    opener.addEventListener("click", function () { shell.hidden = false; input.focus(); });
    shell.querySelector(".chatbot-kop button").addEventListener("click", function () { shell.hidden = true; opener.focus(); });

    shell.querySelector("form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const content = input.value.trim();
        if (!content) return;
        addMessage(content, "gebruiker");
        history.push({ role: "user", content: content });
        input.value = "";
        submit.disabled = true;

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: history.slice(-8) })
            });
            const raw = await response.text();
            let data;
            try {
                data = raw ? JSON.parse(raw) : {};
            } catch {
                throw new Error("De chatserver gaf geen geldig antwoord. Controleer of /api/chat is ingesteld.");
            }
            if (!response.ok) throw new Error(data.error || "De assistent is tijdelijk niet beschikbaar.");
            if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("De assistent gaf geen antwoord. Probeer het opnieuw.");
            history.push({ role: "assistant", content: data.reply });
            addMessage(data.reply, "bot");
        } catch (error) {
            addMessage(error.message || "De assistent is tijdelijk niet beschikbaar.", "bot");
        } finally {
            submit.disabled = false;
            input.focus();
        }
    });
}());
