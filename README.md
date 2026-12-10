# KFP

## KLM-chatbot

De site bevat een chatwidget zonder client-side API-token. De widget stuurt berichten alleen naar dezelfde origin op `POST /api/chat`. De meegeleverde Node-proxy praat vervolgens met een zelf-gehoste, OpenAI-compatibele KLM-server (bijvoorbeeld vLLM). De proxy heeft invoerlimieten, een korte rate limit en een time-out; deploy hem achter HTTPS en voeg in productie aanvullende monitoring/moderatie toe.

1. Host `MinimaLabs/KLM-1.6-Chat` via vLLM, bijvoorbeeld: `vllm serve MinimaLabs/KLM-1.6-Chat`.
2. Deploy de map `server/` als Node 18+-service op dezelfde origin als de statische site, of routeer `/api/chat` daarheen via je hostingplatform.
3. Stel uitsluitend server-side in: `KLM_API_URL=http://jouw-vllm-host:8000/v1/chat/completions`, optioneel `KLM_API_KEY`, en eventueel `KLM_MODEL=MinimaLabs/KLM-1.6-Chat`.
4. Start de proxy met `npm start` vanuit `server/`.

Zet `KLM_API_KEY` nooit in HTML, CSS of JavaScript die naar bezoekers wordt gestuurd. Het model is volgens de modelkaart Engelstalig; de widget vermeldt dat expliciet.
