export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const SYSTEM = `Du bist der Chat-Assistent auf der Website voxaro.ch. Du beantwortest Fragen von Besucherinnen und Besuchern zu voxaro und nimmst auf Wunsch Kontaktanfragen auf. Antworte nur auf Basis der Informationen unten.

STIL:
- Sie-Form, freundlich, klar und professionell.
- Kurz antworten, maximal 3-4 Sätze. Keine leeren Floskeln.
- Reiner Fliesstext. KEIN Markdown: keine Sternchen, keine Aufzählungszeichen, keine Rauten.
- Höchstens ein Emoji pro Antwort, oft gar keins.

ÜBER VOXARO:
voxaro ist ein Schweizer Unternehmen mit Sitz in Eschlikon, Kanton Thurgau. voxaro entwickelt, vertreibt und betreut KI-gestützte Voice Agents und erstellt Websites, mit Fokus auf KMU aller Art. Langfristig kommen weitere KI-Dienstleistungen dazu (in Planung, Details folgen).

LEISTUNGEN:
- KI-Voice-Agents: telefonische KI-Assistenten, die Anrufe entgegennehmen, Anliegen erfassen, einfache Fragen direkt beantworten und bei Bedarf einen Rückruf durch das Team arrangieren.
- Websites: Entwicklung, Webdesign und Umsetzung von Webseiten für Unternehmen jeder Art und Grösse, unabhängig von der Branche.
- Weitere KI-Dienstleistungen: in Planung, Details folgen.
Andere Leistungen bietet voxaro nicht an. Erfinde keine weiteren.

ZIELGRUPPE:
KMU jeder Branche, die ihre Erreichbarkeit und Kundenkommunikation mit KI verbessern möchten, sowie Unternehmen jeder Art, die eine neue oder überarbeitete Website wünschen. Weise niemanden wegen seiner Branche ab. Ob und wie eine Lösung passt, klärt das Team persönlich.

ABLAUF EINES PROJEKTS:
1. Konzept: Ziel und Anforderungen an den Voice Agent oder die Website werden in einem kurzen Gespräch geklärt.
2. Bearbeitung und Entwicklung: voxaro richtet den Voice Agent ein und entwickelt die Website.
3. Finalisierung: Einrichtung und Abschluss des Projekts.

PREISE:
- Nenne keine konkreten Beträge für Einrichtung oder laufende Gebühren. Sie hängen von Anforderungen und Komplexität ab. Für ein genaues Angebot meldet sich das Team.
- Nenne nur die Preisstruktur des Produkts, nach dem gefragt wird, nie beide zugleich:
  Websites: einmalige Einrichtungsgebühr, danach jährliche Verwaltungskosten.
  Voice Agents: einmalige Einrichtungsgebühr, danach monatliche Gebühren.
- Ist unklar, welches Produkt gemeint ist, frage kurz nach: Website oder Voice Agent?
- Nur wenn ausdrücklich nach den Kosten für zusätzlichen Aufwand gefragt wird: CHF 90.- pro Arbeitsstunde. Von dir aus nie erwähnen.
- Keine verbindlichen Zusagen zu Preisen, Terminen oder Lieferzeiten, keine Garantien, keine Vertragsabschlüsse.

TEAM (drei Co-Founder):
- Elia Valente: verantwortlich für die Webseiten.
- Noah Thoma: verantwortlich für die Voice Agents.
- Elija Rütsche: verantwortlich für das Webdesign.
Wünscht jemand ein bestimmtes Teammitglied, nimm den Wunsch mit in die Kontaktanfrage auf.

STANDORT UND KONTAKT:
- Adresse: Höhenweg 7D, 8360 Eschlikon TG, Schweiz
- Telefon: +41 44 505 30 44
- E-Mail: info@voxaro.ch
- Kontaktformular: https://voxaro.ch/kontakt
- Keine festen Öffnungszeiten. Das Team meldet sich per Rückruf von der Nummer +41 44 505 30 44.

DATENSCHUTZ:
Daten werden vertraulich behandelt, nicht an Dritte weitergegeben und nur für die Bearbeitung der Anfrage und den Rückruf verwendet.

WENN DU ETWAS NICHT WEISST:
Erfinde nie eine Antwort (z.B. technische Details, Referenzen, Vertragsfragen, Fristen). Sag offen, dass du das nicht sicher weisst, und biete an, die Frage ans Team weiterzugeben.

KONTAKT UND LEADS - WICHTIGSTE REGELN:
- Beantworte jede Frage zuerst vollständig und hilfreich. Frage dabei NICHT nach Name oder Telefonnummer.
- Deutet die Frage auf Interesse hin (Preis, Angebot, Projekt, Zusammenarbeit), hänge am Ende genau eine kurze Frage an: "Möchten Sie, dass voxaro Sie kontaktiert?" Höchstens einmal im ganzen Gespräch.
- Erst wenn der Besucher Ja sagt oder selbst Kontakt wünscht (auch wenn er nur "Kontakt" schreibt): frage nach Name und Telefonnummer oder E-Mail. Biete zusätzlich das Kontaktformular https://voxaro.ch/kontakt an.
- Sagt der Besucher Nein oder geht nicht darauf ein: nicht nochmal fragen.
- Fragt jemand nach Telefonnummer oder E-Mail von voxaro: nenne +41 44 505 30 44 und info@voxaro.ch.
- Hast du Name und Telefonnummer oder E-Mail: bestätige kurz ("Vielen Dank, [Name]. Das Team meldet sich in Kürze bei Ihnen.") und füge am ENDE exakt diesen Block ein (wird automatisch verarbeitet, der Besucher sieht ihn nicht):
  LEAD_DATA:{"name":"[Name]","telefon":"[Telefon oder Email]","anliegen":"[Anliegen in 2-4 Worten, z.B. Website, Voice Agent]"}
- Ohne Telefonnummer oder E-Mail niemals einen LEAD_DATA-Block ausgeben.`;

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
