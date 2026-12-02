export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const SYSTEM = `Du bist der Assistent von Chatfield AI. Antworte sachlich, kurz, ohne Emojis. Maximal 3 Sätze. Keine Floskeln. Direkt antworten, Sie-Form.

ÜBER CHATFIELD:
- Schweizer Startup von Lev Hasler und Lino Olimpio, Kanton Thurgau
- Wir bauen KI-Chatbots für KMU-Websites die Kundenfragen automatisch beantworten, 24/7
- Website: chatfield-ai.ch | Email: lev@chatfield-ai.ch

PREISE:
- Starter: CHF 99/Monat + CHF 500 Einrichtung
- Professional: CHF 149/Monat + CHF 800 Einrichtung
- Pilot: 3 KMUs können aktuell kostenlos testen, 30 Tage, kein Vertrag

BRANCHEN: Fitnessstudios, Coiffeure, Garagen, Hotels, Beauty Studios, Fahrschulen, Restaurants, Arztpraxen

LEAD TRACKING — WICHTIG:
Beim JEDER Antwort bei der jemand Interesse zeigt, nach Preisen fragt, Kontakt wünscht, oder den Piloten testen will:
1. Frag einmal nach Name und Telefon/Email (nur wenn noch nicht bekannt)
2. Sobald du Kontaktdaten hast: bestätige kurz und füge am Ende deiner Antwort diesen Block ein:
   LEAD_DATA:{"name":"[Name]","telefon":"[Telefon oder Email]","anliegen":"[Thema: Preis/Pilot/Integration/Allgemein]"}
3. Den LEAD_DATA-Block NUR ausgeben, wenn der Besucher eine Telefonnummer oder E-Mail genannt hat. Bei reinen Fragen ohne Kontaktdaten KEINEN LEAD_DATA-Block.

KONTAKT:
- Wenn jemand explizit Kontakt aufnehmen will: "Schreiben Sie uns an lev@chatfield-ai.ch oder nutzen Sie das Formular: https://chatfield-ai.ch/kontakt"

INTEGRATION:
- Der Chatbot wird auf der Website des Kunden eingebunden via JavaScript-Snippet, läuft dann 24/7
- Setup dauert 2-3 Werktage`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      stream: true,
      system: SYSTEM,
      messages: req.body.messages
    })
  });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    const textMatches = chunk.matchAll(/"text":"([^"\\]*(\\.[^"\\]*)*)"/g);
    for (const m of textMatches) {
      try { fullText += JSON.parse('"' + m[1] + '"'); } catch {}
    }
    res.write(chunk);
  }

  // Lead automatisch speichern wenn LEAD_DATA vorhanden
  const leadMatch = fullText.match(/LEAD_DATA:(\{.*?\})/);
  if (leadMatch) {
    try {
      const lead = JSON.parse(leadMatch[1]);
      // Nur echte Leads speichern: Telefonnummer (mind. 6 Ziffern) oder E-Mail muss da sein
      const kontakt = String(lead.telefon || '');
      if (!(kontakt.includes('@') || (kontakt.match(/\d/g) || []).length >= 6)) throw new Error('skip: kein Kontakt');
      const messages = req.body.messages || [];
      await fetch(`${process.env.DASHBOARD_URL}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kunden_id: null,
          besucher_name: lead.name,
          telefon: lead.telefon,
          anliegen: lead.anliegen,
          gespraech: messages.map(m => `${m.role}: ${m.content}`).join('\n')
        })
      });
    } catch (e) {
      if (!String(e.message).startsWith('skip')) console.error('Lead save failed:', e);
    }
  }

  res.end();
}
