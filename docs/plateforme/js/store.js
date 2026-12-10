/* Base partagée DL Outillage : un seul magasin pour le site, l'application et le dashboard.
   En ligne (artifact Claude) : base de données partagée de l'artifact, en temps réel entre appareils.
   Hors ligne (ZIP ouvert sur l'ordinateur) : localStorage + diffusion entre onglets du même navigateur. */
window.DLS = (() => {
  const COLLS = ['materiel', 'locations', 'clients', 'devis', 'factures', 'achats', 'users', 'messages', 'historique', 'ecritures'];
  const S = {}; COLLS.forEach(c => S[c] = new Map());
  const subs = new Set();
  const st = {mode: 'init', etat: 'Connexion à la base…', maj: null, synced: false};
  let db = null, assets = null, bc = null;
  const BASE = (window.DL_DATA?.items || []).map(i => ({...i, nom: ({'Perçeuse magnétique': 'Perceuse magnétique', 'Mat. d’éclairage': 'Mât d’éclairage'})[i.nom] || i.nom}));
  const BASE_BY = new Map(BASE.map(i => [i.slug, i]));
  // Quantités de départ (valeurs de test, modifiables dans l'app et le dashboard)
  const QTE0 = s => /mini-pelle|plaque|piqueur|betonniere|nettoyeur|tronconneuse|perforateur|meuleuse|disqueuse|echafaudage|barriere|groupe|rallonge/.test(s) ? 3 : /nacelle|camion|chargeur|dumper|tracteur|chariot|remorque/.test(s) ? 1 : 2;

  const now = () => new Date().toISOString();
  const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let who = {nom: 'Invité', src: 'site'};
  const emit = () => { st.maj = Date.now(); subs.forEach(f => { try { f(); } catch (e) { console.error(e); } }); };
  let tEmit = 0; const soon = () => { clearTimeout(tEmit); tEmit = setTimeout(emit, 30); };

  /* ---------- lecture ---------- */
  const actives = new Set(['reservee', 'en_cours']);
  function items(all) {
    const ov = S.materiel, out = [];
    const loues = new Map(); S.locations.forEach(l => { if (actives.has(l.statut)) loues.set(l.mat, (loues.get(l.mat) || 0) + (+l.qte || 1)); });
    const mk = (b, o, id) => { const x = {...b, ...o, id};
      x.prixJour = o?.prixJour !== undefined ? o.prixJour : (b?.des ?? null); x.prixHeure = o?.prixHeure ?? null;
      x.qte = o?.qte ?? QTE0(id); x.publie = o?.publie ?? true; x.specs = x.specs || []; x.art = x.art || 'outil';
      x.loue = loues.get(id) || 0; x.dispo = Math.max(0, x.qte - x.loue); x.nouveau = !b; return x; };
    BASE.forEach(b => { const o = ov.get(b.slug); if (o?.supprime) return; out.push(mk(b, o, b.slug)); });
    ov.forEach((o, id) => { if (!BASE_BY.has(id) && !o.supprime) out.unshift(mk(null, o, id)); });
    return all ? out : out.filter(x => x.publie);
  }
  const item = id => items(true).find(x => x.id === id);
  const list = c => [...S[c].entries()].map(([id, d]) => ({...d, id})).sort((a, b) => String(b.cree || b.maj || '').localeCompare(String(a.cree || a.maj || '')));
  const get = (c, id) => { const d = S[c].get(id); return d ? {...d, id} : null; };

  /* ---------- écriture ---------- */
  const chain = new Map();
  function put(c, id, data) {
    if (st.mode === 'init') return Promise.reject(new Error('La base n’est pas encore connectée.'));
    const doc = JSON.parse(JSON.stringify({...data, maj: now(), par: who.nom, src: who.src})); delete doc.id;
    S[c].set(id, doc); soon();
    if (st.mode === 'local') { saveLocal(c); return Promise.resolve(id); }
    const k = c + '/' + id, p = (chain.get(k) || Promise.resolve()).catch(() => {}).then(() => db.collection(c).doc(id).set(doc)).then(() => id);
    chain.set(k, p); p.catch(e => { st.etat = 'Écriture refusée : ' + (e?.code || e?.message || e); emit(); }); return p;
  }
  function patch(c, id, data) { const cur = S[c].get(id) || (c === 'materiel' ? {} : null); if (!cur) return Promise.reject(new Error('introuvable')); return put(c, id, {...cur, ...data}); }
  function del(c, id) {
    S[c].delete(id); soon();
    if (st.mode === 'local') { saveLocal(c); return Promise.resolve(); }
    const k = c + '/' + id, p = (chain.get(k) || Promise.resolve()).catch(() => {}).then(() => db.collection(c).doc(id).delete());
    chain.set(k, p); return p;
  }
  const add = (c, data, pfx) => { const id = uid(pfx || c.slice(0, 3)); return put(c, id, {...data, cree: now()}).then(() => id); };

  /* ---------- médias : stockage de l'artifact, sinon image compressée ---------- */
  async function media(file) {
    if (assets && file.size < 32 * 1048576) { try { const r = await assets.upload(file); return {url: r.url, partage: true}; } catch (e) { console.warn('upload', e); } }
    if (file.type.startsWith('image/')) return {url: await shrink(file, 900, .78), partage: true};
    return {url: URL.createObjectURL(file), partage: false};
  }
  function shrink(file, max, q) {
    return new Promise((ok, ko) => { const im = new Image(); im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let u = c.toDataURL('image/jpeg', q);
      if (u.length > 180000) u = c.toDataURL('image/jpeg', .55); ok(u); }; im.onerror = ko; im.src = URL.createObjectURL(file); });
  }

  /* ---------- mode local ---------- */
  const LK = 'dlx2:';
  function loadLocal() { COLLS.forEach(c => { S[c] = new Map(); try { const o = JSON.parse(localStorage.getItem(LK + c) || '{}'); Object.entries(o).forEach(([k, v]) => S[c].set(k, v)); } catch (e) {} }); }
  function saveLocal(c) { try { localStorage.setItem(LK + c, JSON.stringify(Object.fromEntries(S[c]))); } catch (e) { st.etat = 'Stockage local plein'; } bc?.postMessage(c); }
  function startLocal() {
    st.mode = 'local'; loadLocal();
    if (!localStorage.getItem(LK + 'seed')) { const d = demo(); Object.entries(d).forEach(([c, docs]) => docs.forEach(([id, v]) => S[c].set(id, v))); COLLS.forEach(saveLocal); localStorage.setItem(LK + 'seed', '1'); }
    try { bc = new BroadcastChannel('dl-outillage'); bc.onmessage = () => { loadLocal(); st.recu = Date.now(); emit(); }; } catch (e) {}
    addEventListener('storage', e => { if (e.key?.startsWith(LK)) { loadLocal(); st.recu = Date.now(); emit(); } });
    st.etat = 'Mode local : synchronisé entre les onglets de ce navigateur'; st.synced = true; emit();
  }

  /* ---------- mode partagé ---------- */
  async function startCloud() {
    st.mode = 'cloud'; st.etat = 'Base partagée : chargement…'; let pending = new Set(COLLS);
    const timer = setTimeout(() => { if (pending.size) { st.etat = 'Base partagée injoignable pour l’instant, nouvel essai automatique…'; emit(); } }, 10000);
    COLLS.forEach(c => db.collection(c).onSnapshot(snap => {
      const m = new Map(); snap.docs.forEach(d => m.set(d.id, d.data())); S[c] = m;
      if (!snap.metadata.fromCache && pending.delete(c) && !pending.size) { clearTimeout(timer); st.synced = true; st.etat = 'Base partagée connectée : synchronisation en temps réel'; }
      if (!snap.metadata.hasPendingWrites) st.recu = Date.now();
      soon();
    }, e => { st.etat = 'Connexion perdue (' + e.code + ')'; emit(); }));
  }

  async function init() {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return startLocal();
    let to; const t = new Promise(r => to = setTimeout(() => r('timeout'), 20000));
    const r = await Promise.race([c.use('db').catch(() => null), t]); clearTimeout(to);
    if (r && r !== 'timeout') { db = r; c.use('assets').then(a => { assets = a; }).catch(() => {}); return startCloud(); }
    startLocal();
  }

  /* ---------- démonstration (clients, locations, factures, achats, historique) ---------- */
  function demo() {
    const d = (y, m, j) => `${y}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    const T = new Date(), Y = T.getFullYear(), M = T.getMonth() + 1, J = T.getDate();
    const dd = n => { const x = new Date(T); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    const base = {maj: now(), par: 'Démo', src: 'demo', demo: true};
    const cl = [['c-lemaire', 'Maçonnerie Lemaire', 'Pro', 'Maubeuge', '03 27 00 00 01'], ['c-paysages', 'Paysages du Val de Sambre', 'Pro', 'Hautmont', '03 27 00 00 02'],
      ['c-toitures', 'Toitures Avesnoises', 'Pro', 'Avesnes-sur-Helpe', '03 27 00 00 03'], ['c-carpentier', 'M. Carpentier', 'Particulier', 'Louvroil', '06 00 00 00 04'],
      ['c-elec', 'Élec Services Fourmies', 'Pro', 'Fourmies', '03 27 00 00 05'], ['c-delattre', 'Mme Delattre', 'Particulier', 'Jeumont', '06 00 00 00 06']]
      .map(([id, nom, type, ville, tel]) => [id, {...base, nom, type, ville, tel, cree: d(Y, 1, 10)}]);
    const L = (id, mat, nom, cli, cn, q, deb, j, pj, statut) => [id, {...base, mat, matNom: nom, client: cli, clientNom: cn, qte: q, debut: deb, jours: j, unite: 'jour', pu: pj, montant: q * j * pj, statut, agence: 'Louvroil', cree: deb}];
    const loc = [
      L('l-demo1', 'mini-pelleteuses-de-1-a-10-tonnes', 'Mini-pelleteuses de 1 à 10 tonnes', 'c-lemaire', 'Maçonnerie Lemaire', 1, dd(-2), 5, 168, 'en_cours'),
      L('l-demo2', 'nacelle-articulee-automotrice-diesel', 'Nacelle articulée automotrice diesel', 'c-toitures', 'Toitures Avesnoises', 1, dd(-1), 3, 190, 'en_cours'),
      L('l-demo3', 'grignoteuse-de-souche', 'Grignoteuse de souche', 'c-paysages', 'Paysages du Val de Sambre', 1, dd(2), 2, 120, 'reservee'),
      L('l-demo4', 'betonnieres', 'Bétonnières', 'c-carpentier', 'M. Carpentier', 1, dd(-9), 2, 25, 'rendue'),
      L('l-demo5', 'groupe-electrogene', 'Groupe électrogène', 'c-elec', 'Élec Services Fourmies', 2, dd(-20), 6, 55, 'rendue')];
    const F = (id, n, cli, cn, lignes, date, statut) => [id, {...base, n, client: cli, clientNom: cn, lignes, remise: 0, date, statut, cree: date}];
    const fac = [F('f-402', 'F-2026-402', 'c-lemaire', 'Maçonnerie Lemaire', [{p: 'Mini-pelleteuse 1,7 t', q: 4, u: 'jour', pu: 140}, {p: 'Livraison aller-retour', q: 1, u: 'forfait', pu: 90}], dd(-4), 'Payée'),
      F('f-401', 'F-2026-401', 'c-carpentier', 'M. Carpentier', [{p: 'Bétonnières', q: 2, u: 'jour', pu: 20.83}], dd(-7), 'En attente'),
      F('f-396', 'F-2026-396', 'c-elec', 'Élec Services Fourmies', [{p: 'Groupe électrogène', q: 12, u: 'jour', pu: 45.83}], dd(-14), 'En retard')];
    const dev = [['d-118', {...base, n: 'D-2026-118', client: 'c-paysages', clientNom: 'Paysages du Val de Sambre', lignes: [{p: 'Mini-pelleteuses de 1 à 10 tonnes', q: 3, u: 'jour', pu: 140}, {p: 'Plaques vibrantes', q: 3, u: 'jour', pu: 37.5}], remise: 5, date: dd(-1), statut: 'En attente', cree: dd(-1)}]];
    const ach = [['a-1', 'Fournisseur pièces', 'Pièces et entretien', 1240, 'achat', dd(-1)], ['a-2', 'Station carburant', 'Carburant', 860, 'achat', dd(-4)], ['a-3', 'Grossiste outillage', 'Consommables', 615, 'achat', dd(-7)], ['a-4', 'Constructeur nacelles', 'Matériel', 22400, 'investissement', dd(-21)]]
      .map(([id, fournisseur, poste, montant, type, date]) => [id, {...base, fournisseur, poste, montant, type, date, cree: date}]);
    const us = [['u-david', 'David L.', 'david', 'Administrateur', 'Louvroil'], ['u-louvroil', 'Comptoir Louvroil', 'comptoir.louvroil', 'Vendeur', 'Louvroil'], ['u-fourmies', 'Comptoir Fourmies', 'comptoir.fourmies', 'Vendeur', 'Fourmies'], ['u-atelier', 'Atelier', 'atelier', 'Technicien', 'Louvroil']]
      .map(([id, nom, ident, role, ag]) => [id, {...base, nom, ident, role, ag, cree: d(Y, 1, 2)}]);
    // Historique mensuel avant la mise en service (CA, achats, investissements HT, en €)
    const hist = [['h-' + Y, {...base, annee: Y, ca: [38200, 41100, 52400, 61300, 68100, 72400, 66200, 58100, 70300, 64500, 55800, 0].map((v, i) => i < M - 1 ? v : 0),
      achats: [14100, 13400, 19200, 22300, 24600, 25100, 23200, 20400, 24300, 22100, 19300, 0].map((v, i) => i < M - 1 ? v : 0),
      invest: [0, 12500, 0, 0, 35800, 0, 0, 8200, 0, 0, 0, 0].map((v, i) => i < M - 1 ? v : 0), note: 'Historique d’exemple jusqu’au mois dernier'}]];
    const ecr = [['e-demo1', {...base, type: 'achat', date: dd(-3), piece: 'A-ENT-0412', tiers: 'Grossiste entretien', libelle: 'Produits d’entretien atelier (dégraissant, absorbant)', compte: '606300', ht: 186.4, taux: 20, mode: 'Carte bancaire', regle: true, cree: dd(-3)}],
      ['e-demo2', {...base, type: 'vente', date: dd(-2), piece: 'V-CPT-0087', tiers: 'Client comptoir', libelle: 'Vente débroussailleuse au comptoir', compte: '707000', ht: 349, taux: 20, mode: 'Carte bancaire', regle: true, cree: dd(-2)}]];
    return {clients: cl, locations: loc, factures: fac, devis: dev, achats: ach, users: us, historique: hist, ecritures: ecr};
  }
  async function loadDemo() { const d = demo(); for (const [c, docs] of Object.entries(d)) for (const [id, v] of docs) { if (!S[c].has(id)) { const {maj, par, src, ...rest} = v; await put(c, id, {...rest, demo: true}); } } }
  async function clearDemo() { for (const c of COLLS) for (const [id, v] of [...S[c]]) if (v.demo) await del(c, id); }

  /* ---------- test de synchronisation : aller-retour dans la base ---------- */
  async function pingTest() {
    if (st.mode === 'local') { const t0 = performance.now(); await put('messages', 'test-sync', {nom: 'Test', texte: 'Test de synchronisation', test: true}); await del('messages', 'test-sync'); return {ms: Math.round(performance.now() - t0), mode: 'local'}; }
    if (st.mode !== 'cloud') throw new Error('Base non connectée');
    const id = 'ping-' + Date.now().toString(36), ref = db.collection('messages').doc(id), t0 = performance.now();
    await ref.set({test: true, texte: 'Test de synchronisation', maj: now(), par: who.nom, src: who.src});
    const back = await ref.get(); const ms = Math.round(performance.now() - t0);
    await ref.delete(); return {ms, mode: 'cloud', ok: back.exists};
  }

  const api = {st, S, items, item, list, get, put, patch, del, add, media, uid, now, loadDemo, clearDemo, pingTest, demo,
    on(f) { subs.add(f); return () => subs.delete(f); }, setWho(w) { who = {...who, ...w}; }, who: () => who,
    canUpload: () => !!assets, actives};
  if (typeof document !== 'undefined') setTimeout(init, 0);
  return api;
})();
