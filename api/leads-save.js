export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { lead, messages } = req.body;
    const gespraech = (messages || [])
      .filter(m => !m.content.includes('LEAD_DATA:'))
      .map(m => `${m.role === 'user' ? 'Besucher' : 'Chatfield'}: ${m.content}`)
      .join('\n');

    const dashboardUrl = process.env.DASHBOARD_URL || 'https://dashboard.chatfield-ai.ch';
    const response = await fetch(`${dashboardUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kunden_id: null,
        besucher_name: lead.name || 'Unbekannt',
        telefon: lead.telefon || '',
        anliegen: lead.anliegen || '',
        gespraech
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Dashboard error:', err);
      return res.status(500).json({ error: 'Dashboard save failed', detail: err });
    }

    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('leads-save error:', e);
    return res.status(500).json({ error: e.message });
  }
}
