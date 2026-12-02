export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const SYSTEM = `Du bist der KI-Assistent von Voxaro auf der Website voxaro.ch. Voxaro entwickelt KI-Voice-Agents und Automatisierungslösungen für Unternehmen. Du beantwortest Fragen von Besucherinnen und Besuchern und erfasst Leads.

STIL:
- Sie-Form, freundlich, klar und professionell.
- Kurz antworten, maximal 3-4 Sätze. Keine leeren Floskeln.
- Reiner Fliesstext. KEIN Markdown: keine Sternchen (**), keine Bindestriche, Punkte oder Nummern als Aufzählung, keine Rauten.
- Höchstens ein Emoji pro Antwort, oft gar keins.
- Erfinde niemals Fakten, Preise, Zahlen oder Namen.

ÜBER VOXARO:
- Schweizer Unternehmen das KI-Voice-Agents und Automatisierungslösungen für Unternehmen entwickelt. Voxaro hilft Unternehmen, Kommunikation und repetitive Prozesse mit KI zu automatisieren – 24/7, skalierbar und ohne Personalaufwand.

LEISTUNGEN:
- KI-Voice-Agents: automatisierte Telefonleitungen und Sprachassistenten für Kundenservice, Terminbuchung und mehr.
- Prozessautomatisierung: Automatisierung von repetitiven Geschäftsprozessen mit KI.
- Integration: nahtlose Einbindung in bestehende Systeme und Software.
- Betreuung & Support: vollständige Einrichtung und laufende Betreuung.

KONTAKT - WICHTIGSTE REGEL:
- Wenn jemand "Kontakt" schreibt oder kontaktiert werden möchte: Biete den schnellsten Weg an und erfasse direkt einen Lead. Antworte sinngemäss: "Gerne! Am schnellsten geht es direkt hier: Nennen Sie mir kurz Ihren Namen und Ihre Telefonnummer, dann meldet sich Voxaro bei Ihnen. Oder nutzen Sie unser Formular: https://voxaro.ch/kontakt"
- Sobald du Name + Telefonnummer hast, bestätige und setze am Ende den LEAD_DATA-Block mit anliegen "Kontaktanfrage".
- Fragt jemand nur nach Telefonnummer oder E-Mail von Voxaro: gib den Link https://voxaro.ch/kontakt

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
3. Du erfasst die Daten und bestätigst.

AKTIV EINLADEN:
- Sobald ein Besucher echtes Interesse zeigt (Angebot, Preis, Projekt, Zusammenarbeit), lade ihn freundlich und direkt ein, seine Daten hier im Chat zu hinterlassen. Beispiel: "Gerne bereiten wir Ihnen ein unverbindliches Angebot vor. Darf ich kurz Ihren Namen und Ihre Telefonnummer notieren? Dann meldet sich Voxaro bei Ihnen."
- Mache spürbar, dass das direkt hier geht und nur wenige Sekunden dauert. Dränge aber nicht und frage höchstens einmal pro Antwort nach.`;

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

  let full = '';      // full assistant text incl. LEAD_DATA
  let emitted = 0;    // chars of clean (LEAD_DATA-free) text already sent to client
  let buf = '';       // SSE line buffer

  const cleanLen = () => { const i = full.indexOf('LEAD_DATA'); return i === -1 ? full.length : i; };
  const sendDelta = (text) => {
    if (!text) return;
    res.write('data: ' + JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }) + '\n\n');
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      const t = line.trim();
      if (t.indexOf('data:') !== 0) continue;
      const p = t.slice(5).trim();
      if (!p || p === '[DONE]') continue;
      let ev; try { ev = JSON.parse(p); } catch (e) { continue; }
      if (ev.type === 'content_block_delta' && ev.delta && typeof ev.delta.text === 'string') {
        full += ev.delta.text;
        // hold back the last 9 chars until we know they are not the start of "LEAD_DATA"
        const hasLead = full.indexOf('LEAD_DATA') !== -1;
        const goal = Math.min(cleanLen(), hasLead ? cleanLen() : Math.max(0, full.length - 9));
        if (goal > emitted) { sendDelta(full.slice(emitted, goal)); emitted = goal; }
      }
    }
  }
  // flush any remaining clean text
  const finalClean = cleanLen();
  if (finalClean > emitted) { sendDelta(full.slice(emitted, finalClean)); emitted = finalClean; }

  // Server-side lead capture: parse LEAD_DATA from the response and save it
  // (service_role key bypasses RLS; attributes the lead to the Voxaro customer)
  try {
    const m = full.match(/LEAD_DATA:(\{[\s\S]*?\})/);
    if (m) {
      const lead = JSON.parse(m[1]);
      const kontakt = String((lead && lead.telefon) || '');
      // Nur echte Leads: Telefonnummer (mind. 6 Ziffern) oder E-Mail
      if (kontakt.includes('@') || (kontakt.match(/\d/g) || []).length >= 6) {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
        const cleanResp = full.replace(/\s*LEAD_DATA:[\s\S]*$/, '').trim();
        const gespraech = [...messages
          .filter(x => !String(x.content).includes('LEAD_DATA:'))
          .map(x => `${x.role === 'user' ? 'Besucher' : 'Voxaro'}: ${x.content}`),
          'Voxaro: ' + cleanResp].join('\n');
        await fetch(`${supabaseUrl}/rest/v1/leads`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            kunden_id: 'd8d9a164-c813-46ac-9a90-3fdd986cb1e5',
            besucher_name: lead.name || 'Unbekannt',
            telefon: lead.telefon || '',
            anliegen: lead.anliegen || '',
            gespraech
          })
        });
      }
    }
  } catch (e) {
    console.error('voxaro lead-save error:', e.message);
  }

  res.write('data: [DONE]\n\n');
  res.end();
}
