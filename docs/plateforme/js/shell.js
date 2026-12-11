/* Aiguillage : #plateforme (accueil), #app, #dashboard, tout le reste = le site. */
(() => {
  const {esc} = DLU;
  const roots = {hub: document.getElementById('hub'), site: document.getElementById('siteRoot'), app: document.getElementById('appRoot'), dash: document.getElementById('dashRoot'), compta: document.getElementById('comptaRoot'), team: document.getElementById('teamRoot')};
  let mode = null, hubLogo = false, gated = false;
  const ZONE = {app: 'app', dash: 'dash', compta: 'compta'};
  const modeOf = h => h === 'team' ? 'team' : h === 'app' ? 'app' : (h === 'dashboard' || h.startsWith('dashboard/')) ? 'dash' : h === 'comptabilite' ? 'compta' : (h === '' || h === 'plateforme') ? 'hub' : 'site';
  function hub() {
    const s = DLU.stats(), st = DLS.st;
    roots.hub.querySelector('.hub-live').innerHTML = `<div class="hub-cards">
      <a class="hc plate" href="#accueil"><span class="kick">01 · Site internet</span><h2>Le site public</h2><p class="mute">${s.it.filter(i => i.publie).length} matériels en ligne, disponibilités en direct, demandes de réservation.</p><span class="go">Ouvrir le site →</span></a>
      <a class="hc plate" href="#app"><span class="kick">02 · Application</span><h2>L’application mobile</h2><p class="mute">${s.unites} unités, ${s.louees} louées, ${s.dispo} à louer. Photo, vidéo, location, retour, suivi.</p><span class="go">Ouvrir l’application →</span></a>
      <a class="hc plate" href="#dashboard"><span class="kick">03 · Dashboard</span><h2>Le dashboard</h2><p class="mute">${s.demandes.length} demande(s) du site, ${DLS.list('factures').length} factures, ${DLS.list('users').length}/10 utilisateurs.</p><span class="go">Ouvrir le dashboard →</span></a>
      <a class="hc plate tm-hc" href="#team"><span class="kick">00 · DL Outillage Team</span><h2>Accès de l’équipe</h2><p class="mute">Identifiants et mots de passe pour l’application, le dashboard et la comptabilité. Le site reste public.</p><span class="go">Ouvrir DL Outillage Team →</span></a>
      <a class="hc plate" href="#comptabilite"><span class="kick">04 · Comptabilité</span><h2>La comptabilité</h2><p class="mute">${ComptaView.pieces().length} pièces passées en écritures, locations et achats inclus automatiquement. Export FEC et CSV.</p><span class="go">Ouvrir la comptabilité →</span></a></div>
      <div class="hub-sync plate"><div><i class="dot ${st.synced ? 'on' : ''}"></i><b>${esc(st.etat)}</b></div><button class="btn sm" data-hping>Tester la synchronisation</button><span class="small hp" aria-live="polite">${esc(DLU.P.txt)}</span></div>`;
  }
  function go() {
    const h = location.hash.slice(1); let m = modeOf(h);
    if (m === 'hub' && matchMedia('(max-width: 860px)').matches) { location.replace('#app'); return; } // téléphone : directement l’application
    gated = false; if (ZONE[m] && !DLT.gate(ZONE[m], '#' + h)) { m = 'team'; gated = true; }
    Object.entries(roots).forEach(([k, el]) => { el.hidden = k !== m; });
    document.body.dataset.mode = m;
    document.querySelectorAll('.dock a').forEach(a => a.toggleAttribute('aria-current', modeOf(a.getAttribute('href').slice(1)) === (gated ? modeOf(h) : m)));
    if (m !== mode) scrollTo(0, 0);
    mode = m;
    if (m === 'hub') { if (!hubLogo && window.mountLogo3D) { hubLogo = true; mountLogo3D(roots.hub.querySelector('.hub-3d'), {dist: 11}); } document.title = 'Plateforme DL Outillage · site, application, dashboard'; hub(); }
    if (m === 'site') SiteView.show();
    if (m === 'app') { document.title = 'Application · DL Outillage'; AppView.show(); }
    if (m === 'dash') { document.title = 'Dashboard · DL Outillage'; DashView.show(); }
    if (m === 'team') DLT.show();
    if (m === 'compta') { document.title = 'Comptabilité · DL Outillage'; ComptaView.show(); }
  }
  addEventListener('hashchange', go);
  DLS.on(() => {
    const st = DLS.st, d = document.querySelector('.dock .dot'); d.classList.toggle('on', !!st.synced); d.title = st.etat;
    if (st.recu && Date.now() - st.recu < 1500) { const p = document.querySelector('.dock .pulse'); p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); }
    if (gated || (ZONE[mode] && !DLT.allowed(ZONE[mode]))) { const h = location.hash.slice(1); if (!gated || DLT.allowed(ZONE[modeOf(h)])) return go(); }
    if (mode === 'team') DLT.refresh();
    if (mode === 'hub') hub(); if (mode === 'site') SiteView.refresh(); if (mode === 'app') AppView.refresh(); if (mode === 'dash') DashView.refresh(); if (mode === 'compta') ComptaView.refresh();
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-hping]')) DLU.ping(); });
  document.addEventListener('dl-ping', () => { if (mode === 'hub') hub(); if (mode === 'app') AppView.refresh(); if (mode === 'dash') DashView.refresh(); });
  go();
})();
