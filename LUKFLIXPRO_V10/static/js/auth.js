/* LUKFLIXPRO — sessão e fotos de perfil */
(() => {
  const cfg = window.LK_CONFIG || {};
  const cores = ['#e60023', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#00838f'];
  const rostos = [
    '<circle cx="35" cy="40" r="6"/><circle cx="65" cy="40" r="6"/><path d="M30 63q20 18 40 0"/>',
    '<path d="M28 40h16M56 40h16"/><path d="M32 66q22 10 38-4"/>',
    '<circle cx="35" cy="40" r="6"/><path d="M57 40h16"/><path d="M30 62q20 22 40 0z"/>',
    '<circle cx="35" cy="40" r="9"/><circle cx="65" cy="40" r="9"/><circle cx="50" cy="70" r="7"/>',
    '<path d="M27 44q8-12 16 0M57 44q8-12 16 0M28 64q22 20 44 0"/>',
    '<path d="M24 34h22v13H24zM54 34h22v13H54zM46 39h8"/><path d="M36 68h28"/>'
  ];
  const avatar = i => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="12" fill="${cores[i] || cores[0]}"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round">${rostos[i] || rostos[0]}</g></svg>`);
  window.LK = { avatar, total: rostos.length, client: null };
  if (!cfg.url || !cfg.key || !window.supabase) return;

  const client = window.LK.client = window.supabase.createClient(cfg.url, cfg.key);
  // O servidor lê este cookie para saber se a pessoa tem conta
  const guardar = session => {
    const base = '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    document.cookie = session
      ? 'lk_token=' + session.access_token + base + '; Max-Age=3600'
      : 'lk_token=' + base + '; Max-Age=0';
  };
  const foto = session => {
    const link = document.getElementById('accountLink');
    if (!link) return;
    let img = link.querySelector('img');
    if (!session) { if (img) img.remove(); return; }
    if (!img) {
      img = document.createElement('img');
      img.alt = '';
      img.width = img.height = 28;
      img.style.cssText = 'vertical-align:middle;margin-right:6px;border-radius:5px';
      link.prepend(img);
    }
    img.src = avatar(Number(session.user.user_metadata?.avatar) || 0);
  };
  const aplicar = session => { guardar(session); foto(session); };
  window.LK.ready = client.auth.getSession().then(({ data }) => { aplicar(data.session); return data.session; });
  client.auth.onAuthStateChange((_evento, session) => aplicar(session));
})();
