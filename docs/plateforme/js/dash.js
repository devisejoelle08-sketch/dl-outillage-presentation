/* Dashboard bureau : présentation, connexion, gestion. Tout est lu et écrit dans la base partagée. */
window.DashView = (() => {
  const {esc, eur, num, pic, CATS, fd, ago, chip, today, finLoc, toast, tot, MOIS, C} = DLU;
  const root = document.getElementById('dashRoot');
  const MAX = 10;
  let me = null, sec = 'apercu', selDoc = null, selC = null, segL = 'actives', qInv = '', catInv = -1, booted = false;
  const SECS = [['apercu', 'Vue d’ensemble'], ['mobile', '📱 Connecter mon téléphone'], ['inventaire', 'Inventaire'], ['locations', 'Locations'], ['clients', 'Clients'], ['devis', 'Devis'], ['factures', 'Factures'], ['finances', 'Résultats et marges'], ['achats', 'Achats et investissements'], ['users', 'Utilisateurs'], ['sync', 'Synchronisation']];

  function splash() {
    root.innerHTML = `<section class="ds-splash"><div class="stage"></div><div class="side"><div class="kick">Espace de gestion</div><h1>DL Outillage<br>pilotage</h1>
      <ul class="side-list"><li>Inventaire, quantités louées et disponibles</li><li>Locations, clients, devis et factures</li><li>Résultats, marges, achats et investissements</li><li>Synchronisé en direct avec l’application et le site</li><li>Jusqu’à 10 utilisateurs, depuis n’importe quel ordinateur</li></ul>
      <form class="login plate" autocomplete="off"><h2>Connexion</h2><label for="lg-id">Identifiant</label><input id="lg-id" required autocomplete="username" placeholder="ex. david">
        <label for="lg-pw">Mot de passe</label><input id="lg-pw" type="password" required autocomplete="current-password"><p class="err" aria-live="polite"></p>
        <button class="btn red" style="width:100%">Se connecter</button><p class="small mute" style="margin:12px 0 0">Version de test : l’identifiant doit exister dans les utilisateurs (david, comptoir.louvroil, comptoir.fourmies, atelier) ; le mot de passe n’est pas vérifié.</p></form></div></section>`;
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.stage'), {dist: 11});
    root.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const id = root.querySelector('#lg-id').value.trim().toLowerCase(), err = root.querySelector('.err');
      if (root.querySelector('#lg-pw').value.length < 4) { err.textContent = 'Mot de passe trop court (4 caractères minimum).'; return; }
      const us = DLS.list('users'); const u = us.find(x => String(x.ident).toLowerCase() === id);
      if (!u && us.length) { err.textContent = DLS.st.synced ? 'Identifiant inconnu.' : 'Base en cours de connexion, réessayez dans un instant.'; return; }
      me = u ? {id: u.id, nom: u.nom, role: u.role} : {id: '', nom: id, role: 'Administrateur'}; sessionStorage.setItem('dl-dash-me', JSON.stringify(me)); shell(); });
  }
  function shell() {
    root.innerHTML = `<div class="ds"><aside><div class="brand"><span class="l3d" aria-hidden="true"></span><span>DL Outillage<small>Gestion</small></span></div><button class="tel-btn" data-tel>📱 Connecter mon téléphone</button><nav></nav>
      <div class="me"><span class="sync"></span>${esc(me.nom)} · ${esc(me.role)}<a href="#comptabilite" style="display:block;padding:6px 0;color:var(--ink)">Ouvrir la comptabilité</a><button class="lo">Se déconnecter</button></div></aside><main id="dmain"></main></div>`;
    root.querySelector('.lo').onclick = () => { me = null; booted = false; DLT.logout(); };
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.brand .l3d'), {mini: true, intro: false});
    root.querySelector('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sec = b.dataset.s; selDoc = null; draw(); root.querySelector('#dmain').scrollTop = 0; scrollTo(0, 0); } });
    draw();
  }
  function navDraw() {
    const L = DLS.list('locations'), n = {inventaire: DLS.items(true).length, locations: L.filter(l => l.statut === 'demande').length || null, devis: DLS.list('devis').filter(d => d.statut === 'En attente').length, factures: DLS.list('factures').filter(f => f.statut !== 'Payée').length, users: `${DLS.list('users').length}/${MAX}`};
    root.querySelector('nav').innerHTML = SECS.map(([k, l]) => `<button data-s="${k}" ${k === sec ? 'aria-current="page"' : ''}>${l}${n[k] ? `<span class="n ${k === 'locations' ? 'hot' : ''}">${n[k]}</span>` : ''}</button>`).join('');
    const s = root.querySelector('.sync'); s.className = 'sync ' + (DLS.st.synced ? 'on' : ''); s.title = DLS.st.etat;
    DLS.setWho({nom: me.nom, src: 'dashboard'});
  }
  const head = (t, extra = '') => `<div class="hd"><div><h1>${t}</h1><span class="small mute"><i class="dot ${DLS.st.synced ? 'on' : ''}"></i>${esc(DLS.st.etat)}</span></div>${extra}</div>`;

  /* ---------- rubriques ---------- */
  const R = {};
  R.apercu = m => {
    const s = DLU.stats(), mo = DLU.months(), M = new Date().getMonth(), fa = DLS.list('factures'), imp = fa.filter(f => f.statut !== 'Payée').reduce((a, f) => a + tot(f).ttc, 0), msgs = DLS.list('messages').filter(x => !x.test && !x.lu);
    m.innerHTML = head(`Bonjour ${esc(me.nom)}`) + `<div class="kpis">
      <div class="kpi"><span>Taux d’occupation</span><b>${Math.round(s.taux)} %</b><small>${s.louees} unités louées sur ${s.unites}</small></div>
      <div class="kpi"><span>CA HT ${MOIS[M]}</span><b>${eur(mo.ca[M])}</b><small>factures du mois</small></div>
      <div class="kpi"><span>Locations du mois</span><b>${eur(s.caMois)}</b><small>TTC, départs ce mois</small></div>
      <div class="kpi ${s.demandes.length ? 'hot' : ''}"><span>Demandes du site</span><b>${s.demandes.length}</b><small>${msgs.length} message${msgs.length > 1 ? 's' : ''} non lu${msgs.length > 1 ? 's' : ''}</small></div>
      <div class="kpi"><span>À encaisser</span><b>${eur(imp)}</b><small>${fa.filter(f => f.statut !== 'Payée').length} facture(s) TTC</small></div></div>
      <div class="cols"><div class="pan"><h3>Chiffre d’affaires et achats ${new Date().getFullYear()} <span class="small mute">€ HT par mois</span></h3>${DLU.legend(SER())}<div class="fig tall" id="ch1"></div></div>
      <div class="pan"><h3>Demandes et messages du site <span class="small mute">en direct</span></h3>${demList(s.demandes, msgs)}</div></div>
      <div class="cols"><div class="pan"><h3>Occupation du parc <span class="small mute">unités louées / stock</span></h3>${DLU.hbars(s.parCat.filter(r => r[2]))}</div>
      <div class="pan"><h3>Activité en direct <span class="small mute">site, application et dashboard</span></h3>${feedHtml(10)}</div></div>`;
    DLU.bars(m.querySelector('#ch1'), MOIS, SER(), {eur: true, k: true, titre: 'Chiffre d’affaires et achats par mois'});
  };
  const SER = () => { const mo = DLU.months(); return [{nom: 'Chiffre d’affaires', data: mo.ca, color: C[0]}, {nom: 'Achats', data: mo.ach, color: C[1]}]; };
  const feedHtml = n => DLU.feed(n).map(a => `<div class="li"><span class="src s-${esc(a.src)}">${esc(DLU.SRC[a.src] || a.src || '')}</span><span style="flex:1">${esc(a.txt)}<br><small class="mute">${a.par ? esc(a.par) + ' · ' : ''}${ago(a.t)}</small></span></div>`).join('') || '<p class="mute small">Aucune activité.</p>';
  const demList = (d, msgs) => (d.map(l => `<div class="li"><span style="flex:1"><b>${esc(l.clientNom)}</b> · ${esc(l.matNom)}<br><small>${fd(l.debut)} · ${l.jours} j · ${esc(l.tel || '')} · agence ${esc(l.agence || '')}</small>${l.message ? `<br><small class="mute">${esc(l.message)}</small>` : ''}</span>
    <span class="acts"><button class="btn sm red" data-st="${l.id}:accept">Accepter</button><button class="btn sm ghost" data-st="${l.id}:annulee">Refuser</button></span></div>`).join('') +
    msgs.map(x => `<div class="li"><span style="flex:1"><b>${esc(x.nom)}</b> · message<br><small>${esc(x.texte || '')}</small><br><small class="mute">${esc(x.tel || '')} ${esc(x.mail || '')} · ${ago(x.maj)}</small></span><button class="btn sm ghost" data-lu="${x.id}">Lu</button></div>`).join('')) ||
    '<p class="mute small">Aucune demande en attente. Faites une demande de réservation sur le site : elle arrive ici en direct.</p>';

  R.inventaire = m => {
    const all = DLS.items(true), x = all.filter(i => (catInv < 0 || i.c === catInv) && (!qInv || i.nom.toLowerCase().includes(qInv)));
    const u = all.reduce((s, i) => s + i.qte, 0), l = all.reduce((s, i) => s + i.loue, 0);
    m.innerHTML = head(`Inventaire · ${all.length} matériels, ${u} unités`, `<span class="chip warn">${l} louées</span> <span class="chip ok">${u - l} disponibles</span>`) +
      `<div class="pan"><div class="tools"><input type="search" class="qi" placeholder="Rechercher un matériel" value="${esc(qInv)}" aria-label="Rechercher"><select class="ci" aria-label="Catégorie"><option value="-1">Toutes les catégories</option>${CATS.map((c, k) => `<option value="${k}" ${catInv === k ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
      <div class="scroll"><table class="inv"><thead><tr><th></th><th>Matériel</th><th class="num">Stock</th><th class="num">Louées</th><th class="num">Dispo</th><th class="num">€ heure</th><th class="num">€ jour</th><th>Site</th></tr></thead><tbody>
      ${x.map(i => `<tr data-id="${esc(i.id)}"><td class="tdp">${pic(i)}</td><td><b>${esc(i.nom)}</b>${i.nouveau ? ' <span class="chip info">Ajouté</span>' : ''}<br><small class="mute">${esc(CATS[i.c] || '')}${i.maj ? ' · ' + ago(i.maj) + (i.par ? ' par ' + esc(i.par) : '') : ''}</small></td>
        <td class="num"><input type="number" min="${i.loue}" value="${i.qte}" data-f="qte" aria-label="Stock ${esc(i.nom)}"></td><td class="num">${i.loue}</td><td class="num"><b style="color:${i.dispo ? 'var(--ok)' : 'var(--warn)'}">${i.dispo}</b></td>
        <td class="num"><input type="number" min="0" step="0.5" value="${i.prixHeure ?? ''}" placeholder="—" data-f="prixHeure" aria-label="Prix heure"></td><td class="num"><input type="number" min="0" step="0.5" value="${i.prixJour ?? ''}" placeholder="devis" data-f="prixJour" aria-label="Prix jour"></td>
        <td><label class="sw"><input type="checkbox" data-f="publie" ${i.publie ? 'checked' : ''}><span>${i.publie ? 'En ligne' : 'Masqué'}</span></label></td></tr>`).join('')}</tbody></table></div>
      <p class="small mute">Les quantités de départ sont des valeurs de test : saisissez votre stock réel, il se met à jour sur le site et dans l’application.</p></div>`;
  };
  R.locations = m => {
    const all = DLS.list('locations'), segs = [['actives', 'En cours et réservées'], ['demande', 'Demandes du site'], ['hist', 'Historique']];
    const f = all.filter(l => segL === 'actives' ? DLS.actives.has(l.statut) : segL === 'demande' ? l.statut === 'demande' : !DLS.actives.has(l.statut) && l.statut !== 'demande');
    m.innerHTML = head('Locations', `<div class="seg">${segs.map(([k, l]) => `<button data-segl="${k}" ${segL === k ? 'aria-pressed="true"' : ''}>${l}</button>`).join('')}</div>`) +
      `<div class="pan"><div class="scroll"><table><thead><tr><th>Matériel</th><th>Client</th><th class="num">Qté</th><th>Période</th><th class="num">Montant TTC</th><th>Statut</th><th>Origine</th><th></th></tr></thead><tbody>
      ${f.map(l => `<tr><td><b>${esc(l.matNom)}</b></td><td>${esc(l.clientNom || '')}<br><small class="mute">${esc(l.tel || '')}</small></td><td class="num">${l.qte || 1}</td><td class="nowrap">${fd(l.debut)}${l.unite === 'heure' ? ` · ${l.jours} h` : ` → ${fd(finLoc(l))}`}${l.statut === 'en_cours' && finLoc(l) < today() ? '<br><b style="color:var(--red)">en retard</b>' : ''}</td>
        <td class="num">${l.montant != null ? eur(l.montant) : '—'}</td><td>${chip(l.statut)}</td><td><small>${esc(DLU.SRC[l.src] || '')}${l.par ? '<br>' + esc(l.par) : ''}</small></td><td class="acts">${actBtns(l)}</td></tr>`).join('') || '<tr><td colspan="8" class="mute">Aucune location dans cette liste.</td></tr>'}</tbody></table></div></div>`;
  };
  const actBtns = l => ({demande: `<button class="btn sm red" data-st="${l.id}:accept">Accepter</button><button class="btn sm ghost" data-st="${l.id}:annulee">Refuser</button>`, reservee: `<button class="btn sm red" data-st="${l.id}:en_cours">Sortie</button><button class="btn sm ghost" data-st="${l.id}:annulee">Annuler</button>`,
    en_cours: `<button class="btn sm red" data-st="${l.id}:rendue">Retour</button>`, rendue: `<button class="btn sm" data-fact="${l.id}">Facturer</button>`}[l.statut] || '');
  R.clients = m => {
    const cl = DLS.list('clients').sort((a, b) => a.nom.localeCompare(b.nom)), c = selC && DLS.get('clients', selC), L = DLS.list('locations'), F = DLS.list('factures');
    const ca = id => F.filter(f => f.client === id).reduce((s, f) => s + tot(f).ht, 0);
    m.innerHTML = head(`Suivi clients · ${cl.length}`) + `<div class="cols"><div class="pan"><div class="scroll"><table><thead><tr><th>Client</th><th>Type</th><th>Ville</th><th class="num">CA HT</th><th class="num">Locations</th></tr></thead><tbody>
      ${cl.map(x => `<tr class="click" data-c="${x.id}" ${x.id === selC ? 'aria-selected="true"' : ''}><td><b>${esc(x.nom)}</b><br><small class="mute">${esc(x.tel || '')}</small></td><td>${esc(x.type || '')}</td><td>${esc(x.ville || '')}</td><td class="num">${eur(ca(x.id))}</td><td class="num">${L.filter(l => l.client === x.id).length}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="pan">${c ? `<h3>${esc(c.nom)}</h3><p class="mute">${esc(c.type || '')} · ${esc(c.ville || '')} · ${esc(c.tel || '')} ${esc(c.mail || '')}</p>
        <h3 style="font-size:16px">Locations</h3>${L.filter(l => l.client === c.id).map(l => `<div class="li"><span style="flex:1">${esc(l.matNom)}<br><small class="mute">${fd(l.debut)} · ${l.montant != null ? eur(l.montant) : '—'}</small></span>${chip(l.statut)}</div>`).join('') || '<p class="small mute">Aucune.</p>'}
        <h3 style="font-size:16px">Devis et factures</h3>${[...DLS.list('devis'), ...F].filter(d => d.client === c.id).map(d => `<div class="li"><span style="flex:1">${esc(d.n)} · ${fd(d.date)}</span><b>${eur(tot(d).ttc)}</b><span class="chip ${stc(d.statut)}">${esc(d.statut)}</span></div>`).join('') || '<p class="small mute">Aucun document.</p>'}
        <button class="btn red" style="margin-top:12px" data-newdevis="${c.id}">Créer un devis</button>` :
        `<h3>Nouveau client</h3><form class="ncl"><label for="c-n">Nom ou raison sociale</label><input id="c-n" required><div class="row2"><div><label for="c-t">Type</label><select id="c-t"><option>Pro</option><option>Particulier</option></select></div><div><label for="c-v">Ville</label><input id="c-v"></div></div>
        <div class="row2"><div><label for="c-tel">Téléphone</label><input id="c-tel" type="tel"></div><div><label for="c-m">E-mail</label><input id="c-m" type="email"></div></div><button class="btn red" style="margin-top:14px">Ajouter le client</button></form><p class="small mute">Sélectionnez un client pour voir sa fiche.</p>`}</div></div>`;
  };
  const stc = s => ({'Payée': 'ok', 'Accepté': 'ok', 'Converti': 'ok', 'En attente': 'warn', 'En retard': 'bad', 'Refusé': 'bad'}[s] || 'warn');
  const docTable = (list, kind) => `<div class="scroll"><table><thead><tr><th>N°</th><th>Client</th><th>Date</th><th class="num">Total TTC</th><th>Statut</th></tr></thead><tbody>${list.map(d => `<tr class="click" data-doc="${d.id}" ${d.id === selDoc ? 'aria-selected="true"' : ''}><td class="nowrap">${esc(d.n)}</td><td>${esc(d.clientNom || '')}</td><td>${fd(d.date)}</td><td class="num">${eur(tot(d).ttc)}</td><td><span class="chip ${stc(d.statut)}">${esc(d.statut)}</span></td></tr>`).join('') || `<tr><td colspan="5" class="mute">Aucun ${kind.toLowerCase()}.</td></tr>`}</tbody></table></div>`;
  const docView = (d, kind) => { if (!d) return '<p class="mute">Sélectionnez un document.</p>'; const t = tot(d), c = DLS.get('clients', d.client) || {nom: d.clientNom};
    return `<div class="doc"><div class="dtop"><div><b>DL Outillage</b><br>246 route d’Avesnes, 59720 Louvroil<br>03 27 65 04 86 · SIREN 431 311 133</div><div style="text-align:right"><b style="font-size:20px">${kind} ${esc(d.n)}</b><br>du ${fd(d.date)}<br><br><b>${esc(c.nom || '')}</b><br>${esc(c.ville || '')}</div></div>
      <table><thead><tr><th>Désignation</th><th class="num">Qté</th><th class="num">PU HT</th><th class="num">Total HT</th></tr></thead><tbody>${(d.lignes || []).map(l => `<tr><td>${esc(l.p)}</td><td class="num">${num(l.q)} ${esc(l.u)}${l.q > 1 && l.u !== 'forfait' ? 's' : ''}</td><td class="num">${eur(l.pu, 2)}</td><td class="num">${eur(l.q * l.pu, 2)}</td></tr>`).join('')}</tbody></table>
      <div class="tot">${d.remise ? `<div><span>Remise</span><span>${d.remise} %</span></div>` : ''}<div><span>Total HT</span><span>${eur(t.ht, 2)}</span></div><div><span>TVA 20 %</span><span>${eur(t.tva, 2)}</span></div><div class="g"><span>Total TTC</span><span>${eur(t.ttc, 2)}</span></div></div></div>
      <div class="acts" style="margin-top:14px">${kind === 'Devis' && d.statut === 'En attente' ? `<button class="btn red" data-conv="${d.id}">Transformer en facture</button><button class="btn ghost" data-ds="${d.id}:Refusé">Refusé</button>` : ''}${kind === 'Facture' && d.statut !== 'Payée' ? `<button class="btn red" data-paid="${d.id}">Marquer payée</button>` : ''}<button class="btn" data-print>Imprimer</button></div>`; };
  R.devis = m => {
    const dv = DLS.list('devis'), cl = DLS.list('clients').sort((a, b) => a.nom.localeCompare(b.nom)), it = DLS.items(true);
    if (!selDoc || !dv.find(d => d.id === selDoc)) selDoc = dv[0]?.id;
    m.innerHTML = head('Devis') + `<div class="pan"><h3>Nouveau devis</h3><form class="nd"><div class="formgrid">
      <div><label for="d-c">Client</label><select id="d-c" required>${cl.map(c => `<option value="${c.id}" ${c.id === selC ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
      <div><label for="d-p">Matériel</label><select id="d-p">${it.map(p => `<option value="${esc(p.id)}">${esc(p.nom)}</option>`).join('')}</select></div>
      <div class="row2"><div><label for="d-q">Durée</label><input id="d-q" type="number" min="1" value="2"></div><div><label for="d-u">Unité</label><select id="d-u"><option value="jour">jours</option><option value="heure">heures</option></select></div></div>
      <div class="row2"><div><label for="d-pu">PU € HT</label><input id="d-pu" type="number" min="0" step="0.01" required></div><div><label for="d-r">Remise %</label><input id="d-r" type="number" min="0" max="50" value="0"></div></div></div>
      <p class="est" aria-live="polite"></p><button class="btn red">Créer le devis</button></form></div>
      <div class="cols"><div class="pan"><h3>Devis</h3>${docTable(dv, 'Devis')}</div><div class="pan">${docView(dv.find(d => d.id === selDoc), 'Devis')}</div></div>`;
    const f = m.querySelector('.nd'), fill = () => { const p = DLS.item(f['d-p'].value), v = f['d-u'].value === 'jour' ? p?.prixJour : p?.prixHeure; f['d-pu'].value = v != null ? (v / 1.2).toFixed(2) : ''; f['d-pu'].placeholder = v == null ? 'Tarif à saisir' : ''; upd(); };
    const upd = () => { const t = tot({lignes: [{q: +f['d-q'].value || 0, pu: +f['d-pu'].value || 0}], remise: +f['d-r'].value || 0}); f.querySelector('.est').innerHTML = `Total : <b>${eur(t.ht, 2)} HT</b> · ${eur(t.ttc, 2)} TTC`; };
    f['d-p'].addEventListener('change', fill); f['d-u'].addEventListener('change', fill); f.addEventListener('input', upd); fill();
  };
  R.factures = m => {
    const fa = DLS.list('factures'), imp = fa.filter(f => f.statut !== 'Payée').reduce((s, f) => s + tot(f).ttc, 0);
    if (!selDoc || !fa.find(d => d.id === selDoc)) selDoc = fa[0]?.id;
    m.innerHTML = head('Factures', `<span class="chip bad">${eur(imp)} à encaisser</span>`) + `<div class="cols"><div class="pan">${docTable(fa, 'Facture')}<p class="small mute">Les locations rendues se facturent en un clic depuis l’application ou la rubrique Locations.</p></div><div class="pan">${docView(fa.find(d => d.id === selDoc), 'Facture')}</div></div>`;
  };
  R.finances = m => {
    const mo = DLU.months(), sum = a => a.reduce((s, v) => s + v, 0), ca = sum(mo.ca), ach = sum(mo.ach), mg = ca - ach, Y = new Date().getFullYear();
    const best = mo.ca.indexOf(Math.max(...mo.ca));
    m.innerHTML = head(`Marge brute de ${ca ? Math.round(mg / ca * 100) : 0} % sur ${Y}, meilleur mois : ${MOIS[best]}`) + `<div class="kpis"><div class="kpi"><span>CA HT ${Y}</span><b>${eur(ca)}</b></div><div class="kpi"><span>Achats</span><b>${eur(ach)}</b></div><div class="kpi"><span>Marge brute</span><b>${eur(mg)}</b></div><div class="kpi"><span>Investissements</span><b>${eur(sum(mo.inv))}</b></div></div>
      <div class="pan"><h3>Mois par mois <span class="small mute">€ HT</span></h3>${DLU.legend([...SER(), {nom: 'Marge brute', color: C[2]}])}<div class="fig tall" id="ch2"></div>
      <div class="scroll" style="margin-top:14px"><table><thead><tr><th>Mois</th><th class="num">CA</th><th class="num">Achats</th><th class="num">Marge</th><th class="num">Taux</th></tr></thead><tbody>${MOIS.map((x, i) => `<tr><td>${x}</td><td class="num">${eur(mo.ca[i])}</td><td class="num">${eur(mo.ach[i])}</td><td class="num">${eur(mo.marge[i])}</td><td class="num">${mo.ca[i] ? Math.round(mo.marge[i] / mo.ca[i] * 100) + ' %' : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="small mute">Jusqu’au mois dernier : historique d’exemple importé. Ce mois-ci : factures et achats saisis dans la plateforme, mis à jour en direct.</p></div>`;
    DLU.bars(m.querySelector('#ch2'), MOIS, [...SER(), {nom: 'Marge brute', data: mo.marge.map(v => Math.max(0, v)), color: C[2]}], {eur: true, k: true, titre: 'CA, achats et marge par mois'});
  };
  R.achats = m => {
    const a = DLS.list('achats'), mo = DLU.months(), postes = new Map(); a.filter(x => x.type !== 'investissement').forEach(x => postes.set(x.poste, (postes.get(x.poste) || 0) + (+x.montant || 0)));
    m.innerHTML = head('Achats et investissements') + `<div class="pan"><h3>Saisir un achat ou un investissement</h3><form class="nach"><div class="formgrid">
      <div><label for="a-d">Date</label><input id="a-d" type="date" value="${today()}" required></div><div><label for="a-f">Fournisseur</label><input id="a-f" required></div>
      <div><label for="a-p">Poste</label><select id="a-p"><option>Pièces et entretien</option><option>Carburant</option><option>Consommables</option><option>Transport</option><option>Assurances</option><option>Sous-traitance</option><option>Matériel</option></select></div>
      <div class="row2"><div><label for="a-m">Montant € HT</label><input id="a-m" type="number" min="0" step="0.01" required></div><div><label for="a-t">Type</label><select id="a-t"><option value="achat">Achat</option><option value="investissement">Investissement</option></select></div></div></div>
      <button class="btn red" style="margin-top:14px">Enregistrer</button></form></div>
      <div class="cols"><div class="pan"><h3>Investissements par mois <span class="small mute">€ HT</span></h3><div class="fig" id="ch3"></div></div><div class="pan"><h3>Achats saisis par poste <span class="small mute">€ HT</span></h3>${DLU.hbars([...postes].sort((x, y) => y[1] - x[1]).map(([p, v]) => [p, Math.round(v)]))}</div></div>
      <div class="pan"><h3>Derniers achats</h3><div class="scroll"><table><thead><tr><th>Date</th><th>Fournisseur</th><th>Poste</th><th>Type</th><th class="num">Montant HT</th><th></th></tr></thead><tbody>
      ${a.map(x => `<tr><td>${fd(x.date)}</td><td>${esc(x.fournisseur)}</td><td>${esc(x.poste)}</td><td>${x.type === 'investissement' ? 'Investissement' : 'Achat'}</td><td class="num">${eur(+x.montant)}</td><td><button class="btn sm ghost" data-delach="${x.id}" aria-label="Supprimer">×</button></td></tr>`).join('')}</tbody></table></div></div>`;
    DLU.bars(m.querySelector('#ch3'), MOIS, [{nom: 'Investissements', data: mo.inv, color: C[3]}], {eur: true, k: true, titre: 'Investissements par mois'});
  };
  R.users = m => {
    const us = DLS.list('users').sort((a, b) => String(a.cree).localeCompare(String(b.cree)));
    m.innerHTML = head('Utilisateurs', `<div style="min-width:220px"><b>${us.length} sur ${MAX}</b> comptes<div class="meter"><i style="width:${us.length / MAX * 100}%"></i></div></div>`) +
      `<div class="users">${us.map((u, i) => `<div class="user plate"><span class="av" style="background:${C[i % 4]}">${esc((u.nom || '?')[0]).toUpperCase()}</span><div style="flex:1"><b>${esc(u.nom)}</b><br><span class="small mute">${esc(u.ident)} · ${esc(u.role)} · ${esc(u.ag || '')}</span></div>${u.id === me.id ? '<span class="chip ok">vous</span>' : ''}</div>`).join('')}</div>
      <div class="pan"><h3>Identifiants et mots de passe</h3><p>Les comptes, mots de passe et droits d’accès (application, dashboard, comptabilité) se gèrent dans <a href="#team" style="color:var(--red);font-weight:700">DL Outillage Team</a>.</p></div><div hidden><h3>Ajouter un utilisateur</h3>${us.length >= MAX ? '<p style="color:var(--warn)">Limite de 10 utilisateurs atteinte : supprimez un compte pour en ajouter un.</p>' : `<form class="nu"><div class="formgrid">
        <div><label for="u-n">Nom</label><input id="u-n" required></div><div><label for="u-i">Identifiant</label><input id="u-i" required autocomplete="off" pattern="[a-z0-9._\\-]+" title="minuscules, chiffres, point, tiret"></div>
        <div><label for="u-r">Rôle</label><select id="u-r"><option>Vendeur</option><option>Technicien</option><option>Comptable</option><option>Administrateur</option></select></div><div><label for="u-a">Agence</label><select id="u-a"><option>Louvroil</option><option>Fourmies</option></select></div></div>
        <button class="btn red" style="margin-top:14px">Créer le compte</button></form>`}<p class="small mute">Les comptes sont partagés avec l’application (sélecteur d’utilisateur). </p></div>`;
  };
  R.mobile = m => {
    const r = DLS.relais?.(), url = r ? location.origin + location.pathname + '?salle=' + r.salle + '#app' : null;
    let qr = '';
    if (url && window.qrcode) { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({cellSize: 6, margin: 3, scalable: true}); }
    m.innerHTML = head('Connecter mon téléphone') + (r ? `<div class="cols"><div class="pan mob-qr"><h3>Scannez avec l’appareil photo du téléphone</h3>
      <div class="qrbox">${qr}</div>
      <p class="small mute">iPhone ou Android : ouvrez l’appareil photo, visez le code, touchez le lien. L’application s’ouvre déjà reliée à ce dashboard, au site et à la comptabilité.</p>
      <div class="acts"><button class="btn" data-copyqr="${esc(url)}">Copier le lien</button><a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">Ouvrir le lien</a></div></div>
      <div class="pan"><h3>${r.appareils ? `<i class="dot on"></i>${r.appareils + 1} appareils reliés` : '<i class="dot"></i>En attente d’un téléphone'}</h3>
      <ol class="mob-steps"><li><b>Scannez le QR code</b> avec le téléphone (iPhone ou Android, sans rien installer).</li>
      <li><b>Installez l’application</b> sur l’écran d’accueil : iPhone, bouton Partager puis « Sur l’écran d’accueil » ; Android, menu ⋮ puis « Installer l’application ».</li>
      <li><b>Essayez</b> : publiez un matériel ou saisissez une location sur le téléphone. Il apparaît ici, sur le site et en comptabilité en quelques secondes, et inversement.</li></ol>
      <p class="small mute">Chaque installation a sa propre liaison privée : seuls les appareils qui ont scanné ce code partagent les données.</p></div></div>`
      : `<div class="pan"><p>${DLS.st.mode === 'cloud' ? 'Cette version partage déjà sa base entre tous les appareils qui ouvrent la page : ouvrez simplement le même lien sur le téléphone.' : 'La liaison du téléphone fonctionne sur la version en ligne de la plateforme.'}</p></div>`);
  };
  R.sync = m => {
    const st = DLS.st, n = c => DLS.S[c].size;
    m.innerHTML = head('Synchronisation') + `<div class="cols"><div class="pan"><h3>État</h3><p><i class="dot ${st.synced ? 'on' : ''}"></i>${esc(st.etat)}</p>
      <p class="small mute">${st.mode === 'cloud' ? 'Base partagée de la page : chaque écriture de l’application, du site ou du dashboard arrive sur les autres écrans ouverts, sur tous les appareils, en général en moins de 2 secondes.' : 'Mode local : la synchronisation fonctionne entre les onglets de ce navigateur. En ligne, la page utilise la base partagée.'}</p>
      <button class="btn red" data-ping>Lancer le test de synchronisation</button><p class="pingout small" aria-live="polite" style="color:${DLU.P.ok === false ? 'var(--red)' : DLU.P.ok ? 'var(--ok)' : 'inherit'}">${esc(DLU.P.txt)}</p>
      <h3 style="margin-top:20px">Contenu de la base</h3><table><tbody>${[['Écritures saisies en comptabilité', 'ecritures'], ['Matériels modifiés ou ajoutés', 'materiel'], ['Locations', 'locations'], ['Clients', 'clients'], ['Devis', 'devis'], ['Factures', 'factures'], ['Achats', 'achats'], ['Utilisateurs', 'users'], ['Messages du site', 'messages']].map(([l, c]) => `<tr><td>${l}</td><td class="num">${n(c)}</td></tr>`).join('')}</tbody></table>
      <div class="acts" style="margin-top:14px"><button class="btn" data-demo>Charger les données de démonstration</button><button class="btn ghost" data-cleardemo>Effacer les données de démonstration</button></div></div>
      <div class="pan"><h3>Journal en direct</h3>${feedHtml(25)}</div></div>`;
  };

  let mobSeen = false;
  function draw() { if (!booted || !me) return; if (!mobSeen && location.hash === '#dashboard/telephone') { mobSeen = true; sec = 'mobile'; } navDraw(); const m = root.querySelector('#dmain'); const y = m.scrollTop; R[sec](m); m.scrollTop = y; }

  /* ---------- actions ---------- */
  async function run(p, ok) { try { await p; if (ok) toast(ok); } catch (e) { toast('Échec : ' + (e.message || e.code || e)); } }
  root.addEventListener('click', async e => {
    const cq = e.target.closest('[data-copyqr]'); if (cq) { try { await navigator.clipboard.writeText(cq.dataset.copyqr); toast('Lien copié'); } catch (x) { prompt('Lien à ouvrir sur le téléphone', cq.dataset.copyqr); } return; }
    const t = e.target, g = s => t.closest(s);
    if (g('[data-segl]')) { segL = g('[data-segl]').dataset.segl; draw(); return; }
    if (g('tr[data-doc]')) { selDoc = g('tr[data-doc]').dataset.doc; draw(); return; }
    if (g('tr[data-c]')) { selC = g('tr[data-c]').dataset.c; draw(); return; }
    if (g('[data-newdevis]')) { selC = g('[data-newdevis]').dataset.newdevis; sec = 'devis'; selDoc = null; draw(); return; }
    if (g('[data-st]')) { const [id, s] = g('[data-st]').dataset.st.split(':'); statut(id, s); return; }
    if (g('[data-fact]')) { const l = DLS.get('locations', g('[data-fact]').dataset.fact), n = AppView.nextNum('factures', 'F');
      const fid = await DLS.add('factures', {n, client: l.client, clientNom: l.clientNom, lignes: [{p: l.matNom, q: (+l.jours || 1) * (+l.qte || 1), u: l.unite || 'jour', pu: l.pu != null ? Math.round(l.pu / 1.2 * 100) / 100 : 0}], remise: 0, date: today(), statut: 'En attente', location: l.id}, 'fac');
      await run(DLS.patch('locations', l.id, {statut: 'facturee', facture: fid}), `Facture ${n} créée`); return; }
    if (g('[data-lu]')) { run(DLS.patch('messages', g('[data-lu]').dataset.lu, {lu: true})); return; }
    if (g('[data-conv]')) { const d = DLS.get('devis', g('[data-conv]').dataset.conv), n = AppView.nextNum('factures', 'F'); const {id, maj, par, src, cree, ...rest} = d;
      const fid = await DLS.add('factures', {...rest, n, date: today(), statut: 'En attente', devis: d.id}, 'fac'); await DLS.patch('devis', d.id, {statut: 'Converti'}); sec = 'factures'; selDoc = fid; draw(); toast(`Facture ${n} créée`); return; }
    if (g('[data-ds]')) { const [id, s] = g('[data-ds]').dataset.ds.split(':'); run(DLS.patch('devis', id, {statut: s})); return; }
    if (g('[data-paid]')) { run(DLS.patch('factures', g('[data-paid]').dataset.paid, {statut: 'Payée', payee: today()}), 'Facture payée'); return; }
    if (g('[data-print]')) { document.body.classList.add('printdoc'); print(); setTimeout(() => document.body.classList.remove('printdoc'), 500); return; }
    if (g('[data-deluser]')) { run(DLS.del('users', g('[data-deluser]').dataset.deluser), 'Compte supprimé'); return; }
    if (g('[data-delach]')) { run(DLS.del('achats', g('[data-delach]').dataset.delach), 'Achat supprimé'); return; }
    if (g('[data-ping]')) { DLU.ping(); return; }
    if (g('[data-demo]')) { toast('Chargement…'); run(DLS.loadDemo(), 'Données de démonstration chargées'); return; }
    if (g('[data-cleardemo]')) { toast('Suppression…'); run(DLS.clearDemo(), 'Données de démonstration effacées'); return; }
  });
  root.addEventListener('input', e => { const t = e.target; if (t.classList.contains('qi')) { qInv = t.value.trim().toLowerCase(); draw(); const q = root.querySelector('.qi'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } });
  root.addEventListener('change', e => { const t = e.target;
    if (t.classList.contains('ci')) { catInv = +t.value; draw(); return; }
    const tr = t.closest('tr[data-id]'); if (tr && t.dataset.f) { const i = DLS.item(tr.dataset.id), f = t.dataset.f; let v = t.type === 'checkbox' ? t.checked : t.value === '' ? null : +t.value;
      if (f === 'qte') { v = Math.max(i.loue, Math.round(v || 0)); if (v === 0 && i.loue === 0) v = 0; }
      run(DLS.patch('materiel', i.id, {[f]: v}), f === 'publie' ? (v ? 'En ligne sur le site' : 'Masqué du site') : 'Enregistré, site et application à jour'); } });
  root.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, v = id => f.querySelector('#' + id).value.trim();
    if (f.matches('.ncl')) { await run(DLS.add('clients', {nom: v('c-n'), type: v('c-t'), ville: v('c-v'), tel: v('c-tel'), mail: v('c-m')}, 'cli'), 'Client ajouté'); }
    if (f.matches('.nd')) { const p = DLS.item(v('d-p')), c = DLS.get('clients', v('d-c')); if (!c) return toast('Ajoutez d’abord un client.');
      const id = await DLS.add('devis', {n: AppView.nextNum('devis', 'D'), client: c.id, clientNom: c.nom, lignes: [{p: p.nom, q: +v('d-q') || 1, u: v('d-u'), pu: +v('d-pu') || 0}], remise: +v('d-r') || 0, date: today(), statut: 'En attente'}, 'dev'); selDoc = id; draw(); toast('Devis créé'); }
    if (f.matches('.nach')) { await run(DLS.add('achats', {date: v('a-d'), fournisseur: v('a-f'), poste: v('a-p'), montant: +v('a-m'), type: v('a-t')}, 'ach'), 'Enregistré : résultats mis à jour'); }
    if (f.matches('.nu')) { if (DLS.list('users').length >= MAX) return toast('Limite de 10 utilisateurs atteinte'); const ident = v('u-i').toLowerCase();
      if (DLS.list('users').some(u => u.ident === ident)) return toast('Identifiant déjà utilisé'); await run(DLS.add('users', {nom: v('u-n'), ident, role: v('u-r'), ag: v('u-a')}, 'usr'), 'Compte créé'); }
  });
  async function statut(id, s) {
    const l = DLS.get('locations', id); if (!l) return;
    if (s === 'accept') { const i = DLS.item(l.mat); if (i && i.dispo < (l.qte || 1)) return toast('Plus d’unité disponible pour cette demande.');
      let cid = l.client; if (!cid) { const ex = DLS.list('clients').find(c => c.nom.toLowerCase() === String(l.clientNom).toLowerCase()); cid = ex ? ex.id : await DLS.add('clients', {nom: l.clientNom, tel: l.tel || '', mail: l.mail || '', type: 'Particulier', ville: ''}, 'cli'); }
      return run(DLS.patch('locations', id, {statut: l.debut > today() ? 'reservee' : 'en_cours', client: cid}), 'Demande acceptée : stock mis à jour'); }
    run(DLS.patch('locations', id, {statut: s, ...(s === 'rendue' ? {retour: today()} : {})}), {en_cours: 'Sortie enregistrée', rendue: 'Retour enregistré', annulee: 'Annulée'}[s]);
  }
  return {show() { const u = DLT.me(); if (!u) return; const nm = {id: u.id, nom: u.nom, role: u.role}; if (!booted || !me || me.id !== u.id) { booted = true; me = nm; shell(); } else { me = nm; draw(); } },
    refresh() { if (!booted || !me || root.hidden) return; const a = document.activeElement; if (a && a.closest && a.closest('#dmain form, #dmain input')) { navDraw(); return; } draw(); }};
})();
