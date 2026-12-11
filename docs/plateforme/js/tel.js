/* « Connecter mon téléphone » : fenêtre avec QR code, depuis le site et le dashboard. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function lien() {
    const r = window.DLS && DLS.relais && DLS.relais();
    let s = r && r.salle; if (!s) { try { s = localStorage.getItem('dl-salle'); } catch (e) {} }
    return location.origin + location.pathname + (s ? '?salle=' + s : '') + '#app';
  }
  function ouvrir() {
    const url = lien(), code = (url.match(/salle=([a-z0-9]+)/) || [])[1] || ''; let qr = '';
    if (window.qrcode) { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({cellSize: 6, margin: 3, scalable: true}); }
    let d = document.getElementById('telModal'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'telModal'; d.className = 'tel-modal'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Connecter mon téléphone');
    d.innerHTML = `<div class="tel-box"><button class="tel-x" aria-label="Fermer">✕</button>
      <h2>Connecter mon téléphone</h2>
      <p>Scannez ce code avec l’appareil photo du téléphone (iPhone ou Android). L’application DL Outillage s’ouvre, déjà reliée au site, au dashboard et à la comptabilité.</p>
      <div class="tel-qr">${qr}</div>${code ? `<p style="text-align:center">Code de liaison : <b style="font-size:20px;letter-spacing:2px">${esc(code)}</b></p>` : ''}
      <ol><li><b>Scannez</b> le code et touchez le lien.</li>
      <li><b>Installez l’application</b> : iPhone, bouton Partager puis « Sur l’écran d’accueil » ; Android, menu ⋮ puis « Installer l’application ».</li>
      <li><b>Testez</b> : publiez un matériel ou saisissez une location sur le téléphone, il apparaît ici en quelques secondes.</li></ol>
      <div class="tel-acts"><button class="btn" data-telcopy>Copier le lien</button><a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">Ouvrir sur cet appareil</a></div></div>`;
    document.body.appendChild(d);
    const fermer = () => d.remove();
    d.addEventListener('click', async e => {
      if (e.target === d || e.target.closest('.tel-x')) return fermer();
      if (e.target.closest('[data-telcopy]')) { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Lien copié ✓'; } catch (x) { prompt('Lien à ouvrir sur le téléphone', url); } }
    });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { fermer(); document.removeEventListener('keydown', k); } });
    d.querySelector('.tel-x').focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-tel]'); if (b) { e.preventDefault(); ouvrir(); } });
  window.DLTel = {ouvrir, lien};
})();
