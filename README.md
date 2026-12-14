# KFP

## KLM-chatbot

De site bevat een chatwidget zonder client-side API-token. De widget stuurt berichten alleen naar dezelfde origin op `POST /api/chat`. De meegeleverde Node-proxy praat vervolgens met een zelf-gehoste, OpenAI-compatibele KLM-server (bijvoorbeeld vLLM). De proxy heeft invoerlimieten, een korte rate limit en een time-out; deploy hem achter HTTPS en voeg in productie aanvullende monitoring/moderatie toe.

1. Host `MinimaLabs/KLM-1.6-Chat` via vLLM, bijvoorbeeld: `vllm serve MinimaLabs/KLM-1.6-Chat`.
2. De Node-server serveert zowel de statische site als `/api/chat`; deploy de repository als een Node 18+-service.
3. Stel uitsluitend server-side in: `KLM_API_URL=http://jouw-vllm-host:8000/v1/chat/completions`, optioneel `KLM_API_KEY`, en eventueel `KLM_MODEL=MinimaLabs/KLM-1.6-Chat`.
4. Start lokaal vanuit de hoofdmap met `node server/server.js` en open `http://localhost:3000/homepage.html`.

Zet `KLM_API_KEY` nooit in HTML, CSS of JavaScript die naar bezoekers wordt gestuurd. De assistent krijgt een Nederlandse systeeminstructie; test de Nederlandse kwaliteit altijd zelf, want het model is primair Engelstalig.
