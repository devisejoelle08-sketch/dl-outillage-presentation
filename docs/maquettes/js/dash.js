/* Dashboard bureau : présentation → connexion → rubriques. Données d'exemple. */
window.initDash = function (root) {
  const {esc, eur} = DL;
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const CA = [38200, 41100, 52400, 61300, 68100, 72400, 66200, 58100, 70300, 64500, 55800, 47200];
  const ACH = [14100, 13400, 19200, 22300, 24600, 25100, 23200, 20400, 24300, 22100, 19300, 17100];
  const INV = [0, 12500, 0, 0, 35800, 0, 0, 8200, 0, 0, 22400, 0];
  const MARGE = CA.map((v, i) => v - ACH[i]);
  const ACH_CAT = [['Pièces et entretien', 61200], ['Carburant', 48300], ['Consommables', 39800], ['Transport', 33100], ['Assurances', 22700], ['Sous-traitance', 18000]];
  const clients = [
    {id: 'c1', nom: 'Maçonnerie Lemaire', type: 'Pro', ville: 'Maubeuge', ca: 18420, der: '05/12/2026', statut: 'ok'},
    {id: 'c2', nom: 'Paysages du Val de Sambre', type: 'Pro', ville: 'Hautmont', ca: 12960, der: '02/12/2026', statut: 'ok'},
    {id: 'c3', nom: 'Toitures Avesnoises', type: 'Pro', ville: 'Avesnes-sur-Helpe', ca: 9870, der: '28/11/2026', statut: 'warn'},
    {id: 'c4', nom: 'M. Carpentier', type: 'Particulier', ville: 'Louvroil', ca: 640, der: '07/12/2026', statut: 'ok'},
    {id: 'c5', nom: 'Élec Services Fourmies', type: 'Pro', ville: 'Fourmies', ca: 7310, der: '19/11/2026', statut: 'bad'},
    {id: 'c6', nom: 'Mme Delattre', type: 'Particulier', ville: 'Jeumont', ca: 295, der: '30/11/2026', statut: 'ok'}];
  const devis = [
    {n: 'D-2026-118', client: 'c2', lignes: [{p: 'Mini-pelleteuse 1,7 t', q: 3, u: 'jour', pu: 150}, {p: 'Plaques vibrantes', q: 3, u: 'jour', pu: 45}], remise: 5, date: '08/12/2026', statut: 'En attente'},
    {n: 'D-2026-117', client: 'c3', lignes: [{p: 'Nacelle ciseau électrique', q: 5, u: 'jour', pu: 160}], remise: 0, date: '04/12/2026', statut: 'Accepté'}];
  const factures = [
    {n: 'F-2026-402', client: 'c1', lignes: [{p: 'Mini-pelleteuse 1,7 t', q: 4, u: 'jour', pu: 150}, {p: 'Livraison aller-retour', q: 1, u: 'forfait', pu: 90}], remise: 0, date: '05/12/2026', statut: 'Payée'},
    {n: 'F-2026-401', client: 'c4', lignes: [{p: 'Bétonnières', q: 2, u: 'jour', pu: 25}], remise: 0, date: '03/12/2026', statut: 'En attente'},
    {n: 'F-2026-396', client: 'c5', lignes: [{p: 'Groupe électrogène', q: 6, u: 'jour', pu: 55}, {p: 'Piqueurs électriques et thermiques', q: 6, u: 'jour', pu: 45}], remise: 0, date: '12/11/2026', statut: 'En retard'}];
  const users = [{nom: 'David L.', id: 'david', role: 'Administrateur', ag: 'Louvroil'}, {nom: 'Comptoir Louvroil', id: 'comptoir.louvroil', role: 'Vendeur', ag: 'Louvroil'},
    {nom: 'Comptoir Fourmies', id: 'comptoir.fourmies', role: 'Vendeur', ag: 'Fourmies'}, {nom: 'Atelier', id: 'atelier', role: 'Technicien', ag: 'Louvroil'}];
  const MAX = 10;
  const tot = d => { const ht = d.lignes.reduce((s, l) => s + l.q * l.pu, 0) * (1 - d.remise / 100); return {ht, tva: ht * .2, ttc: ht * 1.2}; };
  const cl = id => clients.find(c => c.id === id) || {nom: id};
  const stChip = s => ({'Payée': 'ok', 'Accepté': 'ok', 'En attente': 'warn', 'En retard': 'bad', 'Refusé': 'bad'}[s] || 'warn');
  let me = null, sec = 'apercu', selF = factures[0].n, selC = null;

  /* 1. Présentation + 2. connexion */
  function splash() {
    root.innerHTML = `<section class="ds-splash"><div class="stage"></div><div class="side">
      <h1>Espace de gestion DL Outillage</h1>
      <ul><li>Suivi clients, devis et factures</li><li>Résultats, marges, achats et investissements</li><li>Catalogue synchronisé avec l’application et le site</li><li>Accessible en ligne depuis n’importe quel ordinateur, jusqu’à 10 utilisateurs</li></ul>
      <form class="login" autocomplete="off"><h2 style="font-size:24px">Connexion</h2>
        <label for="lg-id">Identifiant</label><input id="lg-id" required autocomplete="off" placeholder="ex. david">
        <label for="lg-pw">Mot de passe</label><input id="lg-pw" type="password" required autocomplete="off">
        <p class="err" aria-live="polite"></p><button class="btn red" style="width:100%">Se connecter</button>
        <p class="small mute" style="margin:10px 0 0">Maquette : tout identifiant fonctionne, rien n’est envoyé ni enregistré.</p></form></div></section>`;
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.stage'), {dist: 12});
    root.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const id = root.querySelector('#lg-id').value.trim();
      if (root.querySelector('#lg-pw').value.length < 4) { root.querySelector('.err').textContent = 'Mot de passe trop court (4 caractères minimum).'; return; }
      me = users.find(u => u.id === id) || {nom: id, id, role: 'Administrateur'}; shell(); });
  }

  /* 3. Tableau de bord */
  const SECS = [['apercu', 'Vue d’ensemble'], ['catalogue', 'Catalogue'], ['clients', 'Clients'], ['devis', 'Devis'], ['factures', 'Factures'], ['finances', 'Résultats et marges'], ['achats', 'Achats et investissements'], ['users', 'Utilisateurs']];
  function shell() {
    root.innerHTML = `<div class="ds"><aside><div class="brand"><span class="l3d" aria-hidden="true"></span><span>DL Outillage<br><small style="font-weight:500;color:#a2a9b1">Gestion</small></span></div><nav style="display:contents"></nav>
      <div class="me">${esc(me.nom)} · ${esc(me.role)}<br><button class="lo" style="padding:6px 0;font-size:13px;text-decoration:underline">Se déconnecter</button></div></aside><main></main></div>`;
    root.querySelector('.lo').onclick = () => { me = null; splash(); };
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.brand .l3d'), {mini: true, intro: false});
    root.querySelector('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sec = b.dataset.s; draw(); } });
    draw();
  }
  function nav() {
    const n = {catalogue: DL.all().length, clients: clients.length + DL.demandes.length, devis: devis.filter(d => d.statut === 'En attente').length, factures: factures.filter(f => f.statut !== 'Payée').length, users: `${users.length}/${MAX}`};
    root.querySelector('nav').innerHTML = SECS.map(([k, l]) => `<button data-s="${k}" ${k === sec ? 'aria-current="page"' : ''}>${l}${n[k] != null ? `<span class="n">${n[k]}</span>` : ''}</button>`).join('');
  }
  const head = (t, extra = '') => `<div class="hd"><div><h1>${t}</h1><span class="small mute">Synchronisé avec l’application et le site · données d’exemple</span></div>${extra}</div>`;
  const ftab = list => `<div class="scroll"><table class="stack"><thead><tr><th>N°</th><th>Client</th><th>Date</th><th class="num">Total TTC</th><th>Statut</th></tr></thead><tbody>${list.map(d => `<tr class="click" data-n="${d.n}"><td class="nowrap">${d.n}</td><td>${esc(cl(d.client).nom)}</td><td>${d.date}</td><td class="num">${eur(+tot(d).ttc.toFixed(2))}</td><td><span class="chip ${stChip(d.statut)}">${d.statut}</span></td></tr>`).join('')}</tbody></table></div>`;
  const docView = (d, kind) => { const t = tot(d), c = cl(d.client);
    return `<div class="doc"><div class="top"><div style="display:flex;gap:12px;align-items:center">${flatLogo()}<div><b>DL Outillage</b><br>246 Route d’Avesnes, 59720 Louvroil<br>03 27 65 04 86</div></div><div style="text-align:right"><b style="font-size:20px">${kind} ${d.n}</b><br>du ${d.date}<br><br><b>${esc(c.nom)}</b><br>${esc(c.ville || '')}</div></div>
      <table><thead><tr><th>Désignation</th><th class="num">Qté</th><th class="num">PU HT</th><th class="num">Total HT</th></tr></thead><tbody>${d.lignes.map(l => `<tr><td>${esc(l.p)}</td><td class="num">${l.q} ${l.u}${l.q > 1 && l.u !== 'forfait' ? 's' : ''}</td><td class="num">${eur(l.pu)}</td><td class="num">${eur(l.q * l.pu)}</td></tr>`).join('')}</tbody></table>
      <div class="tot" style="margin-top:12px">${d.remise ? `<div><span>Remise</span><span>${d.remise} %</span></div>` : ''}<div><span>Total HT</span><span>${eur(+t.ht.toFixed(2))}</span></div><div><span>TVA 20 %</span><span>${eur(+t.tva.toFixed(2))}</span></div><div class="g"><span>Total TTC</span><span>${eur(+t.ttc.toFixed(2))}</span></div></div></div>`; };

  function draw() {
    nav(); const main = root.querySelector('main');
    if (sec === 'apercu') {
      const k = [['Chiffre d’affaires nov.', eur(CA[10]), -13.5], ['Marge brute nov.', eur(MARGE[10]), -14.1], ['Devis en attente', devis.filter(d => d.statut === 'En attente').length, null], ['Impayés', eur(+factures.filter(f => f.statut !== 'Payée').reduce((s, f) => s + tot(f).ttc, 0).toFixed(0)), null]];
      main.innerHTML = head(`Bonjour ${esc(me.nom)}, novembre recule de 13 % après un été record`) +
        `<div class="kpis">${k.map(([l, v, d]) => `<div class="kpi"><span class="small mute">${l}</span><b>${v}</b>${d != null ? `<span class="d ${d < 0 ? 'dn' : 'up'}">${d < 0 ? '▼' : '▲'} ${Math.abs(d)} % vs octobre</span>` : '<span class="d mute">à traiter</span>'}</div>`).join('')}</div>
        <div class="cols"><div class="pan"><h3>Chiffre d’affaires, achats et marge 2026 <span class="small mute">€ par mois</span></h3>${legend()}<div class="fig" id="ch1"></div></div>
        <div class="pan"><h3>Demandes du site <span class="small mute">en direct</span></h3>${demList()}<h3 style="margin-top:18px">Parc</h3>
        ${DL.all().slice(0, 5).map(p => `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line)"><span>${esc(p.nom)}</span><span class="chip ${p.statut !== 'publie' ? '' : p.dispo ? 'ok' : 'warn'}">${p.statut !== 'publie' ? 'Brouillon' : p.dispo ? 'Disponible' : 'Loué'}</span></div>`).join('')}</div></div>`;
      line(main.querySelector('#ch1'));
    } else if (sec === 'catalogue') {
      main.innerHTML = head(`Catalogue de location · ${DL.all().length} matériels`, '<a class="btn red" href="#application">Ajouter depuis l’application</a>') + `<div class="pan"><div class="scroll"><table class="stack"><thead><tr><th></th><th>Produit</th><th>Catégorie</th><th class="num">Heure</th><th class="num">Jour</th><th>Site</th></tr></thead><tbody>
        ${DL.all().map(p => `<tr><td style="width:84px"><div style="width:72px;height:48px;border-radius:8px;overflow:hidden;background:var(--bg)" class="still">${DL.visual(p)}</div></td><td><b>${esc(p.nom)}</b><br><span class="small mute">modifié ${DL.ago(p.maj)}</span></td><td>${esc(p.cat)}</td><td class="num">${DL.eurP(p.prixHeure)}</td><td class="num">${DL.eurP(p.prixJour)}</td>
        <td><button class="btn sm" data-pub="${p.id}">${p.statut === 'publie' ? 'En ligne · retirer' : 'Brouillon · publier'}</button></td></tr>`).join('')}</tbody></table></div></div>`;
    } else if (sec === 'clients') {
      const c = selC && clients.find(x => x.id === selC);
      main.innerHTML = head('Suivi clients', '<input type="search" class="cs" placeholder="Rechercher un client" style="max-width:260px" aria-label="Rechercher un client">') +
        `<div class="cols"><div class="pan"><div class="scroll"><table class="stack"><thead><tr><th>Client</th><th>Type</th><th>Ville</th><th class="num">CA 2026</th><th>Dernière location</th><th>Paiements</th></tr></thead><tbody class="ct"></tbody></table></div></div>
        <div class="pan">${c ? `<h3>${esc(c.nom)}</h3><p class="mute">${c.type} · ${c.ville}</p><p>CA 2026 <b>${eur(c.ca)}</b></p>
          <h3 style="font-size:16px">Historique</h3>${[...devis, ...factures].filter(d => d.client === c.id).map(d => `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line)"><span>${d.n}</span><span class="chip ${stChip(d.statut)}">${d.statut}</span></div>`).join('') || '<p class="mute">Aucun document cette année.</p>'}
          <button class="btn red" style="margin-top:12px" data-newdevis="${c.id}">Créer un devis</button>` : `<h3>Demandes reçues du site</h3>${demList()}<p class="small mute">Sélectionnez un client pour voir sa fiche.</p>`}</div></div>`;
      const ct = main.querySelector('.ct'), fill = q => { ct.innerHTML = clients.filter(x => x.nom.toLowerCase().includes(q)).map(x => `<tr class="click" data-c="${x.id}"><td><b>${esc(x.nom)}</b></td><td>${x.type}</td><td>${x.ville}</td><td class="num">${eur(x.ca)}</td><td>${x.der}</td><td><span class="chip ${x.statut}">${{ok: 'À jour', warn: 'Relance', bad: 'Retard'}[x.statut]}</span></td></tr>`).join(''); };
      fill(''); main.querySelector('.cs').addEventListener('input', e => fill(e.target.value.toLowerCase()));
    } else if (sec === 'devis') {
      main.innerHTML = head('Devis') + `<div class="pan"><h3>Nouveau devis</h3><form class="nd"><div class="formgrid">
        <div><label for="d-c">Client</label><select id="d-c">${clients.map(c => `<option value="${c.id}" ${c.id === selC ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
        <div><label for="d-p">Matériel</label><select id="d-p">${DL.all().map(p => `<option value="${p.id}">${esc(p.nom)}</option>`).join('')}</select></div>
        <div class="row2"><div><label for="d-q">Durée</label><input id="d-q" type="number" min="1" value="2"></div><div><label for="d-u">Unité</label><select id="d-u"><option value="jour">jours</option><option value="heure">heures</option></select></div></div>
        <div class="row2"><div><label for="d-pu">Prix unitaire €</label><input id="d-pu" type="number" min="0" step="0.5" required></div><div><label for="d-r">Remise %</label><input id="d-r" type="number" min="0" max="50" value="0"></div></div></div>
        <p class="est" style="margin:12px 0" aria-live="polite"></p><button class="btn red">Créer le devis</button></form></div>
        <div class="cols"><div class="pan"><h3>Devis 2026</h3>${ftab(devis)}</div><div class="pan dv"></div></div>`;
      const f = main.querySelector('.nd'), line1 = () => { const p = DL.get(f['d-p'].value), u = f['d-u'].value; return {p: p.nom, q: +f['d-q'].value || 1, u, pu: +f['d-pu'].value || 0}; };
      const fillPU = () => { const p = DL.get(f['d-p'].value), v = f['d-u'].value === 'jour' ? p.prixJour : p.prixHeure; f['d-pu'].value = v ?? ''; f['d-pu'].placeholder = v == null ? 'Tarif à saisir' : ''; };
      f['d-p'].addEventListener('change', fillPU); f['d-u'].addEventListener('change', fillPU); fillPU();
      const upd = () => { const d = {lignes: [line1()], remise: +f['d-r'].value || 0}; const t = tot(d); f.querySelector('.est').innerHTML = `Total : <b>${eur(+t.ht.toFixed(2))} HT</b> · ${eur(+t.ttc.toFixed(2))} TTC`; };
      f.addEventListener('input', upd); upd();
      f.addEventListener('submit', e => { e.preventDefault(); const n = `D-2026-${119 + devis.length - 2}`; devis.unshift({n, client: f['d-c'].value, lignes: [line1()], remise: +f['d-r'].value || 0, date: today(), statut: 'En attente'}); selF = n; draw(); });
      showDoc(main.querySelector('.dv'), devis.find(d => d.n === selF) || devis[0], 'Devis');
    } else if (sec === 'factures') {
      const imp = factures.filter(f => f.statut !== 'Payée').reduce((s, f) => s + tot(f).ttc, 0);
      main.innerHTML = head('Factures', `<span class="chip bad">${eur(+imp.toFixed(0))} à encaisser</span>`) + `<div class="cols"><div class="pan">${ftab(factures)}</div><div class="pan dv"></div></div>`;
      showDoc(main.querySelector('.dv'), factures.find(d => d.n === selF) || factures[0], 'Facture');
    } else if (sec === 'finances') {
      const sum = a => a.reduce((s, v) => s + v, 0), tm = sum(MARGE) / sum(CA) * 100;
      main.innerHTML = head(`Marge brute de ${tm.toFixed(0)} % sur l’année, pic de chiffre d’affaires en juin`) +
        `<div class="kpis"><div class="kpi"><span class="small mute">CA 2026</span><b>${eur(sum(CA))}</b></div><div class="kpi"><span class="small mute">Achats</span><b>${eur(sum(ACH))}</b></div><div class="kpi"><span class="small mute">Marge brute</span><b>${eur(sum(MARGE))}</b></div><div class="kpi"><span class="small mute">Investissements</span><b>${eur(sum(INV))}</b></div></div>
        <div class="pan"><h3>Mois par mois <span class="small mute">€, décembre en cours</span></h3>${legend()}<div class="fig" id="ch2" style="min-height:360px"></div>
        <details style="margin-top:12px"><summary>Voir le tableau</summary><div class="scroll"><table><thead><tr><th>Mois</th><th class="num">CA</th><th class="num">Achats</th><th class="num">Marge</th><th class="num">Taux</th></tr></thead><tbody>${MOIS.map((m, i) => `<tr><td>${m}</td><td class="num">${eur(CA[i])}</td><td class="num">${eur(ACH[i])}</td><td class="num">${eur(MARGE[i])}</td><td class="num">${(MARGE[i] / CA[i] * 100).toFixed(0)} %</td></tr>`).join('')}</tbody></table></div></details></div>`;
      line(main.querySelector('#ch2'));
    } else if (sec === 'achats') {
      const mx = Math.max(...ACH_CAT.map(a => a[1])), mi = Math.max(...INV);
      main.innerHTML = head('Achats et investissements', '<button class="btn red" data-x>Saisir un achat</button>') +
        `<div class="cols"><div class="pan"><h3>Investissements matériel 2026 <span class="small mute">€</span></h3><div class="vb">${INV.map((v, i) => `<div title="${MOIS[i]} : ${eur(v)}">${v ? `<span class="nowrap">${Math.round(v / 1000)} k</span>` : ''}<i style="height:${v / mi * 85}%"></i></div>`).join('')}</div>
          <div class="vbx">${MOIS.map(m => `<span>${m.slice(0, 3)}</span>`).join('')}</div><p class="small mute">Février : bétonnières et plaques · mai : mini-pelle · août : outillage · novembre : nacelle.</p></div>
        <div class="pan"><h3>Achats par poste <span class="small mute">€ 2026</span></h3>${ACH_CAT.map(([l, v]) => `<div class="hb"><span>${l}</span><div><div class="t" style="width:${v / mx * 100}%"></div></div><span class="num">${eur(v)}</span></div>`).join('')}</div></div>
        <div class="pan"><h3>Derniers achats</h3><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Fournisseur</th><th>Poste</th><th class="num">Montant HT</th></tr></thead><tbody>
        ${[['08/12/2026', 'Fournisseur pièces', 'Pièces et entretien', 1240], ['05/12/2026', 'Station carburant', 'Carburant', 860], ['02/12/2026', 'Grossiste outillage', 'Consommables', 615], ['18/11/2026', 'Constructeur nacelles', 'Investissement', 22400]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="num">${eur(r[3])}</td></tr>`).join('')}</tbody></table></div><p class="small mute">Fournisseurs et montants d’exemple.</p></div>`;
    } else if (sec === 'users') {
      main.innerHTML = head('Utilisateurs', `<div style="min-width:220px"><b>${users.length} sur ${MAX}</b> comptes<div class="meter"><i style="width:${users.length / MAX * 100}%"></i></div></div>`) +
        `<div class="users">${users.map((u, i) => `<div class="user"><span class="av" style="background:${['#d7261e', '#2f6fb0', '#b07a0c', '#6a5bb5'][i % 4]}">${esc(u.nom[0] || '?').toUpperCase()}</span><div style="flex:1"><b>${esc(u.nom)}</b><br><span class="small mute">${esc(u.id)} · ${esc(u.role)}</span></div>${i ? `<button class="btn sm ghost" data-del="${i}" aria-label="Supprimer ${esc(u.nom)}">×</button>` : ''}</div>`).join('')}</div>
        <div class="pan"><h3>Ajouter un utilisateur</h3>${users.length >= MAX ? '<p class="dn">Limite de 10 utilisateurs atteinte : supprimez un compte pour en ajouter un.</p>' : `<form class="nu"><div class="formgrid">
          <div><label for="u-n">Nom</label><input id="u-n" required></div><div><label for="u-i">Identifiant</label><input id="u-i" required autocomplete="off"></div>
          <div><label for="u-r">Rôle</label><select id="u-r"><option>Vendeur</option><option>Technicien</option><option>Comptable</option><option>Administrateur</option></select></div>
          <div><button class="btn red" style="width:100%">Créer le compte</button></div></div><p class="small mute" style="margin-bottom:0">Un lien d’activation sera envoyé pour choisir le mot de passe (simulé dans la maquette).</p></form>`}</div>`;
      const f = main.querySelector('.nu'); if (f) f.addEventListener('submit', e => { e.preventDefault(); users.push({nom: f['u-n'].value, id: f['u-i'].value, role: f['u-r'].value}); draw(); });
    }
  }
  const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
  const demList = () => DL.demandes.length ? DL.demandes.map(d => `<div style="padding:8px 0;border-top:1px solid var(--line)"><b>${esc(d.client)}</b> <span class="chip bad">Nouveau</span><br><span class="small">${esc(d.produit)} · ${esc(d.debut)} · ${esc(d.duree)}</span><br><span class="small mute">${esc(d.tel)}</span></div>`).join('') : '<p class="mute small">Aucune nouvelle demande. Faites une demande de réservation sur le site pour la voir arriver ici.</p>';
  function showDoc(el, d, kind) {
    el.innerHTML = docView(d, kind) + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">${kind === 'Devis' && d.statut !== 'Converti' ? `<button class="btn red" data-conv="${d.n}">Transformer en facture</button>` : ''}
      ${kind === 'Facture' && d.statut !== 'Payée' ? `<button class="btn red" data-paid="${d.n}">Marquer payée</button>` : ''}<button class="btn" data-copy>Copier le texte</button></div><p class="small mute cp"></p>`;
  }
  root.addEventListener('click', e => {
    const t = e.target;
    const r = t.closest('tr[data-n]'); if (r) { selF = r.dataset.n; draw(); return; }
    const c = t.closest('tr[data-c]'); if (c) { selC = c.dataset.c; draw(); return; }
    const nd = t.closest('[data-newdevis]'); if (nd) { selC = nd.dataset.newdevis; sec = 'devis'; draw(); return; }
    const pub = t.closest('[data-pub]'); if (pub) { const p = DL.get(pub.dataset.pub); DL.setStatut(p.id, p.statut === 'publie' ? 'brouillon' : 'publie'); return; }
    const cv = t.closest('[data-conv]'); if (cv) { const d = devis.find(x => x.n === cv.dataset.conv); d.statut = 'Accepté'; const n = `F-2026-${403 + factures.length - 3}`; factures.unshift({...d, n, date: today(), statut: 'En attente'}); d.statut = 'Converti'; selF = n; sec = 'factures'; draw(); return; }
    const pd = t.closest('[data-paid]'); if (pd) { factures.find(x => x.n === pd.dataset.paid).statut = 'Payée'; draw(); return; }
    const dl = t.closest('[data-del]'); if (dl) { users.splice(+dl.dataset.del, 1); draw(); return; }
    if (t.closest('[data-copy]')) { const doc = root.querySelector('.doc'); navigator.clipboard?.writeText(doc.innerText).then(() => root.querySelector('.cp').textContent = 'Copié.', () => root.querySelector('.cp').textContent = 'Copie refusée par le navigateur.'); return; }
    if (t.closest('[data-x]')) { t.closest('[data-x]').textContent = 'Formulaire d’achat : prochaine étape'; }
  });

  /* Graphique CA / achats / marge : lignes de 2 px, info-bulle au survol */
  const SER = [['Chiffre d’affaires', CA, 'var(--c1)'], ['Achats', ACH, 'var(--c2)'], ['Marge brute', MARGE, 'var(--c4)']];
  const legend = () => `<div class="lg">${SER.map(s => `<span><i style="background:${s[2]}"></i>${s[0]}</span>`).join('')}</div>`;
  function line(fig) {
    fig.innerHTML = '<svg></svg><div class="tip"></div>'; const s = fig.querySelector('svg'), tip = fig.querySelector('.tip');
    const draw = () => { const W = s.clientWidth, H = s.clientHeight; if (!W) return; const m = {l: W < 520 ? 34 : 48, r: W < 520 ? 10 : 96, t: 14, b: 26}, iw = W - m.l - m.r, ih = H - m.t - m.b, mx = 80000;
      const X = i => m.l + i / 11 * iw, Y = v => m.t + ih - v / mx * ih;
      let g = [0, 20000, 40000, 60000, 80000].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${v / 1000} k</text>`).join('');
      g += MOIS.map((mo, i) => (W >= 520 || i % 2 === 0) ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="12" fill="var(--mute)">${mo}</text>` : '').join('');
      g += SER.map(([n, d, c]) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" points="${d.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>` + (W >= 520 ? `<text x="${X(11) + 8}" y="${Y(d[11]) + 4}" font-size="12" fill="var(--ink)">${{'Chiffre d’affaires':'CA','Achats':'Achats','Marge brute':'Marge'}[n]}</text>` : '')).join('');
      g += `<line class="xh" y1="${m.t}" y2="${m.t + ih}" stroke="var(--mute)" stroke-dasharray="3 3" opacity="0"/>`;
      s.innerHTML = g;
      s.onpointermove = e => { const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(11, Math.round((e.clientX - r.left - m.l) / iw * 11)));
        const xh = s.querySelector('.xh'); xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('opacity', 1);
        tip.style.display = 'block'; tip.innerHTML = `<b>${MOIS[i]} 2026</b><br>` + SER.map(([n, d, c]) => `<span style="color:${c}">●</span> ${n} <b>${eur(d[i])}</b>`).join('<br>');
        const tx = X(i) + 12 + tip.offsetWidth > W ? X(i) - tip.offsetWidth - 12 : X(i) + 12; tip.style.left = tx + 'px'; tip.style.top = m.t + 'px'; };
      s.onpointerleave = () => { tip.style.display = 'none'; s.querySelector('.xh')?.setAttribute('opacity', 0); }; };
    const ro = new ResizeObserver(draw); ro.observe(s);
  }
  DL.on(() => { if (me) draw(); });
  splash();
};
