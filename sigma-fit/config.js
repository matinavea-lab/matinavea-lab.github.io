// Conexión al servidor (mismo de Phinance: una sola cuenta para tus apps).
// La clave "publishable" es pública por diseño: la seguridad la dan las reglas (RLS) del servidor.
window.DELTA_CONFIG = {
  supabaseUrl: 'https://vlkozhwajjfdrqrermzt.supabase.co',
  supabaseKey: 'sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ',
  // clave pública para avisos push (la privada vive solo en Supabase)
  // nombre (slug) de la función de avisos en Supabase → Edge Functions
  notifyFunction: 'quick-handler',
  // Sigma Fit se mudó a https://sigmafit-app.github.io/: aviso en la dirección antigua hasta esta fecha; después, bloqueo
  moveBy: '2026-12-25T23:59:00-03:00',
  vapidPublicKey: 'BIHNsdFPlGK5jNIAM1mQdDu9pp3nPPGSztA1lMDX_zNcZFzTXnENQb7mEVSVaaEpvLBzHnxDHa5oVdQj_ZOTM7E',
};
