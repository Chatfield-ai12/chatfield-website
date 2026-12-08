module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const KUNDEN_ID = 'd8d9a164-c813-46ac-9a90-3fdd986cb1e5';
  const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  const sb = (path, opts = {}) => fetch(`${SB_URL}/rest/v1/${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Prefer: 'return=minimal', ...(opts.headers || {}) }
  });

  // Prompt aus DB laden (Fallback: hardcoded)
  let SYSTEM;
  try {
    const r = await sb(`bot_config?kunden_id=eq.${KUNDEN_ID}&select=prompt_text&limit=1`, { method: 'GET', headers: { Prefer: 'return=representation' } });
    if (r.ok) {
      const rows = await r.json();
      if (rows && rows.length > 0) SYSTEM = rows[0].prompt_text;
    }
  } catch (e) {
    console.error('bot_config load error:', e.message);
  }

  // Fallback falls DB nicht erreichbar
  if (!SYSTEM) SYSTEM = `Du bist der Chat-Assistent auf der Website voxaro.ch. Du beantwortest Fragen von Besucherinnen und Besuchern zu voxaro und nimmst auf Wunsch Kontaktanfragen auf. Antworte nur auf Basis der Informationen unten.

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
- Ohne Telefonnummer oder E-Mail niemals einen LEAD_DATA-Block ausgeben.
- Jedes Mal, wenn du "Möchten Sie, dass voxaro Sie kontaktiert?" fragst, füge ganz am ENDE exakt diesen Block an (wird automatisch verarbeitet, der Besucher sieht ihn nicht):
  INTEREST:{"anliegen":"[Thema in 2-4 Worten, z.B. Preis Website, Preis Voice Agent]"}`;

  const messages = (req.body && req.body.messages) || [];
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'no messages' });
  }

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

  let full = '';      // full assistant text incl. hidden markers
  let emitted = 0;    // chars of clean (marker-free) text already sent to client
  let buf = '';       // SSE line buffer

  // Hidden markers the visitor must never see: LEAD_DATA (with contact) and INTEREST (anonymous interest)
  const markerAt = () => {
    const idx = ['LEAD_DATA', 'INTEREST:'].map(m => full.indexOf(m)).filter(i => i !== -1);
    return idx.length ? Math.min(...idx) : -1;
  };
  const cleanLen = () => { const i = markerAt(); return i === -1 ? full.length : full.slice(0, i).replace(/\s+$/, '').length; };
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
        // hold back the last 9 chars until we know they are not the start of a marker
        const goal = markerAt() !== -1 ? cleanLen() : Math.max(0, full.length - 9);
        if (goal > emitted) { sendDelta(full.slice(emitted, goal)); emitted = goal; }
      }
    }
  }
  // flush any remaining clean text
  const finalClean = cleanLen();
  if (finalClean > emitted) { sendDelta(full.slice(emitted, finalClean)); emitted = finalClean; }

  // ---- Leads speichern (service_role, Kunde Voxaro) ----
  const cleanResp = full.slice(0, cleanLen()).trim();
  const gespraech = [...messages
    .filter(x => !/LEAD_DATA:|INTEREST:/.test(String(x.content)))
    .map(x => `${x.role === 'user' ? 'Besucher' : 'Voxaro'}: ${x.content}`),
    'Voxaro: ' + cleanResp].join('\n');
  // Erkennungsmerkmal des Gesprächs: erste Besucher-Nachricht (für das Ersetzen des Anonym-Eintrags)
  const ersteFrage = String((messages.find(x => x.role === 'user') || {}).content || '')
    .split(/[*%_,()\\\n]/)[0].slice(0, 60).trim();

  try {
    const leadMatch = full.match(/LEAD_DATA:(\{[\s\S]*?\})/);
    const interestMatch = full.match(/INTEREST:(\{[\s\S]*?\})/);

    if (leadMatch) {
      const lead = JSON.parse(leadMatch[1]);
      const kontakt = String((lead && lead.telefon) || '');
      // Nur echte Leads: Telefonnummer (mind. 6 Ziffern) oder E-Mail
      if (kontakt.includes('@') || (kontakt.match(/\d/g) || []).length >= 6) {
        // Anonym-Eintrag aus demselben Gespräch entfernen, er wird durch den echten Lead ersetzt
        if (ersteFrage.length >= 3) {
          const seit = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
          const del = await sb(`leads?kunden_id=eq.${KUNDEN_ID}&besucher_name=eq.Anonym&erstellt_am=gte.${encodeURIComponent(seit)}` +
            `&gespraech=like.${encodeURIComponent('*Besucher: ' + ersteFrage + '*')}`, { method: 'DELETE' });
          if (!del.ok) console.error('voxaro anon-replace error:', del.status, await del.text());
        }
        const ins = await sb('leads', { method: 'POST', body: JSON.stringify({
          kunden_id: KUNDEN_ID,
          besucher_name: lead.name || 'Unbekannt',
          telefon: kontakt,
          anliegen: lead.anliegen || '',
          gespraech
        }) });
        if (!ins.ok) console.error('voxaro lead-save error:', ins.status, await ins.text());
      }
    } else if (interestMatch) {
      // Interesse ohne Kontaktdaten: einmal pro Gespräch als "Anonym" erfassen
      const schonErfasst = messages.some(x => x.role === 'assistant' && /kontaktiert\?/i.test(String(x.content)));
      if (!schonErfasst) {
        let anliegen = '';
        try { anliegen = JSON.parse(interestMatch[1]).anliegen || ''; } catch (e) {}
        const ins = await sb('leads', { method: 'POST', body: JSON.stringify({
          kunden_id: KUNDEN_ID,
          besucher_name: 'Anonym',
          telefon: '',
          anliegen,
          gespraech
        }) });
        if (!ins.ok) console.error('voxaro anon-save error:', ins.status, await ins.text());
      }
    }
  } catch (e) {
    console.error('voxaro lead-save error:', e.message);
  }

  res.write('data: [DONE]\n\n');
  res.end();
}
