/* Application mobile DL Outillage : parc, locations, ajout photo/vidéo, suivi. */
window.AppView = (() => {
  const {esc, eur, pic, CATS, ARTS, fd, ago, chip, today, addD, finLoc, toast, safeUrl} = DLU;
  const root = document.getElementById('appRoot');
  let tab = 'parc', q = '', cat = -1, sel = null, seg = 'demande', form = null, draft = {}, booted = false, logo = null, userId = sessionStorage.getItem('dl-app-user') || '';

  function boot() {
    root.innerHTML = `<div class="app-wrap"><aside class="app-side"><div class="kick">Application mobile</div><h1>DL Outillage dans la poche</h1>
      <p class="mute">Inventaire en temps réel, locations et retours, photos et vidéos du matériel, publication directe sur le site. Tout est enregistré dans la même base que le site et le dashboard.</p>
      <ul class="side-list"><li><b>Parc</b> quantités, loués, disponibles, fiche et tarifs</li><li><b>Locations</b> demandes du site, sorties, retours, facturation</li><li><b>＋</b> photo ou vidéo, description, prix, Publier</li><li><b>Suivi</b> occupation, chiffre d’affaires, retours</li></ul>
      <p class="small mute">Sur téléphone, ouvrez ce même lien : l’application passe en plein écran.</p></aside>
      <div class="phone"><div class="scr">
        <header class="ah"><button class="burg" aria-label="Ouvrir le menu" aria-expanded="false"><i></i><i></i><i></i></button><span class="l3d" aria-hidden="true"></span><div><b>DL Outillage</b><span class="uname"></span><span class="sync"></span></div></header>
        <div class="drw-bg" hidden></div><nav class="drw" aria-label="Menu de l’application" hidden><div class="drw-hd"><span class="drw-av"></span><div><b class="drw-nom"></b><span class="drw-role"></span></div></div>
          <div class="drw-sec">Application</div>
          <button data-m="parc">🏠 Parc et inventaire</button><button data-m="loc">📅 Locations et réservations</button><button data-m="add">📷 Ajouter un matériel (photo, vidéo)</button><button data-m="suivi">📊 Suivi et graphiques</button><button data-m="plus">👤 Mon compte et synchronisation</button>
          <div class="drw-sec">Autres outils</div>
          <a href="#accueil">🌐 Site internet</a><a href="#dashboard">🖥️ Dashboard de gestion</a><a href="#comptabilite">📒 Comptabilité</a><a href="#team">🔑 DL Outillage Team</a>
          <div class="drw-sec">Téléphone</div>
          <button data-m="guide">📖 Guide de démarrage</button><button data-m="relier">🔗 Relier au dashboard (code)</button><button data-m="ping">🔄 Tester la synchronisation</button>
          <p class="drw-sync small"></p>
          <button data-m="out" class="drw-out">⏻ Se déconnecter</button></nav>
        <div class="body" id="abody"></div>
        <nav class="tabs" aria-label="Navigation de l’application">
          <button data-t="parc"><svg viewBox="0 0 24 24"><path d="M3 9l9-5 9 5v10H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 19v-6h8v6" fill="none" stroke="currentColor" stroke-width="2"/></svg>Parc</button>
          <button data-t="loc"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="2"/></svg>Locations<i class="badge" hidden></i></button>
          <button data-t="add" class="plus" aria-label="Ajouter un matériel"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3"/></svg></button>
          <button data-t="suivi"><svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="2" fill="none"/></svg>Suivi</button>
          <button data-t="plus"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>Compte</button>
        </nav></div><div class="splash"><div class="st"></div><span class="wk">Bienvenue sur votre application</span><b>DL OUTILLAGE</b><span>Location · Vente · Dépannage</span></div><div class="guide" hidden></div></div></div>`;
    root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; sel = null; form = null; draw(); root.querySelector('#abody').scrollTop = 0; });
    const drw = root.querySelector('.drw'), bg = root.querySelector('.drw-bg'), bu = root.querySelector('.burg');
    const menu = o => { drw.hidden = bg.hidden = !o; drw.classList.toggle('on', o); bu.setAttribute('aria-expanded', o); };
    bu.addEventListener('click', () => menu(drw.hidden)); bg.addEventListener('click', () => menu(false));
    drw.addEventListener('click', e => {
      const b = e.target.closest('[data-m],a'); if (!b) return; menu(false); const m = b.dataset.m; if (!m) return;
      if (m === 'out') return DLT.logout();
      if (m === 'ping') return DLU.ping();
      if (m === 'guide') return guide(0);
      if (m === 'relier') return relier();
      if (false) { const c = (prompt('Code de liaison affiché par « Connecter mon téléphone » sur le dashboard :') || '').trim().toLowerCase(); if (!c) return; if (!/^[a-z0-9]{8,32}$/.test(c)) return toast('Code invalide'); localStorage.setItem('dl-salle', c); const u = new URL(location.href); u.searchParams.set('salle', c); location.replace(u.toString()); setTimeout(() => location.reload(), 50); return; }
      tab = m; sel = null; form = null; draw(); root.querySelector('#abody').scrollTop = 0;
    });
    root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit); root.addEventListener('change', onChange); root.addEventListener('input', onInput);
    if (window.mountLogo3D) { logo = mountLogo3D(root.querySelector('.ah .l3d'), {mini: true, intro: false}); const sp = root.querySelector('.splash .st'); mountLogo3D(sp, {dist: 10}); }
    setTimeout(() => { root.querySelector('.splash')?.classList.add('off'); if (!localStorage.getItem('dl-guide-vu')) guide(0); }, 3400);
    booted = true;
  }
  function relier() {
    const c = (prompt('Code de liaison affiché sur l’ordinateur (dashboard, bouton « Connecter mon téléphone ») :') || '').trim().toLowerCase(); if (!c) return;
    if (!/^[a-z0-9]{8,32}$/.test(c)) return toast('Code invalide');
    localStorage.setItem('dl-salle', c); const u = new URL(location.href); u.searchParams.set('salle', c); location.replace(u.toString()); setTimeout(() => location.reload(), 50);
  }
  let bip = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; });
  function guide(i) {
    const g = root.querySelector('.guide'), ios = /iPhone|iPad|iPod/.test(navigator.userAgent), r = DLS.relais?.(), u = DLT.me();
    const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const S = [
      ['👋', 'Bienvenue', `<p>Votre application DL Outillage regroupe le parc, les locations, les photos du matériel et le suivi, reliés en direct au site, au dashboard et à la comptabilité.</p><p>Ce guide vous accompagne en 3 étapes.</p>`],
      ['📲', 'Installer l’application', inst ? '<p class="ok">✓ L’application est déjà installée sur ce téléphone.</p>' : ios
        ? '<ol><li>Touchez le bouton <b>Partager</b> <span class="gk">⬆︎</span> en bas de Safari.</li><li>Choisissez <b>« Sur l’écran d’accueil »</b>.</li><li>Touchez <b>Ajouter</b> : l’icône DL Outillage apparaît sur l’écran d’accueil.</li></ol>'
        : `<ol><li>Touchez le menu <b>⋮</b> en haut à droite de Chrome.</li><li>Choisissez <b>« Installer l’application »</b> ou « Ajouter à l’écran d’accueil ».</li><li>Confirmez : l’icône DL Outillage apparaît sur l’écran d’accueil.</li></ol>${bip ? '<button class="btn red wide" data-g="inst">Installer maintenant</button>' : ''}`],
      ['🔗', 'Relier au dashboard', (r && r.appareils ? `<p class="ok">✓ Ce téléphone est relié au dashboard (${r.appareils + 1} appareils).</p>` : '') +
        `<ol><li>Sur l’ordinateur, ouvrez le <b>dashboard</b>.</li><li>Cliquez sur le bouton rouge <b>« 📱 Connecter mon téléphone »</b>.</li><li>Scannez le <b>QR code</b> avec l’appareil photo de ce téléphone et touchez le lien.</li></ol><p class="small mute">Pas d’appareil photo ? Saisissez le code de liaison affiché sous le QR code.</p><button class="btn wide" data-g="code">Saisir le code de liaison</button>`],
      ['✅', 'Vous êtes prêt', `<p>${u ? `Vous êtes connecté en tant que <b>${esc(u.nom)}</b>.` : 'Connectez-vous avec l’identifiant créé dans le dashboard (DL Outillage Team).'}</p><p>Le menu <b>☰</b> en haut à gauche donne accès à toutes les fonctions : parc, locations, ajout de matériel en photo, suivi, site, dashboard, comptabilité.</p><p>Essayez : ajoutez un matériel avec le bouton <b>＋</b>, il apparaît sur le site et le dashboard en quelques secondes.</p>`]];
    const [ic, t, body] = S[i];
    g.innerHTML = `<div class="gbox"><div class="gdots">${S.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="gic">${ic}</div><div class="gst">Étape ${i + 1} sur ${S.length}</div><h2>${t}</h2><div class="gbody">${body}</div>
      <div class="gnav">${i ? '<button class="btn ghost" data-g="prev">Précédent</button>' : '<button class="btn ghost" data-g="skip">Passer</button>'}<button class="btn red" data-g="${i < S.length - 1 ? 'next' : 'end'}">${i < S.length - 1 ? 'Suivant' : 'Commencer'}</button></div></div>`;
    g.hidden = false;
    g.onclick = async e => {
      const b = e.target.closest('[data-g]'); if (!b) return; const a = b.dataset.g;
      if (a === 'next') return guide(i + 1); if (a === 'prev') return guide(i - 1);
      if (a === 'skip' || a === 'end') { localStorage.setItem('dl-guide-vu', '1'); g.hidden = true; return; }
      if (a === 'code') return relier();
      if (a === 'inst' && bip) { bip.prompt(); try { await bip.userChoice; } catch (x) {} bip = null; guide(i); }
    };
  }
  const users = () => DLS.list('users').sort((a, b) => String(a.cree).localeCompare(String(b.cree)));
  function setWho() { const u = DLS.get('users', userId); DLS.setWho({nom: u ? u.nom : 'Application', src: 'app'}); }

  function header() {
    const s = root.querySelector('.sync'), st = DLS.st;
    s.className = 'sync ' + (st.synced ? 'on' : ''); s.textContent = st.mode === 'cloud' ? (st.synced ? 'Synchronisé en direct' : 'Connexion…') : st.mode === 'local' ? (DLS.relais?.() ? (DLS.relais().appareils ? 'Relié au dashboard · en direct' : 'En ligne · prêt à relier') : 'Local · onglets synchronisés') : 'Connexion…';
    const u = DLT.me(); userId = u ? u.id : '';
    root.querySelector('.uname').textContent = u ? u.nom : ''; root.querySelector('.drw-nom').textContent = u ? u.nom : '';
    root.querySelector('.drw-role').textContent = u ? [u.role, u.ag].filter(Boolean).join(' · ') : ''; root.querySelector('.drw-av').textContent = u ? (u.nom || '?').trim()[0].toUpperCase() : '';
    root.querySelector('.drw-sync').textContent = st.etat; setWho();
    const n = DLS.list('locations').filter(l => l.statut === 'demande').length, b = root.querySelector('.badge'); b.hidden = !n; b.textContent = n;
    root.querySelectorAll('.tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.t === tab));
  }

  /* ---------- écrans ---------- */
  function parc() {
    const all = DLS.items(true), x = all.filter(i => (cat < 0 || i.c === cat) && (!q || i.nom.toLowerCase().includes(q)));
    const u = all.reduce((s, i) => s + i.qte, 0), l = all.reduce((s, i) => s + i.loue, 0);
    return `<div class="kp3"><div><b>${u}</b><span>unités</span></div><div><b style="color:var(--warn)">${l}</b><span>louées</span></div><div><b style="color:var(--ok)">${u - l}</b><span>disponibles</span></div></div>
      <input type="search" class="as" placeholder="Rechercher dans le parc" value="${esc(q)}" aria-label="Rechercher">
      <div class="cats"><button data-cat="-1" ${cat < 0 ? 'aria-pressed="true"' : ''}>Tout</button>${CATS.map((c, k) => `<button data-cat="${k}" ${cat === k ? 'aria-pressed="true"' : ''}>${esc(c.split(' ')[0] === 'Groupes' ? 'Groupes' : c.split(/ et |,/)[0])}</button>`).join('')}</div>
      <p class="small mute" style="margin:6px 2px">${x.length} matériel${x.length > 1 ? 's' : ''}</p>
      <div class="rows">${x.slice(0, 60).map(i => `<button class="row" data-open="${esc(i.id)}"><span class="th">${pic(i)}</span><span class="tx"><b>${esc(i.nom)}</b><span class="small mute">${esc(CATS[i.c] || '')}${i.publie ? '' : ' · <em>non publié</em>'}</span>
        <span class="meter"><i style="width:${i.qte ? i.dispo / i.qte * 100 : 0}%"></i></span></span><span class="q ${i.dispo ? 'ok' : 'ko'}">${i.dispo}/${i.qte}<small>dispo</small></span></button>`).join('')}</div>${x.length > 60 ? '<p class="small mute center">Affinez la recherche pour voir les autres.</p>' : ''}`;
  }
  function fiche() {
    const i = DLS.item(sel); if (!i) { sel = null; return parc(); }
    const locs = DLS.list('locations').filter(l => l.mat === i.id && l.statut !== 'annulee').slice(0, 6);
    return `<button class="back" data-back>‹ Parc</button><div class="hero-ph">${safeUrl(i.video) ? `<video src="${esc(i.video)}" controls muted playsinline loop></video>` : pic(i, true)}</div>
      <h2>${esc(i.nom)}</h2><p class="small mute">${esc(CATS[i.c] || '')} · modifié ${ago(i.maj) || 'jamais'}${i.par ? ' par ' + esc(i.par) : ''}</p>
      <div class="kp3"><div><b>${i.qte}</b><span>en stock</span></div><div><b style="color:var(--warn)">${i.loue}</b><span>louées</span></div><div><b style="color:var(--ok)">${i.dispo}</b><span>à louer</span></div></div>
      <div class="card"><label>Quantité en stock</label><div class="step"><button data-qte="-1" aria-label="Retirer une unité">−</button><output>${i.qte}</output><button data-qte="1" aria-label="Ajouter une unité">+</button></div>
        <form class="prix" data-id="${esc(i.id)}"><div class="two"><div><label for="p-h">Prix heure € TTC</label><input id="p-h" type="number" min="0" step="0.5" value="${i.prixHeure ?? ''}" placeholder="—"></div><div><label for="p-j">Prix jour € TTC</label><input id="p-j" type="number" min="0" step="0.5" value="${i.prixJour ?? ''}" placeholder="Sur devis"></div></div>
        <button class="btn sm" style="margin-top:10px">Enregistrer les tarifs</button></form>
        <label class="sw"><input type="checkbox" data-pub ${i.publie ? 'checked' : ''}><span>Visible sur le site</span></label>
        <label class="btn sm ghost file">Photo ou vidéo<input type="file" accept="image/*,video/*" capture="environment" data-media="${esc(i.id)}" hidden></label></div>
      <button class="btn red wide" data-louer="${esc(i.id)}" ${i.dispo ? '' : 'disabled'}>${i.dispo ? 'Louer ce matériel' : 'Plus d’unité disponible'}</button>
      <h3>Locations</h3>${locs.length ? locs.map(locCard).join('') : '<p class="small mute">Aucune location pour ce matériel.</p>'}`;
  }
  const locCard = l => `<div class="lc"><div class="lt"><b>${esc(l.matNom)}</b>${chip(l.statut)}</div><span class="small">${esc(l.clientNom || '')}${l.tel ? ' · ' + esc(l.tel) : ''}</span>
    <span class="small mute">${l.qte > 1 ? l.qte + ' × ' : ''}${fd(l.debut)}${l.unite === 'heure' ? ` · ${l.jours} h` : ` → ${fd(finLoc(l))} (${l.jours} j)`} · ${l.montant != null ? eur(l.montant) : 'tarif à fixer'}${l.statut === 'en_cours' && finLoc(l) < today() ? ' · <b style="color:var(--red)">retour en retard</b>' : ''}</span>
    <span class="small mute">${DLU.SRC[l.src] || ''}${l.par ? ' · ' + esc(l.par) : ''} · ${ago(l.maj)}</span>
    <div class="acts">${{demande: `<button class="btn sm red" data-st="${l.id}:accept">Accepter</button><button class="btn sm ghost" data-st="${l.id}:annulee">Refuser</button>`,
      reservee: `<button class="btn sm red" data-st="${l.id}:en_cours">Sortie du matériel</button><button class="btn sm ghost" data-st="${l.id}:annulee">Annuler</button>`,
      en_cours: `<button class="btn sm red" data-st="${l.id}:rendue">Retour du matériel</button>`, rendue: `<button class="btn sm" data-fact="${l.id}">Facturer</button>`}[l.statut] || ''}</div></div>`;
  function locs() {
    if (form) return locForm();
    const all = DLS.list('locations'), segs = [['demande', 'Demandes'], ['reservee', 'Réservées'], ['en_cours', 'Sorties'], ['hist', 'Historique']];
    const f = all.filter(l => seg === 'hist' ? ['rendue', 'facturee', 'annulee'].includes(l.statut) : l.statut === seg);
    return `<button class="btn red wide" data-newloc>＋ Nouvelle location</button><div class="seg">${segs.map(([k, l]) => { const n = all.filter(x => k === 'hist' ? ['rendue', 'facturee', 'annulee'].includes(x.statut) : x.statut === k).length; return `<button data-seg="${k}" ${seg === k ? 'aria-pressed="true"' : ''}>${l}<small>${n}</small></button>`; }).join('')}</div>
      ${f.length ? f.slice(0, 40).map(locCard).join('') : `<p class="small mute center" style="padding:20px">${seg === 'demande' ? 'Aucune demande. Une réservation faite sur le site arrive ici instantanément.' : 'Rien ici pour l’instant.'}</p>`}`;
  }
  function locForm() {
    const it = DLS.items(true).filter(i => i.dispo > 0), i = DLS.item(form.mat) || it[0], cl = DLS.list('clients').sort((a, b) => a.nom.localeCompare(b.nom));
    const pu = form.unite === 'heure' ? i?.prixHeure : i?.prixJour;
    return `<button class="back" data-cancel>‹ Locations</button><h2>Nouvelle location</h2><form class="nl">
      <label for="l-f">Matériel</label><input id="l-f" type="search" placeholder="Filtrer la liste" value="${esc(form.f || '')}"><select id="l-m" required>${it.filter(x => !form.f || x.nom.toLowerCase().includes(form.f.toLowerCase()) || x.id === i?.id).map(x => `<option value="${esc(x.id)}" ${x.id === i?.id ? 'selected' : ''}>${esc(x.nom)} · ${x.dispo} dispo.</option>`).join('')}</select>
      <div class="two"><div><label for="l-q">Quantité</label><input id="l-q" type="number" min="1" max="${i?.dispo || 1}" value="${Math.min(form.qte || 1, i?.dispo || 1)}" required></div><div><label for="l-d">Début</label><input id="l-d" type="date" value="${form.debut || today()}" required></div></div>
      <div class="two"><div><label for="l-n">Durée</label><input id="l-n" type="number" min="1" value="${form.jours || 1}" required></div><div><label for="l-u">Unité</label><select id="l-u"><option value="jour" ${form.unite !== 'heure' ? 'selected' : ''}>jours</option><option value="heure" ${form.unite === 'heure' ? 'selected' : ''}>heures</option></select></div></div>
      <label for="l-c">Client</label><select id="l-c"><option value="">Nouveau client…</option>${cl.map(c => `<option value="${esc(c.id)}" ${c.id === form.client ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select>
      <div class="newc" ${form.client ? 'hidden' : ''}><div class="two"><div><label for="l-cn">Nom du client</label><input id="l-cn" value="${esc(form.cn || '')}"></div><div><label for="l-ct">Téléphone</label><input id="l-ct" type="tel" value="${esc(form.ct || '')}"></div></div></div>
      <label for="l-pu">Prix unitaire € TTC</label><input id="l-pu" type="number" min="0" step="0.5" value="${form.pu ?? pu ?? ''}" placeholder="Tarif à saisir">
      <p class="tot" aria-live="polite"></p><button class="btn red wide">Valider la location</button></form>`;
  }
  function add() {
    return `<h2>Ajouter un matériel</h2><p class="small mute" style="margin-top:-6px">Photo ou vidéo, description, prix : il apparaît sur le site dès que vous publiez.</p>
      <label class="cap ${draft.url ? 'has' : ''}">${draft.url ? (draft.kind === 'video' ? `<video src="${esc(draft.url)}" muted autoplay loop playsinline></video>` : `<img src="${esc(draft.url)}" alt="Aperçu">`) : `<span><svg viewBox="0 0 24 24" width="40" height="40"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg><b>Prendre une photo ou une vidéo</b><small>ou choisir dans la galerie</small></span>`}
        <input type="file" accept="image/*,video/*" capture="environment" data-draft hidden></label>${draft.busy ? '<p class="small mute">Envoi du fichier…</p>' : draft.warn ? `<p class="small" style="color:var(--warn)">${esc(draft.warn)}</p>` : ''}
      <form class="na"><label for="a-n">Nom du matériel</label><input id="a-n" required value="${esc(draft.nom || '')}" placeholder="ex. Mini-pelle Kubota U17">
      <label for="a-c">Catégorie</label><select id="a-c">${CATS.map((c, k) => `<option value="${k}" ${+draft.c === k ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <label for="a-d">Description</label><textarea id="a-d" rows="3" placeholder="Caractéristiques, usage, accessoires">${esc(draft.desc || '')}</textarea>
      <div class="two"><div><label for="a-h">Prix heure € TTC</label><input id="a-h" type="number" min="0" step="0.5" value="${draft.ph ?? ''}"></div><div><label for="a-j">Prix jour € TTC</label><input id="a-j" type="number" min="0" step="0.5" value="${draft.pj ?? ''}"></div></div>
      <label for="a-q">Quantité en stock</label><input id="a-q" type="number" min="1" value="${draft.qte || 1}">
      <button class="btn red wide" ${draft.busy ? 'disabled' : ''}>Publier sur le site</button><button class="btn ghost wide" type="button" data-brouillon>Enregistrer sans publier</button></form>`;
  }
  function suivi() {
    const s = DLU.stats();
    setTimeout(() => { const el = root.querySelector('#wk'); if (el) { const w = DLU.weeks(8); DLU.bars(el, w.lab, [{nom: 'Locations TTC', data: w.out, color: DLU.C[0]}], {eur: true, k: true, titre: 'Chiffre des locations par semaine'}); } });
    const top = new Map(); s.locs.filter(l => l.statut !== 'annulee' && l.statut !== 'demande').forEach(l => top.set(l.matNom, (top.get(l.matNom) || 0) + 1));
    return `<h2>Suivi</h2><div class="kg"><div><span>Taux d’occupation</span><b>${Math.round(s.taux)} %</b><small>${s.louees} unités sur ${s.unites}</small></div><div><span>Locations du mois</span><b>${eur(s.caMois)}</b><small>TTC, départs ce mois</small></div>
      <div><span>Sorties en cours</span><b>${s.actives.filter(l => l.statut === 'en_cours').length}</b><small>${s.actives.filter(l => l.statut === 'reservee').length} réservées</small></div><div><span>Retours</span><b style="color:${s.retard.length ? 'var(--red)' : 'inherit'}">${s.retard.length}</b><small>en retard · ${s.retoursJ.length} aujourd’hui</small></div></div>
      <div class="card"><h3>Locations par semaine <span class="small mute">€ TTC</span></h3><div class="fig" id="wk"></div></div>
      <div class="card"><h3>Occupation par catégorie <span class="small mute">louées / stock</span></h3>${DLU.hbars(s.parCat.filter(r => r[2]).map(([n, l, t]) => [n.split(/ et |,/)[0], l, t]))}</div>
      <div class="card"><h3>Les plus loués</h3>${[...top].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `<div class="li"><span>${esc(n)}</span><b>${v}</b></div>`).join('') || '<p class="small mute">Pas encore de location.</p>'}</div>`;
  }
  function plus() {
    const st = DLS.st, f = DLU.feed(10);
    return `<h2>Compte et synchronisation</h2><div class="card"><p><b>${esc(DLS.who().nom)}</b><br><span class="small mute">Connecté via DL Outillage Team. Menu ☰ en haut à gauche pour toutes les fonctions et la déconnexion.</span></p>
      <p class="small">${esc(st.etat)}</p><button class="btn sm" data-ping>Tester la synchronisation</button><p class="small pingout" aria-live="polite">${esc(DLU.P.txt)}</p></div>
      <div class="card"><h3>Les autres outils</h3><div class="acts"><a class="btn sm" href="#accueil">Voir le site</a><a class="btn sm" href="#dashboard">Dashboard</a><a class="btn sm ghost" href="#plateforme">Plateforme</a></div></div>
      <div class="card"><h3>Activité récente</h3>${f.map(a => `<div class="li"><span>${esc(a.txt)}<br><small class="mute">${esc(DLU.SRC[a.src] || a.src || '')}${a.par ? ' · ' + esc(a.par) : ''}</small></span><small class="mute">${ago(a.t)}</small></div>`).join('') || '<p class="small mute">Rien pour l’instant.</p>'}</div>`;
  }

  function draw() {
    if (!booted) return; header(); const b = root.querySelector('#abody'), y = b.scrollTop, a = document.activeElement, keepId = a && b.contains(a) ? a.id || a.className : null, pos = a?.selectionStart;
    b.innerHTML = {parc: () => sel ? fiche() : parc(), loc: locs, add, suivi, plus}[tab]();
    b.scrollTop = y; if (keepId) { const el = b.querySelector('#' + CSS.escape(keepId)) || b.querySelector('.' + String(keepId).split(' ')[0]); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
    if (tab === 'loc' && form) calc();
  }
  function calc() { const f = root.querySelector('.nl'); if (!f) return; const t = (+f['l-q'].value || 0) * (+f['l-n'].value || 0) * (+f['l-pu'].value || 0);
    f.querySelector('.tot').innerHTML = f['l-pu'].value ? `Total : <b>${eur(t)}</b> TTC` : 'Saisissez un prix pour calculer le total.'; }

  /* ---------- actions ---------- */
  async function run(p, ok) { try { await p; if (ok) toast(ok); } catch (e) { toast('Échec : ' + (e.message || e.code || e)); } }
  function onClick(e) {
    const t = e.target, g = s => t.closest(s);
    if (g('[data-open]')) { sel = g('[data-open]').dataset.open; draw(); root.querySelector('#abody').scrollTop = 0; return; }
    if (g('[data-back]')) { sel = null; draw(); return; }
    if (g('[data-cat]')) { cat = +g('[data-cat]').dataset.cat; draw(); return; }
    if (g('[data-seg]')) { seg = g('[data-seg]').dataset.seg; draw(); return; }
    if (g('[data-newloc]')) { form = {unite: 'jour'}; draw(); return; }
    if (g('[data-cancel]')) { form = null; draw(); return; }
    if (g('[data-louer]')) { form = {mat: g('[data-louer]').dataset.louer, unite: 'jour'}; tab = 'loc'; sel = null; draw(); return; }
    if (g('[data-qte]')) { const i = DLS.item(sel), n = Math.max(i.loue, i.qte + +g('[data-qte]').dataset.qte); if (n === i.qte) return toast(`${i.loue} unité(s) sont louées : impossible de descendre plus bas.`); run(DLS.patch('materiel', i.id, {qte: n}), `Stock : ${n}`); return; }
    if (g('[data-st]')) { const [id, s] = g('[data-st]').dataset.st.split(':'); setStatut(id, s); return; }
    if (g('[data-fact]')) { facturer(g('[data-fact]').dataset.fact); return; }
    if (g('[data-brouillon]')) { publier(false); return; }
    if (g('[data-ping]')) DLU.ping();
  }
  function onInput(e) { const t = e.target;
    if (t.classList.contains('as')) { q = t.value.trim().toLowerCase(); draw(); }
    if (t.id === 'l-f') { form.f = t.value; keepForm(); draw(); }
    if (t.closest('.nl') && t.id !== 'l-f') { keepForm(); calc(); }
    if (t.closest('.na')) { const f = t.closest('.na'); Object.assign(draft, {nom: f['a-n'].value, c: f['a-c'].value, desc: f['a-d'].value, ph: f['a-h'].value, pj: f['a-j'].value, qte: f['a-q'].value}); } }
  function keepForm() { const f = root.querySelector('.nl'); if (!f) return; Object.assign(form, {mat: f['l-m'].value, qte: +f['l-q'].value, debut: f['l-d'].value, jours: +f['l-n'].value, unite: f['l-u'].value, client: f['l-c'].value, cn: f['l-cn'].value, ct: f['l-ct'].value, pu: f['l-pu'].value === '' ? undefined : f['l-pu'].value}); }
  async function onChange(e) { const t = e.target;
    if (t.matches('[data-pub]')) { run(DLS.patch('materiel', sel, {publie: t.checked}), t.checked ? 'Visible sur le site' : 'Retiré du site'); return; }
    if (t.closest('.nl') && ['l-m', 'l-u', 'l-c'].includes(t.id)) { keepForm(); if (t.id !== 'l-c') form.pu = undefined; draw(); return; }
    if (t.matches('[data-media]') && t.files[0]) { const f = t.files[0]; toast('Envoi du fichier…'); try { const m = await DLS.media(f); const k = f.type.startsWith('video') ? 'video' : 'img';
      await DLS.patch('materiel', t.dataset.media, {[k]: m.url}); toast(m.partage ? (k === 'video' ? 'Vidéo en ligne' : 'Photo en ligne') : 'Vidéo visible sur cet appareil seulement'); } catch (er) { toast('Échec de l’envoi'); } return; }
    if (t.matches('[data-draft]') && t.files[0]) { const f = t.files[0]; draft.kind = f.type.startsWith('video') ? 'video' : 'image'; draft.url = URL.createObjectURL(f); draft.busy = true; draft.warn = ''; draw();
      try { const m = await DLS.media(f); draft.final = m.url; draft.warn = m.partage ? '' : 'Vidéo enregistrée sur cet appareil seulement : le stockage partagé n’est pas disponible ici.'; } catch (er) { draft.warn = 'Le fichier n’a pas pu être envoyé.'; }
      draft.busy = false; draw(); }
  }
  function onSubmit(e) { e.preventDefault(); const f = e.target;
    if (f.matches('.prix')) { const h = f['p-h'].value, j = f['p-j'].value; run(DLS.patch('materiel', f.dataset.id, {prixHeure: h === '' ? null : +h, prixJour: j === '' ? null : +j}), 'Tarifs enregistrés, site mis à jour'); }
    if (f.matches('.na')) publier(true);
    if (f.matches('.nl')) creerLoc(f);
  }
  async function publier(pub) {
    const f = root.querySelector('.na'); if (!f.reportValidity()) return; if (draft.busy) return toast('Patientez, le fichier est en cours d’envoi.');
    const c = +f['a-c'].value, data = {nom: f['a-n'].value.trim(), c, art: ARTS[c], desc: f['a-d'].value.trim(), prixHeure: f['a-h'].value === '' ? null : +f['a-h'].value, prixJour: f['a-j'].value === '' ? null : +f['a-j'].value, qte: Math.max(1, +f['a-q'].value || 1), publie: pub, specs: [], cree: DLS.now()};
    if (draft.final) data[draft.kind === 'video' ? 'video' : 'img'] = draft.final;
    const id = DLS.uid('app'); await run(DLS.put('materiel', id, data), pub ? 'Publié : visible sur le site' : 'Enregistré en brouillon');
    draft = {}; tab = 'parc'; sel = id; draw();
  }
  async function clientFor(f) {
    if (f['l-c'].value) return [f['l-c'].value, DLS.get('clients', f['l-c'].value)?.nom];
    const nom = f['l-cn'].value.trim(); if (!nom) throw new Error('Nom du client manquant');
    const ex = DLS.list('clients').find(c => c.nom.toLowerCase() === nom.toLowerCase()); if (ex) return [ex.id, ex.nom];
    const id = await DLS.add('clients', {nom, tel: f['l-ct'].value.trim(), type: 'Particulier', ville: ''}, 'cli'); return [id, nom];
  }
  async function creerLoc(f) {
    const i = DLS.item(f['l-m'].value), qte = +f['l-q'].value; if (!i) return; if (qte > i.dispo) return toast(`Seulement ${i.dispo} disponible(s).`);
    try { const [cid, cn] = await clientFor(f); const deb = f['l-d'].value, pu = f['l-pu'].value === '' ? null : +f['l-pu'].value, n = +f['l-n'].value;
      await DLS.add('locations', {mat: i.id, matNom: i.nom, client: cid, clientNom: cn, qte, debut: deb, jours: n, unite: f['l-u'].value, pu, montant: pu == null ? null : pu * n * qte, statut: deb > today() ? 'reservee' : 'en_cours', agence: 'Louvroil'}, 'loc');
      toast(deb > today() ? 'Réservation enregistrée' : 'Sortie enregistrée : stock mis à jour'); form = null; seg = deb > today() ? 'reservee' : 'en_cours'; draw();
    } catch (er) { toast(er.message); }
  }
  async function setStatut(id, s) {
    const l = DLS.get('locations', id); if (!l) return;
    if (s === 'accept') { const i = DLS.item(l.mat); if (i && i.dispo < (l.qte || 1)) return toast('Plus d’unité disponible pour cette demande.');
      let cid = l.client; if (!cid) { const ex = DLS.list('clients').find(c => c.nom.toLowerCase() === String(l.clientNom).toLowerCase()); cid = ex ? ex.id : await DLS.add('clients', {nom: l.clientNom, tel: l.tel || '', mail: l.mail || '', type: 'Particulier', ville: ''}, 'cli'); }
      s = l.debut > today() ? 'reservee' : 'en_cours'; return run(DLS.patch('locations', id, {statut: s, client: cid}), 'Demande acceptée'); }
    run(DLS.patch('locations', id, {statut: s, ...(s === 'rendue' ? {retour: today()} : {})}), {en_cours: 'Sortie enregistrée', rendue: 'Retour enregistré : matériel de nouveau disponible', annulee: 'Annulée'}[s]);
  }
  async function facturer(id) {
    const l = DLS.get('locations', id), n = nextNum('factures', 'F'); if (!l) return;
    const fid = await DLS.add('factures', {n, client: l.client, clientNom: l.clientNom, lignes: [{p: l.matNom, q: (+l.jours || 1) * (+l.qte || 1), u: l.unite || 'jour', pu: l.pu != null ? Math.round(l.pu / 1.2 * 100) / 100 : 0}], remise: 0, date: today(), statut: 'En attente', location: id}, 'fac');
    await run(DLS.patch('locations', id, {statut: 'facturee', facture: fid}), `Facture ${n} créée`); }
  function nextNum(c, p) { const y = new Date().getFullYear(), max = DLS.list(c).map(x => +String(x.n || '').split('-')[2] || 0).reduce((a, b) => Math.max(a, b), c === 'factures' ? 400 : 100); return `${p}-${y}-${max + 1}`; }

  return {show() { if (!DLT.me()) return; if (!booted) boot(); draw(); }, refresh() { if (!booted || root.hidden) return; const a = document.activeElement; if (a && a.closest && a.closest('#abody form')) { header(); return; } draw(); }, nextNum};
})();
