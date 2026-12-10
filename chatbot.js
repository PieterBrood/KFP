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
        <form class="chatbot-formulier"><input maxlength="1000" required aria-label="Jouw bericht" placeholder="Vraag het in het Engels…" /><button type="submit">Verstuur</button></form>
        <p class="chatbot-notitie">De assistent kan fouten maken en ondersteunt momenteel Engels. Deel geen gevoelige gegevens.</p>`;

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

    addMessage("Hi! I can help with KFP's services and products. How can I help?", "bot");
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
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "De assistent is tijdelijk niet beschikbaar.");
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
