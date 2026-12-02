export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { lead, messages, kunden_id } = req.body;
    const kontakt = String((lead && lead.telefon) || '');
    if (!(kontakt.includes('@') || (kontakt.match(/\d/g) || []).length >= 6)) {
      return res.status(200).json({ ok: false, skipped: 'kein Kontakt' });
    }
    const gespraech = (messages || [])
      .filter(m => !String(m.content).includes('LEAD_DATA:'))
      .map(m => `${m.role === 'user' ? 'Besucher' : 'Chatfield'}: ${m.content}`)
      .join('\n');

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

    const response = await fetch(`${supabaseUrl}/rest/v1/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        kunden_id: kunden_id || null,
        besucher_name: lead.name || 'Unbekannt',
        telefon: lead.telefon || '',
        anliegen: lead.anliegen || '',
        gespraech
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Supabase error:', err);
      return res.status(500).json({ error: err });
    }

    const data = await response.json();
    return res.status(200).json({ ok: true, id: data[0]?.id });
  } catch (e) {
    console.error('leads-save error:', e.message);
    return res.status(500).json({ error: e.message });
  }
}
