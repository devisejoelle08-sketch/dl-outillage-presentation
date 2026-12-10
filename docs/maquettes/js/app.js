/* Application mobile : photo ou vidéo, description, prix heure/jour, bouton Publier. */
window.initApp = function (root) {
  const {esc, eur, ago} = DL;
  const log = [];
  let tab = 'produits', draft = null;
  root.innerHTML = `<div class="band"><div class="ap-band">
    <div class="ap-intro"><h1>L’application de l’agence</h1>
      <p>Au comptoir ou sur le parc : on photographie ou on filme la machine, on écrit deux lignes, on fixe le prix à l’heure et à la journée, puis <b>Publier</b>. La fiche part aussitôt sur le site et dans le dashboard.</p>
      <p class="mute small">Essayez : touchez le bouton rouge +, ajoutez une photo ou une vidéo depuis votre ordinateur, puis publiez. Ouvrez ensuite l’onglet Site.</p></div>
    <div class="phone"><div class="scr"><div class="isl"></div><div class="boot" aria-hidden="true"><div class="bl"></div><b>DL Outillage</b><span>Gestion du parc</span></div><div class="toast" role="status"></div>
      <div class="sbar"><span>9:41</span><span>5G ▮▮▮</span></div>
      <div class="atop"></div><div class="abody"></div>
      <nav class="tabs"><button data-t="produits">Mes produits</button><button class="add" data-t="ajout" aria-label="Ajouter un produit">+</button><button data-t="resa">Réservations</button></nav>
    </div></div>
    <aside class="sync-panel"><h3>Ce que voit le client</h3><p class="small mute">Aperçu en direct de la fiche telle qu’elle apparaîtra sur le site.</p><div class="mini"></div>
      <h3 style="margin-top:18px">Synchronisation</h3><ul class="log"></ul></aside>
  </div></div>`;
  const $ = s => root.querySelector(s);
  const top = $('.atop'), body = $('.abody'), toast = $('.toast');
  const appLogo = document.createElement('span'); appLogo.className = 'l3d'; appLogo.setAttribute('aria-hidden', 'true');
  top.appendChild(appLogo); if (window.mountLogo3D) mountLogo3D(appLogo, {mini: true, intro: false});
  const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 2600); };
  const addLog = m => { log.unshift({m, t: Date.now()}); renderLog(); };
  const renderLog = () => { $('.log').innerHTML = (log.length ? log : [{m: 'Site, application et dashboard à jour', t: Date.now()}]).slice(0, 6).map(l => `<li><span>${esc(l.m)}</span><span class="mute nowrap">${ago(l.t)}</span></li>`).join(''); };
  const mini = p => { $('.mini').innerHTML = p ? `<div class="ph">${DL.visual(p)}</div><div style="padding:12px 14px"><span class="small mute">${esc(p.cat)}</span><br><b>${esc(p.nom || 'Nom du produit')}</b><br><span class="nowrap">${DL.eurP(p.prixHeure, ' / h')}</span> · <span class="nowrap">${DL.eurP(p.prixJour, ' / jour')}</span></div>`
    : `<div style="padding:30px;text-align:center" class="mute small">Touchez un produit ou ajoutez-en un.</div>`; };

  function show(t, id) {
    tab = t;
    root.querySelectorAll('.tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.t === t));
    if (t === 'produits') {
      top.innerHTML = `<h3>Mes produits</h3><span class="small" style="color:#6b7179">${DL.published().length} en ligne</span>`; top.prepend(appLogo);
      const q = (show.q || '').toLowerCase();
      body.innerHTML = `<input type="search" class="aq" placeholder="Rechercher parmi ${DL.all().length} matériels" value="${esc(show.q || '')}" aria-label="Rechercher" style="margin-bottom:10px">` + DL.all().filter(p => p.nom.toLowerCase().includes(q)).slice(0, 40).map(p => `<div class="prow" data-id="${p.id}"><div class="th">${DL.visual(p)}</div><button style="all:unset;cursor:pointer" data-edit="${p.id}"><b>${esc(p.nom)}</b><span class="small" style="color:#6b7179">${p.prixHeure == null && p.prixJour == null ? 'Tarif à saisir' : `${DL.eurP(p.prixHeure, '/h')} · ${DL.eurP(p.prixJour, '/j')}`}<br>${p.statut === 'publie' ? 'En ligne' : 'Brouillon'} · ${ago(p.maj)}</span></button>
        <button class="sw" role="switch" aria-checked="${p.statut === 'publie'}" aria-label="Publié sur le site" data-sw="${p.id}"></button></div>`).join('');
      mini(null);
      const aq = body.querySelector('.aq'); aq.addEventListener('input', () => { show.q = aq.value; clearTimeout(show.tq); show.tq = setTimeout(() => { show('produits'); const n = body.querySelector('.aq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); });
    } else if (t === 'ajout') {
      const p = id ? DL.get(id) : null;
      draft = p ? {...p} : {id: 'p' + Date.now(), nom: '', cat: DL.CATS[0], art: 'pelle', prixJour: '', prixHeure: '', caution: '', desc: '', statut: 'brouillon', dispo: true};
      top.innerHTML = `<button class="btn sm ghost" data-back style="border:0">←</button><h3>${p ? 'Modifier' : 'Nouveau produit'}</h3>`;
      body.innerHTML = `<label class="cap-zone" for="capin"><span class="cz"></span></label>
        <input id="capin" type="file" accept="image/*,video/*" capture="environment" hidden>
        <p class="small" style="color:#6b7179;margin:8px 0 0">Pas de photo sous la main ? Choisissez une illustration :</p>
        <div class="pick">${['pelle', 'nacelle', 'compresseur', 'groupe', 'piqueur', 'betonniere', 'plaque', 'nettoyeur'].map(a => `<button type="button" data-art="${a}" aria-label="${a}">${DL.art(a)}</button>`).join('')}</div>
        <form><label for="f-nom">Nom du produit</label><input id="f-nom" name="nom" required placeholder="Ex. : Mini-pelle 1,8 t">
        <label for="f-cat">Catégorie</label><select id="f-cat" name="cat">${DL.CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select>
        <label for="f-desc">Description</label><textarea id="f-desc" name="desc" placeholder="Caractéristiques, accessoires fournis…"></textarea>
        <div class="row2"><div><label for="f-h">Prix à l’heure (€)</label><input id="f-h" name="prixHeure" type="number" min="0" step="0.5" inputmode="decimal" required></div>
        <div><label for="f-j">Prix à la journée (€)</label><input id="f-j" name="prixJour" type="number" min="0" step="1" inputmode="decimal" required></div></div>
        <label for="f-c">Caution (€)</label><input id="f-c" name="caution" type="number" min="0" inputmode="decimal">
        <div class="ab"><button type="button" class="btn" data-draft>Brouillon</button><button class="btn red">Publier</button></div></form>`;
      const f = body.querySelector('form');
      ['nom', 'cat', 'desc', 'prixHeure', 'prixJour', 'caution'].forEach(k => { f[k].value = draft[k] ?? ''; });
      const cz = () => { const m = DL.media[draft.id];
        body.querySelector('.cz').innerHTML = m || p || draft._pick ? `${DL.visual(draft)}<span class="re">${m?.type === 'video' ? '▶ Vidéo · ' : ''}Reprendre</span>` : `<span><span class="lens"><i></i></span>Prendre une photo ou filmer</span>`;
        body.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', !m && b.dataset.art === draft.art)); mini(draft); };
      cz();
      body.querySelector('#capin').addEventListener('change', e => { const file = e.target.files[0]; if (!file) return;
        DL.media[draft.id] = {url: URL.createObjectURL(file), type: file.type.startsWith('video') ? 'video' : 'image'}; cz(); say(file.type.startsWith('video') ? 'Vidéo ajoutée' : 'Photo ajoutée'); });
      body.querySelector('.pick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; delete DL.media[draft.id]; draft.art = b.dataset.art; draft._pick = true; cz(); });
      f.addEventListener('input', () => { ['nom', 'cat', 'desc', 'prixHeure', 'prixJour', 'caution'].forEach(k => draft[k] = f[k].value); mini(draft); });
      const save = statut => { ['prixHeure', 'prixJour', 'caution'].forEach(k => draft[k] = +draft[k] || 0); draft.statut = statut; const {_pick, ...clean} = draft; DL.upsert(clean); };
      f.addEventListener('submit', e => { e.preventDefault(); save('publie'); addLog(`Publié : ${draft.nom}`);
        top.innerHTML = `<h3>Publié</h3>`; top.prepend(appLogo);
        body.innerHTML = `<div class="done"><div class="ck">✓</div><h2>En ligne !</h2><p style="color:#6b7179">« ${esc(draft.nom)} » est visible sur le site et dans le dashboard.</p>
          <a class="btn red" href="#site" style="width:100%;margin-top:10px">Voir sur le site</a><button class="btn" style="width:100%;margin-top:8px;background:#fff" data-t2="ajout">Ajouter un autre produit</button></div>`; });
      body.querySelector('[data-draft]').onclick = () => { if (!f.nom.value) { f.nom.focus(); say('Donnez un nom au produit'); return; } save('brouillon'); addLog(`Brouillon : ${draft.nom}`); say('Brouillon enregistré, non visible sur le site'); show('produits'); };
    } else {
      top.innerHTML = `<h3>Réservations</h3>`; top.prepend(appLogo);
      const sample = [{client: 'Maçonnerie Lemaire', produit: 'Mini-pelleteuse 1,7 t', debut: 'Demain 8 h', duree: '2 jours'}, {client: 'M. Carpentier', produit: 'Bétonnières', debut: 'Vendredi', duree: '1 jour'}];
      const all = [...DL.demandes.map(d => ({...d, neuf: true})), ...sample];
      body.innerHTML = all.map(d => `<div class="prow" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(d.produit)}</b><span class="small" style="color:#6b7179">${esc(d.client)} · ${esc(d.debut)} · ${esc(d.duree)}</span></div>${d.neuf ? '<span class="chip bad">Nouveau</span>' : '<span class="chip ok">Confirmée</span>'}</div>`).join('')
        + `<p class="small" style="color:#6b7179">Les demandes faites sur le site arrivent ici et dans le dashboard. Réservations d’exemple.</p>`;
      mini(null);
    }
  }
  root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.t); });
  body.addEventListener('click', e => {
    const sw = e.target.closest('[data-sw]'); if (sw) { const p = DL.get(sw.dataset.sw), on = p.statut !== 'publie'; DL.setStatut(p.id, on ? 'publie' : 'brouillon'); addLog(`${on ? 'Mis en ligne' : 'Retiré du site'} : ${p.nom}`); say(on ? 'Publié sur le site' : 'Retiré du site'); show('produits'); return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { show('ajout', ed.dataset.edit); return; }
    if (e.target.closest('[data-t2]')) show('ajout');
  });
  top.addEventListener('click', e => { if (e.target.closest('[data-back]')) show('produits'); });
  DL.on(w => { if (w === 'demande') { addLog('Nouvelle demande depuis le site'); if (tab === 'resa') show('resa'); } else if (tab === 'produits') show('produits'); });
  renderLog(); show('produits');
  const boot = root.querySelector('.boot'); if (window.mountLogo3D) mountLogo3D(boot.querySelector('.bl'), {dist: 12});
  setTimeout(() => boot.classList.add('off'), 2600);
  boot.addEventListener('click', () => boot.classList.add('off'));
};
