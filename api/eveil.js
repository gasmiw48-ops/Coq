// Garde le projet Supabase « le-coq » éveillé : Supabase met en pause les projets
// gratuits sans activité pendant 7 jours. Vercel appelle cette page tous les jours (vercel.json).
const SB_URL = 'https://wrfxpnpqlzgfxpjptiqb.supabase.co';
const SB_CLE = process.env.SB_CLE || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndyZnhwbnBxbHpnZnhwanB0aXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDAxNzAsImV4cCI6MjExMTM3NjE3MH0.pjqia6TtqT18pt4fb1yrBXczSRRtGCrtb1r-mo1NsFg';
module.exports = async (req, res) => {
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/coq_sync_version', {
      method: 'POST',
      headers: { apikey: SB_CLE, Authorization: 'Bearer ' + SB_CLE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: 'EVEIL0' })
    });
    res.status(200).json({ ok: r.ok, statut: r.status, quand: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, erreur: String(e) });
  }
};
