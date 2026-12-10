/* Site public : lit le catalogue partagé et se met à jour dès qu'un produit est publié. */
window.flatLogo = () => `<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="#9aa3ad">${Array.from({length:16},(_,i)=>`<rect x="29" y="1" width="6" height="8" rx="1" transform="rotate(${i*22.5} 32 32)"/>`).join('')}</g><circle cx="32" cy="32" r="25" fill="#9aa3ad"/><circle cx="32" cy="32" r="21.5" fill="#d7261e"/><text x="32" y="40" text-anchor="middle" font-family="Archivo,Arial Black,sans-serif" font-weight="900" font-size="22" fill="#fff">DL</text></svg>`;

window.initSite = function (root) {
  const {esc, eur, ago} = DL;
  let cat = 'Tout', unit = 'jour', q = '';
  root.innerHTML = `
  <header class="st-head"><a class="st-logo" href="#site"><span class="l3d" aria-hidden="true"></span><span>DL OUTILLAGE<br><small class="mute" style="font-weight:500;font-stretch:100%">Location · Vente · Dépannage</small></span></a>
    <nav><a href="#cat-ancre">Location</a><a href="#svc-ancre">Services</a><a href="#ag-ancre">Nos agences</a><a href="#dashboard">Espace pro</a></nav></header>
  <section class="hero" aria-label="Vidéo de présentation">
    <div class="reel"></div><canvas class="fx"></canvas><div class="grain"></div><div class="shade"></div>
    <div class="copy"><h1>Le bon matériel, prêt ce matin.</h1>
      <p>Mini-pelles, nacelles, compresseurs, outillage : louez à l’heure ou à la journée auprès de nos agences de Louvroil et Fourmies.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><a class="btn red" href="#cat-ancre">Voir le matériel disponible</a><a class="btn ghost" style="color:#fff;border-color:#ffffff55" href="#ag-ancre">Nous trouver</a></div></div>
    <div class="ctl"><button class="pp" aria-label="Pause">❚❚</button><div class="bar"><i></i></div><span class="cap"></span></div>
  </section>
  <section class="band" id="cat-ancre"><div class="wrap">
    <h2>Matériel à louer</h2>
    <div class="tools"><input type="search" placeholder="Rechercher une machine…" aria-label="Rechercher">
      <div class="seg" role="group" aria-label="Unité de prix"><button data-u="heure">À l’heure</button><button data-u="jour">À la journée</button></div>
      <span class="small mute sync"></span></div>
    <div class="cat-bar"></div><p class="count small mute" style="margin:-8px 0 12px"></p><div class="grid"></div>
    <button class="btn more" style="margin:18px auto 0;display:flex" hidden></button>
    <p class="small mute" style="margin-top:14px">Matériel et photos repris de location-dl.fr. Les tarifs non publiés sur ce site sont affichés « Sur devis ».</p></div></section>
  <section class="band brand3d"><div class="wrap b3"><div class="l3big" aria-label="Logo DL Outillage en 3D"></div><div><h2>Depuis Louvroil, le matériel des pros et des particuliers</h2><p class="mute">Location, vente, dépannage et livraison. Deux agences, Louvroil et Fourmies.</p><a class="btn red" href="#ag-ancre">Nos agences</a></div></div></section>
  <section class="band" style="background:#0d0e10;color:#eceae6"><div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap"><h2>En action sur les chantiers</h2>
    <div style="display:flex;gap:8px"><button class="btn sm prev" aria-label="Précédent" style="background:#24272b;color:#fff;border-color:#333">←</button><button class="btn sm next" aria-label="Suivant" style="background:#24272b;color:#fff;border-color:#333">→</button></div></div>
    <p style="color:#a2a9b1;max-width:60ch">Chaque vidéo filmée avec l’application apparaît ici automatiquement.</p>
    <div class="action" tabindex="0"></div></div></section>
  <section class="band" id="svc-ancre"><div class="wrap"><h2>Nos services</h2><div class="svc">
    <div><h3>Location</h3><p class="mute">À l’heure, à la journée ou au long cours, pour professionnels et particuliers.</p></div>
    <div><h3>Vente</h3><p class="mute">Outillage, consommables et machines neuves.</p></div>
    <div><h3>Dépannage</h3><p class="mute">Atelier de réparation et d’entretien de votre matériel.</p></div>
    <div><h3>Livraison</h3><p class="mute">Livraison et reprise sur chantier.</p></div></div></div></section>
  <section class="band" id="ag-ancre" style="padding-top:0"><div class="wrap"><h2>Nos agences</h2><div class="ag">
    <article><h3>Louvroil</h3><p>246 Route d’Avesnes, 59720 Louvroil<br><b class="nowrap">03 27 65 04 86</b></p><p class="mute">Lundi au vendredi : 8 h – 12 h et 13 h 30 – 18 h</p></article>
    <article><h3>Fourmies</h3><p>ZI La Marlière, rue Marceau Batteux, 59610 Fourmies<br><b class="nowrap">03 27 62 37 51</b></p><p class="mute">Lundi au vendredi : 8 h – 12 h et 14 h – 18 h</p></article></div></div></section>
  <footer class="band st-foot"><div class="wrap" style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap"><span>© DL Outillage · Location, vente et dépannage de matériel</span><span>Mentions légales · Confidentialité</span></div></footer>
  <dialog class="pdlg"></dialog>`;
  const $ = s => root.querySelector(s);
  const grid = $('.grid'), catBar = $('.cat-bar'), dlg = $('.pdlg');

  const price = p => { const v = unit === 'jour' ? p.prixJour : p.prixHeure; return v == null ? `Sur devis` : `${eur(v)}<small class="mute"> / ${unit === 'jour' ? 'jour' : 'heure'}</small>`; };
  let shown = 24;
  const render = () => {
    const pub = DL.published();
    const cats = ['Tout', ...DL.CATS.filter(c => pub.some(p => p.cat === c))];
    if (!cats.includes(cat)) cat = 'Tout';
    catBar.innerHTML = cats.map(c => `<button aria-pressed="${c === cat}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
    root.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.u === unit));
    const list = pub.filter(p => (cat === 'Tout' || p.cat === cat) && (p.nom + ' ' + p.desc).toLowerCase().includes(q));
    $('.more').hidden = list.length <= shown; $('.more').textContent = `Afficher plus (${list.length - shown} autres)`;
    $('.count').textContent = `${list.length} matériel${list.length > 1 ? 's' : ''}`;
    grid.innerHTML = list.length ? list.slice(0, shown).map(p => `<button class="card" data-id="${p.id}"><div class="ph still">${DL.visual(p)}<span class="chip ${p.dispo ? 'ok' : 'warn'}">${p.dispo ? 'Disponible' : 'Loué en ce moment'}</span>${DL.media[p.id]?.type === 'video' ? '<span class="play">▶ Vidéo</span>' : ''}</div>
      <div class="bd"><span class="small mute">${esc(p.cat)}</span><h3 style="margin:0">${esc(p.nom)}</h3><div class="pr"><b>${price(p)}</b><span class="small mute nowrap">${ago(p.maj)}</span></div></div></button>`).join('')
      : `<div class="empty">Aucune machine ne correspond. <button class="btn sm" data-clear>Tout afficher</button></div>`;
    const last = Math.max(...pub.map(p => p.maj));
    $('.sync').textContent = `Catalogue synchronisé avec l’application, dernière publication ${ago(last)}`;
    $('.action').innerHTML = pub.map(p => `<article><div class="ph">${DL.visual(p)}</div><div class="bd"><b>${esc(p.nom)}</b> <span style="color:#a2a9b1">· ${esc(p.cat)}</span></div></article>`).join('');
    buildHero();
  };
  grid.addEventListener('mouseover', e => { const ph = e.target.closest('.card')?.querySelector('.ph'); grid.querySelectorAll('.ph').forEach(x => x.classList.toggle('still', x !== ph)); });
  grid.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { cat = 'Tout'; q = ''; $('input[type=search]').value = ''; render(); return; } const c = e.target.closest('.card'); if (c) open(c.dataset.id); });
  catBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; shown = 24; render(); } });
  $('.more').onclick = () => { shown += 48; render(); };
  root.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { unit = b.dataset.u; render(); } });
  $('input[type=search]').addEventListener('input', e => { q = e.target.value.toLowerCase(); render(); });
  root.addEventListener('click', e => { const a = e.target.closest('a[href$="-ancre"]'); if (a) { e.preventDefault(); root.querySelector('#' + a.getAttribute('href').slice(1))?.scrollIntoView({behavior: 'smooth'}); } });
  const act = $('.action');
  $('.prev').onclick = () => act.scrollBy({left: -act.clientWidth * .8, behavior: 'smooth'});
  $('.next').onclick = () => act.scrollBy({left: act.clientWidth * .8, behavior: 'smooth'});
  act.addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('.next').click(); if (e.key === 'ArrowLeft') $('.prev').click(); });

  function open(id) {
    const p = DL.get(id); if (!p) return;
    dlg.innerHTML = `<div class="pd" style="position:relative"><div class="ph">${DL.visual(p)}</div><div class="bd"><span class="small mute">${esc(p.cat)}</span><h2>${esc(p.nom)}</h2>
      <p>${esc(p.desc)}</p><p><b class="nowrap">${DL.eurP(p.prixHeure, ' / heure')}</b> · <b class="nowrap">${DL.eurP(p.prixJour, ' / jour')}</b><br><span class="small mute">${p.caution != null ? `Caution ${eur(p.caution)} · ` : ''}prix TTC · <a href="${esc(p.url || '#')}">fiche actuelle sur location-dl.fr</a></span></p>
      <form><div class="row2"><div><label for="rd">Début</label><input id="rd" type="date" required></div><div><label for="rn">Durée</label><div class="row2"><input id="rn" type="number" min="1" value="1" required><select id="ru"><option value="jour">jour(s)</option><option value="heure">heure(s)</option></select></div></div></div>
      <div class="row2"><div><label for="rnm">Nom</label><input id="rnm" required autocomplete="name"></div><div><label for="rtel">Téléphone</label><input id="rtel" type="tel" required autocomplete="tel"></div></div>
      <div class="est" aria-live="polite"></div><button class="btn red" style="width:100%;margin-top:12px">Demander la réservation</button></form></div>
      <button class="x" aria-label="Fermer">×</button></div>`;
    const f = dlg.querySelector('form'), est = dlg.querySelector('.est');
    const d = new Date(); dlg.querySelector('#rd').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const calc = () => { const n = +f.rn.value || 0, u = f.ru.value, pu = u === 'jour' ? p.prixJour : p.prixHeure; est.innerHTML = pu == null ? `Tarif sur demande : l’agence vous rappelle avec un devis.` : `Estimation : <b>${eur(n * pu)}</b> pour ${n} ${u}${n > 1 ? 's' : ''}`; };
    f.addEventListener('input', calc); calc();
    f.addEventListener('submit', e => { e.preventDefault(); DL.addDemande({produit: p.nom, client: f.rnm.value, tel: f.rtel.value, debut: f.rd.value.split('-').reverse().join('/'), duree: `${f.rn.value} ${f.ru.value}(s)`});
      f.outerHTML = `<div class="est"><b>Demande transmise à l’agence.</b><br>Elle apparaît dans le dashboard, rubrique Clients. (Maquette : aucun message n’est réellement envoyé.)</div>`; });
    dlg.querySelector('.x').onclick = () => dlg.close();
    dlg.showModal();
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* Héros vidéo : montage en boucle, ou la dernière vidéo publiée depuis l'application */
  const reel = $('.reel'), bar = $('.bar i'), cap = $('.cap');
  let shots = [], idx = 0, t = 0, playing = true, heroKey = '';
  function buildHero() {
    const pub = DL.published(), vid = pub.find(p => DL.media[p.id]?.type === 'video');
    const heroIds = ['Mini-pelleteuses', 'Camion nacelle', 'Nacelle tractable', 'Tracteur agricole'];
    const heroList = heroIds.map(n => pub.find(p => p.nom.startsWith(n))).filter(Boolean);
    const key = vid ? 'v' + vid.id : heroList.map(p => p.id).join();
    if (key === heroKey) return; heroKey = key;
    if (vid) { reel.innerHTML = `<video class="real" src="${DL.media[vid.id].url}" muted loop playsinline autoplay></video>`; shots = [{nom: vid.nom}]; }
    else {
      const glows = ['#5a1a14', '#14304f', '#4a3510', '#2e2552'];
      shots = heroList.length ? heroList : pub.slice(0, 4);
      reel.innerHTML = shots.map((p, i) => `<div class="shot${i === 0 ? ' on' : ''}" style="--glow:${glows[i % 4]}"><div class="bg"></div>${p.img ? `<img class="real photo" src="${esc(p.img.replace(/-\d+x\d+(\.\w+)$/, '$1'))}" data-art="${p.art}" alt="">` : ''}<div class="m">${DL.art(p.art)}</div></div>`).join('');
    }
    idx = 0; t = 0;
  }
  $('.pp').onclick = e => { playing = !playing; e.currentTarget.textContent = playing ? '❚❚' : '▶'; e.currentTarget.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    reel.querySelectorAll('video').forEach(v => playing ? v.play().catch(() => {}) : v.pause()); reel.classList.toggle('still', !playing); };

  // Étincelles et poussière dans la lumière
  const cv = $('canvas.fx'), cx = cv.getContext('2d'); let parts = [];
  const fit = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }; const roH = new ResizeObserver(fit); roH.observe(cv);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now();
  const tick = now => {
    const dt = Math.min(64, now - last); last = now;
    if (playing && root.classList.contains('on')) {
      t += dt;
      if (shots.length > 1 && t > 6500) { t = 0; idx = (idx + 1) % shots.length; reel.querySelectorAll('.shot').forEach((s, i) => s.classList.toggle('on', i === idx)); }
      bar.style.width = (shots.length > 1 ? t / 6500 * 100 : 100) + '%';
      cap.textContent = shots[idx] ? `Plan ${idx + 1}/${shots.length} · ${shots[idx].nom}` : '';
      if (!reduce) {
        const W = cv.width, H = cv.height;
        for (let i = 0; i < 4; i++) parts.push({x: W * .72 + Math.random() * 30, y: H * .55, vx: (Math.random() - .3) * 7, vy: -Math.random() * 7 - 1, l: 40 + Math.random() * 40, s: Math.random() < .8});
        if (Math.random() < .3) parts.push({x: Math.random() * W, y: Math.random() * H, vx: .2, vy: -.1, l: 300, s: false, d: true});
        cx.clearRect(0, 0, W, H);
        const g = cx.createRadialGradient(W * .72, H * .55, 0, W * .72, H * .55, H * .5); g.addColorStop(0, `rgba(255,150,80,${.12 + Math.random() * .06})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        cx.fillStyle = g; cx.fillRect(0, 0, W, H);
        parts = parts.filter(p => p.l-- > 0);
        for (const p of parts) {
          p.x += p.vx; p.y += p.vy; if (!p.d) p.vy += .18;
          if (p.d) { cx.fillStyle = 'rgba(255,240,220,.18)'; cx.fillRect(p.x, p.y, 2, 2); }
          else { cx.strokeStyle = `rgba(255,${150 + Math.random() * 80 | 0},70,${p.l / 80})`; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); cx.stroke(); }
        }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  DL.on(render); render();
  if (window.mountLogo3D) { mountLogo3D(root.querySelector('.l3d'), {mini: true, intro: false}); mountLogo3D(root.querySelector('.l3big'), {dist: 12}); }
  return {render};
};
