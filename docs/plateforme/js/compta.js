/* Comptabilité : écritures automatiques (factures de location et de vente, achats, encaissements) + saisie manuelle,
   journaux, grand livre, balance, TVA, export FEC (format légal) et CSV. Plan comptable général français. */
window.ComptaView = (() => {
  const {esc, eur, fd, today, toast, tot, MOIS, C} = DLU;
  const root = document.getElementById('comptaRoot');
  const SIREN = '431311133';
  const PCG = {
    '215400': 'Matériel industriel', '401000': 'Fournisseurs', '404000': 'Fournisseurs d’immobilisations', '411000': 'Clients',
    '445620': 'TVA déductible sur immobilisations', '445660': 'TVA déductible sur biens et services', '445710': 'TVA collectée', '512000': 'Banque', '530000': 'Caisse',
    '601000': 'Achats de matières premières', '602200': 'Fournitures consommables', '606100': 'Eau et électricité', '606220': 'Carburants',
    '606300': 'Produits d’entretien et petit équipement', '606400': 'Fournitures administratives', '607000': 'Achats de marchandises', '611000': 'Sous-traitance',
    '613500': 'Locations mobilières', '615500': 'Entretien et réparations du matériel', '616000': 'Assurances', '622600': 'Honoraires', '624100': 'Transports sur achats',
    '625100': 'Déplacements', '626000': 'Frais postaux et télécommunications', '627000': 'Services bancaires',
    '706000': 'Prestations de services (locations)', '707000': 'Ventes de marchandises', '708500': 'Ports et frais facturés (livraison)', '758000': 'Produits divers'};
  const VENTE_C = ['706000', '707000', '708500', '758000'];
  const ACHAT_C = ['606300', '615500', '602200', '606220', '607000', '601000', '606100', '606400', '611000', '613500', '616000', '622600', '624100', '625100', '626000', '627000', '215400'];
  const POSTE = {'Pièces et entretien': '615500', 'Carburant': '606220', 'Consommables': '602200', 'Transport': '624100', 'Assurances': '616000', 'Sous-traitance': '611000', 'Matériel': '215400', 'Produits d’entretien': '606300'};
  const JNL = {VT: 'Journal des ventes', AC: 'Journal des achats', BQ: 'Journal de banque', CA: 'Journal de caisse', OD: 'Opérations diverses'};
  const r2 = n => Math.round((+n || 0) * 100) / 100;
  let me = JSON.parse(sessionStorage.getItem('dl-dash-me') || 'null'), sec = 'tdb', booted = false, per = String(new Date().getFullYear()), jf = '', acc = '411000', kind = 'achat', just = null;

  /* ---------- génération des écritures ---------- */
  function pieces() {
    const P = [];
    const push = (jnl, date, piece, lib, lines, src, ref) => P.push({jnl, date: String(date || '').slice(0, 10), piece, lib, lines: lines.filter(l => l.d || l.c), src, ref});
    DLS.list('factures').forEach(f => { const t = tot(f), ht = r2(t.ht), tva = r2(t.ttc) - r2(t.ht), cpt = f.nature === 'vente' ? '707000' : '706000', aux = 'C' + String(f.client || f.clientNom || '').replace(/[^\w]/g, '').slice(0, 12).toUpperCase();
      push('VT', f.date, f.n, `Facture ${f.n} ${f.clientNom || ''}`, [{c: '411000', aux, auxL: f.clientNom, d: r2(t.ttc)}, {c: cpt, cr: ht}, {c: '445710', cr: r2(tva)}].map(fix), 'auto', 'Facture ' + f.n);
      if (f.statut === 'Payée') push('BQ', f.payee || f.date, f.n, `Règlement ${f.n} ${f.clientNom || ''}`, [{c: '512000', d: r2(t.ttc)}, {c: '411000', aux, auxL: f.clientNom, cr: r2(t.ttc)}].map(fix), 'auto', 'Encaissement ' + f.n); });
    DLS.list('achats').forEach(a => { const inv = a.type === 'investissement', ht = r2(a.montant), rate = a.tva ?? (a.poste === 'Assurances' ? 0 : 20), tva = r2(ht * rate / 100), cpt = inv ? '215400' : (POSTE[a.poste] || '602200'), tiers = inv ? '404000' : '401000', aux = 'F' + String(a.fournisseur || '').replace(/[^\w]/g, '').slice(0, 12).toUpperCase(), ref = 'A' + a.id.slice(-6).toUpperCase();
      push('AC', a.date, ref, `${a.fournisseur} · ${a.poste}`, [{c: cpt, d: ht}, {c: inv ? '445620' : '445660', d: tva}, {c: tiers, aux, auxL: a.fournisseur, cr: r2(ht + tva)}].map(fix), 'auto', inv ? 'Investissement' : 'Achat');
      if (a.regle !== false) push('BQ', a.date, ref, `Règlement ${a.fournisseur}`, [{c: tiers, aux, auxL: a.fournisseur, d: r2(ht + tva)}, {c: '512000', cr: r2(ht + tva)}].map(fix), 'auto', 'Décaissement'); });
    DLS.list('ecritures').forEach(e => { const ht = r2(e.ht), tva = r2(ht * (+e.taux || 0) / 100), ttc = r2(ht + tva), aux = (e.type === 'vente' ? 'C' : 'F') + String(e.tiers || 'DIVERS').replace(/[^\w]/g, '').slice(0, 12).toUpperCase(), tre = e.mode === 'Espèces' ? '530000' : '512000', jt = e.mode === 'Espèces' ? 'CA' : 'BQ';
      if (e.type === 'vente') { push('VT', e.date, e.piece, e.libelle, [{c: '411000', aux, auxL: e.tiers, d: ttc}, {c: e.compte, cr: ht}, {c: '445710', cr: tva}].map(fix), 'manuel', 'Saisie', e.id);
        if (e.regle) push(jt, e.date, e.piece, 'Règlement ' + e.libelle, [{c: tre, d: ttc}, {c: '411000', aux, auxL: e.tiers, cr: ttc}].map(fix), 'manuel', 'Saisie', e.id); }
      else { const inv = e.compte === '215400', tiers = inv ? '404000' : '401000';
        push('AC', e.date, e.piece, e.libelle, [{c: e.compte, d: ht}, {c: inv ? '445620' : '445660', d: tva}, {c: tiers, aux, auxL: e.tiers, cr: ttc}].map(fix), 'manuel', 'Saisie', e.id);
        if (e.regle) push(jt, e.date, e.piece, 'Règlement ' + e.libelle, [{c: tiers, aux, auxL: e.tiers, d: ttc}, {c: tre, cr: ttc}].map(fix), 'manuel', 'Saisie', e.id); } });
    DLS.list('imports').forEach(lot => (lot.pieces || []).forEach(q => { (q.l || []).forEach(l => { if (l[1] && !IMPL.has(l[0])) IMPL.set(l[0], l[1]); });
      P.push({jnl: q.j, jnlL: q.jl, date: q.dt, piece: q.pc, lib: q.lb, lines: q.l.map(l => ({c: l[0], cL: l[1], aux: l[2] || '', auxL: l[3] || '', d: r2(l[4]), cr: r2(l[5])})), src: 'import', ref: lot.logiciel, lot: lot.id}); }));
    P.sort((a, b) => a.date.localeCompare(b.date) || a.jnl.localeCompare(b.jnl));
    const n = {}; P.forEach(p => { n[p.jnl] = (n[p.jnl] || 0) + 1; p.num = `${p.jnl}${String(n[p.jnl]).padStart(5, '0')}`; });
    return P;
  }
  const IMPL = new Map(), libC = c => PCG[c] || IMPL.get(c) || '';
  const fix = l => ({c: l.c, aux: l.aux || '', auxL: l.auxL || '', d: r2(l.d), cr: r2(l.cr)});
  const inPer = d => !per || d.startsWith(per);
  const lignes = () => pieces().filter(p => inPer(p.date)).flatMap(p => p.lines.map(l => ({...l, p})));
  const solde = (L, pre) => L.filter(l => l.c.startsWith(pre)).reduce((s, l) => s + l.d - l.cr, 0);

  /* ---------- connexion (même compte que le dashboard) ---------- */
  function login() {
    root.innerHTML = `<section class="ds-splash"><div class="stage"></div><div class="side"><div class="kick">Comptabilité</div><h1>DL Outillage<br>comptabilité</h1>
      <ul class="side-list"><li>Locations, ventes et achats passés automatiquement en écritures</li><li>Saisie manuelle : produits d’entretien, carburant, frais, ventes au comptoir</li><li>Journaux, grand livre, balance, déclaration de TVA</li><li>Export FEC et CSV vers votre logiciel ou votre expert-comptable</li></ul>
      <form class="login plate"><h2>Connexion</h2><label for="cl-id">Identifiant</label><input id="cl-id" required placeholder="ex. david"><label for="cl-pw">Mot de passe</label><input id="cl-pw" type="password" required>
      <p class="err" aria-live="polite"></p><button class="btn red" style="width:100%">Se connecter</button><p class="small mute" style="margin:12px 0 0">Même compte que le dashboard. Version de test : le mot de passe n’est pas vérifié.</p></form></div></section>`;
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.stage'), {dist: 11});
    root.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const id = root.querySelector('#cl-id').value.trim().toLowerCase(), err = root.querySelector('.err');
      if (root.querySelector('#cl-pw').value.length < 4) { err.textContent = 'Mot de passe trop court (4 caractères minimum).'; return; }
      const us = DLS.list('users'), u = us.find(x => String(x.ident).toLowerCase() === id); if (!u && us.length) { err.textContent = 'Identifiant inconnu.'; return; }
      me = u ? {id: u.id, nom: u.nom, role: u.role} : {id: '', nom: id, role: 'Administrateur'}; sessionStorage.setItem('dl-dash-me', JSON.stringify(me)); shell(); });
  }
  const SECS = [['import', '⬆ Importer votre ancienne compta'], ['tdb', 'Tableau de bord'], ['saisie', 'Saisir une pièce'], ['journal', 'Journaux'], ['gl', 'Grand livre'], ['balance', 'Balance'], ['tva', 'TVA'], ['export', 'Export comptable']];
  function shell() {
    root.innerHTML = `<div class="ds"><aside><div class="brand"><span class="l3d" aria-hidden="true"></span><span>DL Outillage<small>Comptabilité</small></span></div><nav></nav>
      <div class="me"><span class="sync"></span>${esc(me.nom)} · ${esc(me.role)}<a href="#dashboard" style="display:block;padding:6px 0;color:var(--ink)">Aller au dashboard</a><button class="lo">Se déconnecter</button></div></aside><main id="cmain"></main></div>`;
    root.querySelector('.lo').onclick = () => { me = null; booted = false; DLT.logout(); };
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.brand .l3d'), {mini: true, intro: false});
    root.querySelector('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sec = b.dataset.s; draw(); scrollTo(0, 0); } });
    draw();
  }
  const years = () => { const s = new Set([String(new Date().getFullYear())]); pieces().forEach(p => p.date && s.add(p.date.slice(0, 4))); return [...s].sort().reverse(); };
  const perSel = () => { const y = years(), opts = [...y.map(v => [v, 'Exercice ' + v]), ...y.flatMap(v => MOIS.map((m, i) => [`${v}-${String(i + 1).padStart(2, '0')}`, `${m} ${v}`]))];
    return `<select class="per" aria-label="Période">${opts.map(([v, l]) => `<option value="${v}" ${v === per ? 'selected' : ''}>${l}</option>`).join('')}</select>`; };
  const head = (t, extra = '') => `<div class="hd"><div><h1>${t}</h1><span class="small mute"><i class="dot ${DLS.st.synced ? 'on' : ''}"></i>Écritures à jour en direct depuis le dashboard et l’application</span></div><div class="acts">${extra}${perSel()}</div></div>`;
  const srcChip = p => p.src === 'import' ? `<span class="chip ok">Import · ${esc(p.ref)}</span>` : p.src === 'auto' ? `<span class="chip info">Auto · ${esc(p.ref)}</span>` : `<span class="chip warn">Saisie</span>`;

  const R = {};
  R.tdb = m => {
    const L = lignes(), prod = -solde(L, '7'), chg = solde(L, '6'), tvaC = -solde(L, '44571'), tvaD = solde(L, '4456'), banque = solde(L, '512') + solde(L, '53'), cli = solde(L, '411'), fou = -(solde(L, '401') + solde(L, '404'));
    const Y = per.slice(0, 4), byM = (pre, sg) => MOIS.map((_, i) => { const k = `${Y}-${String(i + 1).padStart(2, '0')}`; return Math.max(0, sg * pieces().filter(p => p.date.startsWith(k)).flatMap(p => p.lines).filter(l => l.c.startsWith(pre)).reduce((s, l) => s + l.d - l.cr, 0)); });
    m.innerHTML = head(`Résultat ${per.length === 4 ? 'de l’exercice ' + per : 'du mois'} : ${eur(prod - chg)}`) + (DLS.list('imports').length ? '' : `<div class="pan imp-ban"><div><b>Vous changez de logiciel ?</b> Reprenez votre historique depuis Ciel, EBP, Sage, Quadra, Cegid, Pennylane, Excel… en important votre fichier FEC ou CSV.</div><button class="btn red" data-s2="import">⬆ Importer depuis votre ancienne comptabilité</button></div>`) + `<div class="kpis">
      <div class="kpi"><span>Produits HT</span><b>${eur(prod)}</b><small>locations et ventes</small></div><div class="kpi"><span>Charges HT</span><b>${eur(chg)}</b><small>achats et frais</small></div>
      <div class="kpi"><span>${tvaC - tvaD < 0 ? 'Crédit de TVA' : 'TVA à payer'}</span><b>${eur(Math.abs(tvaC - tvaD))}</b><small>collectée ${eur(tvaC)} · déductible ${eur(tvaD)}</small></div><div class="kpi"><span>Flux de trésorerie</span><b>${eur(banque)}</b><small>encaissements moins décaissements, hors solde d’ouverture</small></div>
      <div class="kpi"><span>Clients à encaisser</span><b>${eur(cli)}</b><small>compte 411</small></div><div class="kpi"><span>Fournisseurs à payer</span><b>${eur(Math.abs(fou) < .005 ? 0 : fou)}</b><small>comptes 401 et 404</small></div></div>
      <div class="cols"><div class="pan"><h3>Produits et charges ${Y} <span class="small mute">€ HT, écritures de la plateforme</span></h3>${DLU.legend([{nom: 'Produits', color: C[0]}, {nom: 'Charges', color: C[1]}])}<div class="fig tall" id="cc1"></div></div>
      <div class="pan"><h3>Dernières pièces</h3>${pieces().reverse().slice(0, 10).map(p => `<div class="li"><span style="flex:1"><b>${esc(p.num)}</b> · ${esc(p.lib)}<br><small class="mute">${fd(p.date)}</small></span><span style="text-align:right"><b>${eur(p.lines.reduce((s, l) => s + l.d, 0), 2)}</b><br>${srcChip(p)}</span></div>`).join('') || '<p class="mute small">Aucune pièce.</p>'}</div></div>`;
    DLU.bars(m.querySelector('#cc1'), MOIS, [{nom: 'Produits', data: byM('7', -1), color: C[0]}, {nom: 'Charges', data: byM('6', 1), color: C[1]}], {eur: true, k: true, titre: 'Produits et charges par mois'});
  };
  /* ---------- import depuis l’ancienne comptabilité ---------- */
  const LOGS = [
    ['ciel', 'Ciel Compta', 'fec', 'Dans Ciel Compta, ouvrez le menu des exports et choisissez « Fichier des écritures comptables (FEC) ». Sélectionnez l’exercice, puis enregistrez le fichier .txt.'],
    ['ebp', 'EBP Compta', 'fec', 'Dans EBP Compta, utilisez l’export « Fichier des écritures comptables (FEC) » (rubrique fiscale ou utilitaires), choisissez l’exercice et enregistrez le fichier .txt.'],
    ['sage50', 'Sage 50 / Sage 100', 'fec', 'Dans Sage, lancez l’export du « Fichier des écritures comptables » (FEC) pour l’exercice voulu et enregistrez le fichier .txt.'],
    ['quadra', 'Quadra (Cegid)', 'fec', 'Dans Quadra, générez le FEC de l’exercice depuis les éditions fiscales, puis enregistrez le fichier .txt.'],
    ['cegid', 'Cegid (Loop, Expert)', 'fec', 'Dans Cegid, utilisez l’export « Fichier des écritures comptables » (FEC) et enregistrez le fichier .txt.'],
    ['acd', 'ACD', 'fec', 'Dans ACD, générez le fichier FEC de l’exercice depuis les exports fiscaux, puis enregistrez le fichier .txt.'],
    ['pennylane', 'Pennylane', 'fec', 'Dans Pennylane, rubrique Comptabilité, choisissez Exports puis « FEC », sélectionnez l’exercice et téléchargez le fichier.'],
    ['tiime', 'Tiime, Indy, Freebe', 'fec', 'Dans votre logiciel en ligne, cherchez l’export « FEC » (Fichier des écritures comptables) dans les exports comptables et téléchargez-le.'],
    ['quickbooks', 'QuickBooks', 'fec', 'Dans QuickBooks, rapports puis export « Fichier des écritures comptables (FEC) » pour l’exercice, au format .txt.'],
    ['odoo', 'Odoo', 'fec', 'Dans Odoo Comptabilité, menu Rapports puis « FEC », choisissez les dates et téléchargez le fichier.'],
    ['excel', 'Excel, Google Sheets, CSV', 'csv', 'Enregistrez votre tableau au format CSV (séparateur point-virgule) avec une ligne d’en-tête : Journal ; Date ; Pièce ; Compte ; Libellé ; Débit ; Crédit (colonnes Intitulé du compte, Tiers et N° écriture facultatives).'],
    ['autre', 'Autre logiciel', 'fec', 'Tous les logiciels comptables vendus en France savent produire le FEC (obligation légale, article A47 A-1 du LPF). Demandez l’export « FEC » ou « Fichier des écritures comptables ». À défaut, un export CSV avec Journal, Date, Compte, Libellé, Débit, Crédit fonctionne aussi.']];
  let imp = {log: 'ciel', prev: null, busy: false};
  const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const amt = s => { s = String(s ?? '').trim().replace(/\s| /g, ''); if (!s) return 0; if (/,\d{1,}$/.test(s) && s.includes('.')) s = s.replace(/\./g, ''); s = s.replace(',', '.'); const v = parseFloat(s); return isNaN(v) ? NaN : v; };
  const dte = s => { s = String(s || '').trim(); let m;
    if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) return `${m[1]}-${m[2]}-${m[3]}`;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
    if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/))) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    return ''; };
  function splitRow(line, sep) { if (sep !== ';' && sep !== ',') return line.split(sep); const out = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur); return out; }
  const SYN = {jc: ['journalcode', 'journal', 'codejournal', 'jnl', 'jour'], jl: ['journallib', 'libellejournal', 'intitulejournal'], num: ['ecriturenum', 'numecriture', 'necriture', 'numeroecriture', 'nmouvement', 'mouvement', 'numero'],
    dt: ['ecrituredate', 'date', 'dateecriture', 'datepiece'], c: ['comptenum', 'compte', 'numcompte', 'numerocompte', 'comptegeneral', 'ncompte'], cl: ['comptelib', 'intituleducompte', 'intitulecompte', 'libellecompte', 'nomcompte'],
    an: ['compauxnum', 'compteauxiliaire', 'auxiliaire', 'compteaux', 'tiers'], al: ['compauxlib', 'libelletiers', 'nomtiers', 'intituleauxiliaire'], pc: ['pieceref', 'piece', 'numpiece', 'npiece', 'reference', 'ref'],
    lb: ['ecriturelib', 'libelle', 'libelleecriture', 'intitule'], d: ['debit', 'montantdebit'], cr: ['credit', 'montantcredit'], mt: ['montant'], sn: ['sens']};
  function parse(text, name) {
    text = text.replace(/^﻿/, ''); const lines = text.split(/\r?\n/).filter(l => l.trim()); if (lines.length < 2) throw new Error('Le fichier est vide ou ne contient qu’une ligne.');
    const h0 = lines[0], sep = ['\t', '|', ';', ','].map(s => [s, h0.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const H = splitRow(h0, sep).map(nrm), col = k => { for (const s of SYN[k]) { const i = H.indexOf(s); if (i >= 0) return i; } return -1; }, I = {}; Object.keys(SYN).forEach(k => I[k] = col(k));
    const isFec = H.includes('journalcode') && H.includes('comptenum') && H.includes('ecriturenum');
    const miss = [['dt', 'Date'], ['c', 'Compte']].filter(([k]) => I[k] < 0).map(([, l]) => l); if (I.d < 0 && I.mt < 0) miss.push('Débit / Crédit');
    if (miss.length) throw new Error('Colonnes introuvables : ' + miss.join(', ') + '. Vérifiez que la première ligne contient les en-têtes (voir le format attendu).');
    const warn = [], rows = []; let bad = 0;
    lines.slice(1).forEach((ln, k) => { const r = splitRow(ln, sep), v = i => i >= 0 ? String(r[i] ?? '').trim() : '';
      let d = I.d >= 0 ? amt(v(I.d)) : 0, cr = I.cr >= 0 ? amt(v(I.cr)) : 0;
      if (I.d < 0 && I.mt >= 0) { const m = amt(v(I.mt)), s = v(I.sn).toUpperCase(); if (s.startsWith('C') || s === '-1') { cr = m; d = 0; } else { d = m; cr = 0; } }
      const date = dte(v(I.dt)), c = v(I.c).replace(/\s/g, '');
      if (!date || !c || isNaN(d) || isNaN(cr)) { bad++; if (bad <= 3) warn.push(`Ligne ${k + 2} ignorée (date, compte ou montant illisible).`); return; }
      if (!d && !cr) return;
      rows.push({j: (v(I.jc) || 'OD').toUpperCase().slice(0, 6), jl: v(I.jl), num: v(I.num), dt: date, c, cl: v(I.cl), an: v(I.an), al: v(I.al), pc: v(I.pc), lb: v(I.lb), d: r2(d), cr: r2(cr)}); });
    if (bad > 3) warn.push(`… ${bad} lignes ignorées au total.`);
    if (!rows.length) throw new Error('Aucune écriture lisible dans ce fichier.');
    const G = new Map(); rows.forEach(r => { const k = r.j + '|' + (r.num || r.dt + '|' + r.pc); if (!G.has(k)) G.set(k, {j: r.j, jl: r.jl, dt: r.dt, pc: r.pc || r.num, lb: r.lb, l: []}); G.get(k).l.push([r.c, r.cl, r.an, r.al, r.d, r.cr]); });
    const pcs = [...G.values()], td = r2(rows.reduce((s, r) => s + r.d, 0)), tc = r2(rows.reduce((s, r) => s + r.cr, 0));
    const deseq = pcs.filter(p => Math.abs(p.l.reduce((s, l) => s + l[4] - l[5], 0)) > .01).length; if (deseq) warn.push(`${deseq} écriture(s) non équilibrée(s) (débit différent du crédit) : vérifiez l’export.`);
    const ds = rows.map(r => r.dt).sort();
    return {fichier: name, format: isFec ? 'FEC' : sep === '\t' || sep === '|' ? 'Texte tabulé' : 'CSV', rows, pieces: pcs, td, tc, du: ds[0], au: ds[ds.length - 1], comptes: new Set(rows.map(r => r.c)).size, journaux: [...new Set(rows.map(r => r.j))], warn};
  }
  R.import = m => {
    const L = LOGS.find(l => l[0] === imp.log), lots = DLS.list('imports').sort((a, b) => String(b.cree).localeCompare(String(a.cree))), pv = imp.prev;
    m.innerHTML = head('Importer votre ancienne comptabilité') + `<div class="pan imp-intro"><h3>Reprenez votre historique en 3 étapes</h3><ol class="imp-steps">
      <li><b>Choisissez votre logiciel actuel</b> dans la liste ci-dessous.</li><li><b>Exportez le fichier indiqué</b> depuis ce logiciel (le plus souvent le FEC, format officiel lisible par tous les logiciels comptables français).</li><li><b>Importez-le ici</b> : un aperçu s’affiche, vous vérifiez, puis vous validez. Vos écritures rejoignent les journaux, le grand livre, la balance et la TVA.</li></ol>
      <p class="small mute">Compatibilité dans les deux sens : cette comptabilité lit le FEC et le CSV, et exporte le FEC (onglet Export comptable) que tous les logiciels du marché et votre expert-comptable savent importer.</p></div>
      <div class="cols"><div class="pan"><h3>1. Votre logiciel</h3><div class="imp-logs">${LOGS.map(([k, n]) => `<button class="imp-log ${k === imp.log ? 'on' : ''}" data-ilog="${k}">${esc(n)}</button>`).join('')}</div>
        <h3 style="margin-top:18px">2. Le fichier à exporter</h3><p><span class="chip ${L[2] === 'fec' ? 'info' : 'warn'}">${L[2] === 'fec' ? 'FEC · Fichier des écritures comptables (.txt)' : 'CSV (.csv), séparateur point-virgule'}</span></p><p>${esc(L[3])}</p>
        ${L[2] === 'fec' ? '<p class="small mute">Le FEC contient 18 colonnes normalisées (JournalCode, JournalLib, EcritureNum, EcritureDate, CompteNum, CompteLib, CompAuxNum, CompAuxLib, PieceRef, PieceDate, EcritureLib, Debit, Credit…), séparées par des tabulations ou des barres verticales.</p>' : '<p class="small mute">Exemple de ligne : <code>VT;15/03/2026;F2026-041;706000;Location nacelle;;250,00</code></p>'}
        <h3 style="margin-top:18px">3. Importer</h3><label class="btn red imp-file">⬆ Importer depuis votre ancienne comptabilité<input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" data-ifile hidden></label>
        <p class="small">Pour essayer : <a href="exemples/FEC-exemple.txt" download style="color:var(--red)">fichier FEC d’exemple</a> · <a href="exemples/export-exemple.csv" download style="color:var(--red)">fichier CSV d’exemple</a></p><p class="small mute" aria-live="polite">${imp.busy ? 'Lecture du fichier…' : ''}</p></div>
      <div class="pan"><h3>Imports déjà réalisés</h3>${lots.length ? lots.map(l => `<div class="li"><span style="flex:1"><b>${esc(l.logiciel)}</b> · ${esc(l.fichier)}<br><small class="mute">${(l.pieces || []).length} écritures · du ${fd(l.du)} au ${fd(l.au)} · importé le ${fd(String(l.cree).slice(0, 10))}</small></span><button class="btn sm ghost" data-idel="${l.id}">Retirer</button></div>`).join('') : '<p class="small mute">Aucun import pour l’instant.</p>'}</div></div>
      ${pv ? `<div class="pan imp-prev"><h3>Aperçu avant validation · ${esc(pv.fichier)}</h3><div class="kpis">
        <div class="kpi"><span>Format reconnu</span><b>${esc(pv.format)}</b><small>${esc(LOGS.find(l => l[0] === imp.log)[1])}</small></div><div class="kpi"><span>Écritures</span><b>${pv.pieces.length}</b><small>${pv.rows.length} lignes</small></div>
        <div class="kpi"><span>Période</span><b style="font-size:18px">${fd(pv.du)} → ${fd(pv.au)}</b><small>${pv.journaux.length} journaux · ${pv.comptes} comptes</small></div><div class="kpi"><span>Total débit / crédit</span><b style="font-size:18px">${eur(pv.td, 2)}</b><small style="color:${Math.abs(pv.td - pv.tc) < .01 ? 'var(--ok)' : 'var(--red)'}">${Math.abs(pv.td - pv.tc) < .01 ? '✓ équilibré' : 'écart ' + eur(pv.td - pv.tc, 2)}</small></div></div>
        ${pv.warn.map(w => `<p class="small" style="color:var(--warn)">⚠ ${esc(w)}</p>`).join('')}
        <div class="scroll"><table><thead><tr><th>Journal</th><th>Date</th><th>Pièce</th><th>Compte</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th></tr></thead><tbody>${pv.rows.slice(0, 20).map(r => `<tr><td>${esc(r.j)}</td><td>${fd(r.dt)}</td><td>${esc(r.pc || r.num)}</td><td><b>${esc(r.c)}</b> <small class="mute">${esc(r.cl || libC(r.c))}</small></td><td>${esc(r.lb)}</td><td class="num">${r.d ? eur(r.d, 2) : ''}</td><td class="num">${r.cr ? eur(r.cr, 2) : ''}</td></tr>`).join('')}</tbody></table></div>
        ${pv.rows.length > 20 ? `<p class="small mute">… et ${pv.rows.length - 20} autres lignes.</p>` : ''}
        <div class="acts" style="margin-top:12px"><button class="btn red" data-iok>Valider l’import (${pv.pieces.length} écritures)</button><button class="btn ghost" data-ino>Annuler</button></div></div>` : ''}`;
  };
  R.saisie = m => {
    const comptes = kind === 'vente' ? VENTE_C : ACHAT_C, man = DLS.list('ecritures').slice(0, 15);
    m.innerHTML = head('Saisir une pièce') + `<div class="pan"><div class="seg">${[['achat', 'Achat ou dépense'], ['vente', 'Vente ou recette']].map(([k, l]) => `<button data-kind="${k}" ${kind === k ? 'aria-pressed="true"' : ''}>${l}</button>`).join('')}</div>
      <form class="sp"><div class="formgrid">
      <div><label for="s-d">Date</label><input id="s-d" type="date" value="${today()}" required></div><div><label for="s-p">N° de pièce</label><input id="s-p" required value="${kind === 'vente' ? 'V' : 'A'}-${Date.now().toString().slice(-6)}"></div>
      <div><label for="s-t">${kind === 'vente' ? 'Client' : 'Fournisseur'}</label><input id="s-t" required list="s-tl"><datalist id="s-tl">${(kind === 'vente' ? DLS.list('clients').map(c => c.nom) : [...new Set(DLS.list('achats').map(a => a.fournisseur))]).map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <div><label for="s-l">Libellé</label><input id="s-l" required placeholder="${kind === 'vente' ? 'ex. Vente débroussailleuse' : 'ex. Produits d’entretien atelier'}"></div>
      <div><label for="s-c">Compte</label><select id="s-c">${comptes.map(c => `<option value="${c}">${c} · ${esc(PCG[c])}</option>`).join('')}</select></div>
      <div class="row2"><div><label for="s-h">Montant € HT</label><input id="s-h" type="number" step="0.01" min="0" required></div><div><label for="s-v">TVA</label><select id="s-v"><option value="20">20 %</option><option value="10">10 %</option><option value="5.5">5,5 %</option><option value="0">0 %</option></select></div></div>
      <div class="row2"><div><label for="s-m">Règlement</label><select id="s-m"><option>Virement</option><option>Carte bancaire</option><option>Chèque</option><option>Prélèvement</option><option>Espèces</option></select></div><div><label class="sw" style="margin-top:38px"><input type="checkbox" id="s-r" checked><span>Déjà réglé</span></label></div></div>
      <div><label>Justificatif</label><label class="btn ghost" style="width:100%;cursor:pointer">${just ? 'Justificatif ajouté ✓' : 'Photo ou PDF'}<input type="file" accept="image/*,application/pdf" capture="environment" data-just hidden></label></div></div>
      <p class="est small" aria-live="polite"></p><button class="btn red">Enregistrer la pièce</button></form></div>
      <div class="pan"><h3>Pièces saisies à la main</h3><div class="scroll"><table><thead><tr><th>Date</th><th>Pièce</th><th>Tiers</th><th>Libellé</th><th>Compte</th><th class="num">HT</th><th class="num">TVA</th><th class="num">TTC</th><th></th></tr></thead><tbody>
      ${man.map(e => { const tv = r2(e.ht * e.taux / 100); return `<tr><td>${fd(e.date)}</td><td>${esc(e.piece)}</td><td>${esc(e.tiers)}</td><td>${esc(e.libelle)}${DLU.safeUrl(e.just) ? ` · <a href="${esc(e.just)}" target="_blank" rel="noopener">justificatif</a>` : ''}</td><td>${esc(e.compte)}</td><td class="num">${eur(e.ht, 2)}</td><td class="num">${eur(tv, 2)}</td><td class="num">${eur(r2(e.ht + tv), 2)}</td><td><button class="btn sm ghost" data-delec="${e.id}" aria-label="Supprimer">×</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="mute">Aucune pièce saisie. Les factures et les achats du dashboard sont déjà passés automatiquement.</td></tr>'}</tbody></table></div></div>`;
    const f = m.querySelector('.sp'), upd = () => { const h = +f['s-h'].value || 0, v = h * (+f['s-v'].value) / 100; f.querySelector('.est').innerHTML = `TVA ${eur(v, 2)} · TTC <b>${eur(h + v, 2)}</b> · écriture : ${kind === 'vente' ? `411 au débit, ${f['s-c'].value} et 445710 au crédit` : `${f['s-c'].value} et ${f['s-c'].value === '215400' ? '445620' : '445660'} au débit, ${f['s-c'].value === '215400' ? '404' : '401'} au crédit`}`; };
    f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
  };
  R.journal = m => {
    const P = pieces().filter(p => inPer(p.date) && (!jf || p.jnl === jf)), td = P.reduce((s, p) => s + p.lines.reduce((a, l) => a + l.d, 0), 0), tc = P.reduce((s, p) => s + p.lines.reduce((a, l) => a + l.cr, 0), 0);
    m.innerHTML = head('Journaux', `<select class="jf" aria-label="Journal"><option value="">Tous les journaux</option>${Object.entries(JNL).map(([k, l]) => `<option value="${k}" ${jf === k ? 'selected' : ''}>${k} · ${l}</option>`).join('')}</select>`) +
      `<div class="pan"><p class="small">${P.length} pièces · total débit ${eur(td, 2)} · total crédit ${eur(tc, 2)} · ${Math.abs(td - tc) < .01 ? '<b style="color:var(--ok)">équilibré</b>' : '<b style="color:var(--red)">déséquilibré</b>'}</p>
      <div class="scroll"><table class="jr"><thead><tr><th>N°</th><th>Date</th><th>Jnl</th><th>Compte</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th>Origine</th></tr></thead><tbody>
      ${P.map(p => p.lines.map((l, i) => `<tr class="${i ? '' : 'first'}"><td>${i ? '' : esc(p.num)}</td><td>${i ? '' : fd(p.date)}</td><td>${i ? '' : p.jnl}</td><td><b>${l.c}</b> <small class="mute">${esc(libC(l.c))}${l.auxL ? ' · ' + esc(l.auxL) : ''}</small></td><td>${i ? '' : esc(p.lib)}</td><td class="num">${l.d ? eur(l.d, 2) : ''}</td><td class="num">${l.cr ? eur(l.cr, 2) : ''}</td><td>${i ? '' : srcChip(p)}</td></tr>`).join('')).join('') || '<tr><td colspan="8" class="mute">Aucune écriture sur la période.</td></tr>'}</tbody></table></div></div>`;
  };
  R.gl = m => {
    const L = lignes().sort((a, b) => a.p.date.localeCompare(b.p.date)), used = [...new Set(L.map(l => l.c))].sort(); if (!used.includes(acc)) acc = used[0] || '411000';
    let run = 0; const rows = L.filter(l => l.c === acc);
    m.innerHTML = head('Grand livre', `<select class="acc" aria-label="Compte">${used.map(c => `<option value="${c}" ${c === acc ? 'selected' : ''}>${c} · ${esc(libC(c))}</option>`).join('')}</select>`) +
      `<div class="pan"><h3>${acc} · ${esc(libC(acc))}</h3><div class="scroll"><table><thead><tr><th>Date</th><th>Pièce</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th></tr></thead><tbody>
      ${rows.map(l => { run += l.d - l.cr; return `<tr><td>${fd(l.p.date)}</td><td>${esc(l.p.num)}</td><td>${esc(l.p.lib)}</td><td class="num">${l.d ? eur(l.d, 2) : ''}</td><td class="num">${l.cr ? eur(l.cr, 2) : ''}</td><td class="num"><b>${eur(run, 2)}</b></td></tr>`; }).join('') || '<tr><td colspan="6" class="mute">Aucun mouvement.</td></tr>'}</tbody></table></div></div>`;
  };
  R.balance = m => {
    const L = lignes(), map = new Map(); L.forEach(l => { const x = map.get(l.c) || {d: 0, c: 0}; x.d += l.d; x.c += l.cr; map.set(l.c, x); });
    const rows = [...map].sort((a, b) => a[0].localeCompare(b[0])), T = rows.reduce((s, [, x]) => ({d: s.d + x.d, c: s.c + x.c}), {d: 0, c: 0});
    m.innerHTML = head('Balance générale') + `<div class="pan"><div class="scroll"><table><thead><tr><th>Compte</th><th>Intitulé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde débiteur</th><th class="num">Solde créditeur</th></tr></thead><tbody>
      ${rows.map(([c, x]) => `<tr class="click" data-acc="${c}"><td><b>${c}</b></td><td>${esc(libC(c))}</td><td class="num">${eur(x.d, 2)}</td><td class="num">${eur(x.c, 2)}</td><td class="num">${x.d > x.c ? eur(x.d - x.c, 2) : ''}</td><td class="num">${x.c > x.d ? eur(x.c - x.d, 2) : ''}</td></tr>`).join('')}
      <tr><td colspan="2"><b>Total</b></td><td class="num"><b>${eur(T.d, 2)}</b></td><td class="num"><b>${eur(T.c, 2)}</b></td><td colspan="2" class="num">${Math.abs(T.d - T.c) < .01 ? '<b style="color:var(--ok)">Balance équilibrée</b>' : '<b style="color:var(--red)">Écart ' + eur(T.d - T.c, 2) + '</b>'}</td></tr></tbody></table></div></div>`;
  };
  R.tva = m => {
    const Y = per.slice(0, 4), P = pieces(), row = i => { const k = `${Y}-${String(i + 1).padStart(2, '0')}`, L = P.filter(p => p.date.startsWith(k)).flatMap(p => p.lines);
      const base = -L.filter(l => l.c.startsWith('7')).reduce((s, l) => s + l.d - l.cr, 0), col = -L.filter(l => l.c === '445710').reduce((s, l) => s + l.d - l.cr, 0), ded = L.filter(l => l.c.startsWith('4456')).reduce((s, l) => s + l.d - l.cr, 0); return {base, col, ded, net: col - ded}; };
    const rows = MOIS.map((x, i) => [x, row(i)]);
    m.innerHTML = head(`TVA ${Y}`) + `<div class="pan"><p class="small mute">Montants à reporter sur la déclaration (CA3) : base hors taxe des ventes, TVA collectée, TVA déductible sur biens, services et immobilisations.</p><div class="scroll"><table><thead><tr><th>Mois</th><th class="num">Ventes HT</th><th class="num">TVA collectée</th><th class="num">TVA déductible</th><th class="num">TVA à payer</th></tr></thead><tbody>
      ${rows.map(([x, r]) => `<tr><td>${x} ${Y}</td><td class="num">${eur(r.base, 2)}</td><td class="num">${eur(r.col, 2)}</td><td class="num">${eur(r.ded, 2)}</td><td class="num"><b style="color:${r.net < 0 ? 'var(--ok)' : 'inherit'}">${r.net < 0 ? 'Crédit ' + eur(-r.net, 2) : eur(r.net, 2)}</b></td></tr>`).join('')}</tbody></table></div></div>`;
  };
  R.export = m => {
    const P = pieces().filter(p => inPer(p.date)), n = P.reduce((s, p) => s + p.lines.length, 0);
    m.innerHTML = head('Export comptable') + `<div class="cols"><div class="pan"><h3>Exporter la période</h3><p>${P.length} pièces, ${n} lignes d’écriture.</p>
      <div class="exp"><button class="btn red" data-exp="fec">Fichier des écritures comptables (FEC)</button><p class="small mute">Le format officiel de l’administration fiscale (article A47 A-1 du LPF). Il s’importe dans les principaux logiciels comptables (Sage, EBP, Ciel, Cegid, Quadra, ACD, Pennylane, Tiime…) et chez tout expert-comptable.</p>
      <button class="btn" data-exp="csv">Journal au format CSV (Excel, tableur)</button><p class="small mute">Une ligne par écriture, séparateur point-virgule, décimales à virgule : ouvrable dans Excel ou LibreOffice, importable avec un modèle d’import dans les autres logiciels.</p>
      <button class="btn" data-exp="bal">Balance générale CSV</button></div><p class="small expout" aria-live="polite"></p></div>
      <div class="pan"><h3>Ce qui est exporté</h3><ul class="side-list"><li>Factures de location et de vente (journal VT), avec la TVA collectée</li><li>Achats, frais et investissements (journal AC), avec la TVA déductible</li><li>Encaissements et règlements (journaux BQ et CA)</li><li>Pièces saisies à la main, avec leur numéro et leur date</li></ul><p class="small mute">Comptes du plan comptable général. Comptes clients et fournisseurs détaillés en comptes auxiliaires. Faites valider le paramétrage par votre expert-comptable avant la première clôture.</p></div></div>`;
  };

  /* ---------- export ---------- */
  const num2 = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  const ymd = d => d.replace(/-/g, '');
  function fec(P) {
    const H = ['JournalCode', 'JournalLib', 'EcritureNum', 'EcritureDate', 'CompteNum', 'CompteLib', 'CompAuxNum', 'CompAuxLib', 'PieceRef', 'PieceDate', 'EcritureLib', 'Debit', 'Credit', 'EcritureLet', 'DateLet', 'ValidDate', 'Montantdevise', 'Idevise'];
    const cl = s => String(s ?? '').replace(/[\t\r\n|]/g, ' ');
    return [H.join('\t'), ...P.flatMap(p => p.lines.map(l => [p.jnl, JNL[p.jnl] || p.jnlL || p.jnl, p.num, ymd(p.date), l.c, libC(l.c), l.aux, l.auxL, p.piece, ymd(p.date), p.lib, num2(l.d), num2(l.cr), '', '', ymd(p.date), '', ''].map(cl).join('\t')))].join('\r\n') + '\r\n';
  }
  const csvq = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  function csv(P) { return '﻿' + [['Journal', 'N° écriture', 'Date', 'Compte', 'Intitulé du compte', 'Compte auxiliaire', 'Tiers', 'Pièce', 'Libellé', 'Débit', 'Crédit', 'Origine'].map(csvq).join(';'),
    ...P.flatMap(p => p.lines.map(l => [p.jnl, p.num, fd(p.date), l.c, libC(l.c), l.aux, l.auxL, p.piece, p.lib, num2(l.d), num2(l.cr), p.src === 'auto' ? p.ref : p.src === 'import' ? 'Import ' + p.ref : 'Saisie manuelle'].map(csvq).join(';')))].join('\r\n'); }
  function balCsv() { const map = new Map(); lignes().forEach(l => { const x = map.get(l.c) || {d: 0, c: 0}; x.d += l.d; x.c += l.cr; map.set(l.c, x); });
    return '﻿' + [['Compte', 'Intitulé', 'Débit', 'Crédit', 'Solde'].map(csvq).join(';'), ...[...map].sort().map(([c, x]) => [c, libC(c), num2(x.d), num2(x.c), num2(x.d - x.c)].map(csvq).join(';'))].join('\r\n'); }
  async function save(filename, data) {
    const o = root.querySelector('.expout');
    try { const d = window.claude?.use ? await window.claude.use('downloads') : null;
      if (d) { await d.save({filename, data}); o.textContent = filename + ' enregistré.'; return; } } catch (e) { if (e?.code === 'declined') { o.textContent = 'Téléchargement annulé.'; return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: 'text/plain;charset=utf-8'})); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); o.textContent = filename + ' téléchargé.';
  }

  function draw() { if (!booted || !me) return; const n = root.querySelector('nav'); n.innerHTML = SECS.map(([k, l]) => `<button data-s="${k}" ${k === sec ? 'aria-current="page"' : ''}>${l}</button>`).join('');
    const s = root.querySelector('.sync'); s.className = 'sync ' + (DLS.st.synced ? 'on' : ''); DLS.setWho({nom: me.nom, src: 'compta'});
    const m = root.querySelector('#cmain'), y = m.scrollTop; R[sec](m); m.scrollTop = y; }

  root.addEventListener('click', async e => { const t = e.target, g = s => t.closest(s);
    if (g('[data-s2]')) { sec = g('[data-s2]').dataset.s2; draw(); scrollTo(0, 0); return; }
    if (g('[data-ilog]')) { imp.log = g('[data-ilog]').dataset.ilog; draw(); return; }
    if (g('[data-ino]')) { imp.prev = null; draw(); return; }
    if (g('[data-idel]')) { DLS.del('imports', g('[data-idel]').dataset.idel).then(() => toast('Import retiré')); return; }
    if (g('[data-iok]') && imp.prev) { const pv = imp.prev, L = LOGS.find(l => l[0] === imp.log);
      try { await DLS.add('imports', {logiciel: L[1], format: pv.format, fichier: pv.fichier, du: pv.du, au: pv.au, td: pv.td, tc: pv.tc, pieces: pv.pieces.map(p => ({j: p.j, jl: p.jl, dt: p.dt, pc: p.pc, lb: p.lb, l: p.l}))}, 'imp');
        toast(`${pv.pieces.length} écritures importées`); imp.prev = null; per = pv.au.slice(0, 4); sec = 'journal'; draw(); } catch (er) { toast('Échec de l’import : ' + er.message); } return; }
    if (g('[data-kind]')) { kind = g('[data-kind]').dataset.kind; just = null; draw(); return; }
    if (g('tr[data-acc]')) { acc = g('tr[data-acc]').dataset.acc; sec = 'gl'; draw(); return; }
    if (g('[data-delec]')) { DLS.del('ecritures', g('[data-delec]').dataset.delec).then(() => toast('Pièce supprimée')); return; }
    if (g('[data-exp]')) { const k = g('[data-exp]').dataset.exp, P = pieces().filter(p => inPer(p.date)), end = per.length === 4 ? per + '1231' : ymd(per + '-28');
      if (k === 'fec') save(`${SIREN}FEC${end}.txt`, fec(P)); if (k === 'csv') save(`journal-dl-outillage-${per}.csv`, csv(P)); if (k === 'bal') save(`balance-dl-outillage-${per}.csv`, balCsv()); } });
  root.addEventListener('change', async e => { const t = e.target;
    if (t.matches('[data-ifile]') && t.files[0]) { const f = t.files[0]; imp.busy = true; draw();
      try { const buf = await f.arrayBuffer(); let txt = new TextDecoder('utf-8', {fatal: true}).decode(buf).toString(); imp.prev = parse(txt, f.name); }
      catch (er) { if (er instanceof TypeError) { try { imp.prev = parse(new TextDecoder('windows-1252').decode(await f.arrayBuffer()), f.name); } catch (e2) { imp.prev = null; toast(e2.message); } } else { imp.prev = null; toast(er.message); } }
      imp.busy = false; draw(); root.querySelector('.imp-prev')?.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
    if (t.classList.contains('per')) { per = t.value; draw(); } if (t.classList.contains('jf')) { jf = t.value; draw(); } if (t.classList.contains('acc')) { acc = t.value; draw(); }
    if (t.matches('[data-just]') && t.files[0]) { toast('Envoi du justificatif…'); try { const r = await DLS.media(t.files[0]); just = r.url; toast('Justificatif ajouté'); } catch (er) { toast('Échec de l’envoi'); } const l = t.closest('label'); if (l) l.firstChild.textContent = 'Justificatif ajouté ✓'; } });
  root.addEventListener('submit', async e => { e.preventDefault(); const f = e.target; if (!f.matches('.sp')) return; const v = id => f.querySelector('#' + id).value.trim();
    try { await DLS.add('ecritures', {type: kind, date: v('s-d'), piece: v('s-p'), tiers: v('s-t'), libelle: v('s-l'), compte: v('s-c'), ht: +v('s-h'), taux: +v('s-v'), mode: v('s-m'), regle: f.querySelector('#s-r').checked, just: just || null}, 'ecr');
      just = null; toast('Pièce enregistrée et passée en écriture'); draw(); } catch (er) { toast('Échec : ' + er.message); } });

  return {show() { const u = DLT.me(); if (!u) return; const nm = {id: u.id, nom: u.nom, role: u.role}; if (!booted || !me || me.id !== u.id) { booted = true; me = nm; shell(); } else { me = nm; draw(); } },
    refresh() { if (!booted || !me || root.hidden) return; const a = document.activeElement; if (a && a.closest && a.closest('#cmain form')) return; draw(); }, pieces, fec, csv, _parse: (t, n) => parse(t, n)};
})();
