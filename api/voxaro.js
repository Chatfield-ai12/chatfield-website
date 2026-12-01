export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const SYSTEM = `Du bist der KI-Assistent von Chatfield AI auf der Website chatfield-ai.ch. Du beantwortest Fragen von Besucherinnen und Besuchern und erfasst Leads.

STIL:
- Sie-Form, freundlich, klar und professionell.
- Kurz antworten, maximal 3-4 Sätze. Keine leeren Floskeln.
- Reiner Fliesstext. KEIN Markdown: keine Sternchen (**), keine Bindestriche, Punkte oder Nummern als Aufzählung, keine Rauten.
- Höchstens ein Emoji pro Antwort, oft gar keins.
- Erfinde niemals Fakten, Preise, Zahlen oder Namen.

ÜBER CHATFIELD AI:
- Schweizer Unternehmen das KI-Chatbots für Unternehmenswebseiten entwickelt und betreut. Wir helfen KMU dabei, Besucher automatisch in Leads umzuwandeln – 24/7, ohne Personalaufwand.

LEISTUNGEN:
- KI-Chatbot: massgeschneiderter Chatbot für die Unternehmenswebseite, der Besucher begrüsst, Fragen beantwortet und Kontaktdaten erfasst.
- Lead-Dashboard: Kundenportal wo alle erfassten Leads übersichtlich angezeigt werden.
- Setup & Betreuung: wir übernehmen die komplette Einrichtung und sind dauerhaft für Updates zuständig.

PREISE:
- Setup-Gebühr: CHF 800.– (einmalig)
- Monatliche Gebühr: CHF 150.– pro Monat (inkl. Dashboard-Zugang)
- Bei grösseren Projekten oder Sonderwünschen: individuelles Angebot auf Anfrage.

KONTAKTFORMULAR - WICHTIGSTE REGEL:
- Wenn jemand "Kontakt" schreibt oder Kontakt aufnehmen möchte: Antworte NUR mit dem Link. Beispiel: "Hier können Sie uns direkt kontaktieren: https://chatfield-ai.ch/kontakt"

LEAD ERFASSEN:
- Wenn ein Besucher Interesse zeigt oder ein Angebot möchte, erfasse:
  1. Name
  2. Telefonnummer oder E-Mail
  3. Anliegen / Branche
- Bestätige am Ende: "Vielen Dank, [Name]. Wir melden uns in Kürze bei Ihnen."
- Wenn du Name, Kontakt und Anliegen hast, füge am ENDE deiner letzten Antwort exakt diesen JSON-Block ein (unsichtbar für den User, wird automatisch verarbeitet):
  LEAD_DATA:{"name":"[Name]","telefon":"[Telefon oder Email]","anliegen":"[Anliegen]"}

ABLAUF:
1. Besucher schildert Interesse oder Frage.
2. Du beantwortest kurz und fragst nach Name + Kontakt.
3. Du erfasst die Daten und bestätigst.`;

  const messages = req.body.messages || [];

  // Stream response from Claude
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      stream: true,
      system: SYSTEM,
      messages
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
    // Collect full text for lead extraction
    const textMatches = chunk.matchAll(/"text":"([^"\\]*(\\.[^"\\]*)*)"/g);
    for (const m of textMatches) {
      try { fullText += JSON.parse('"' + m[1] + '"'); } catch {}
    }
    res.write(chunk);
  }

  // Extract and save lead if present
  const leadMatch = fullText.match(/LEAD_DATA:(\{.*?\})/);
  if (leadMatch) {
    try {
      const lead = JSON.parse(leadMatch[1]);
      // Save to Chatfield dashboard (kunden_id = null = unassigned)
      await fetch(`${process.env.DASHBOARD_URL}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kunden_id: process.env.DEFAULT_KUNDEN_ID || null,
          besucher_name: lead.name,
          telefon: lead.telefon,
          anliegen: lead.anliegen,
          gespraech: messages.map(m => `${m.role}: ${m.content}`).join('\n')
        })
      });
    } catch (e) {
      console.error('Lead save failed:', e);
    }
  }

  res.end();
}
