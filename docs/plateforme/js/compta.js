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
    P.sort((a, b) => a.date.localeCompare(b.date) || a.jnl.localeCompare(b.jnl));
    const n = {}; P.forEach(p => { n[p.jnl] = (n[p.jnl] || 0) + 1; p.num = `${p.jnl}${String(n[p.jnl]).padStart(5, '0')}`; });
    return P;
  }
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
  const SECS = [['tdb', 'Tableau de bord'], ['saisie', 'Saisir une pièce'], ['journal', 'Journaux'], ['gl', 'Grand livre'], ['balance', 'Balance'], ['tva', 'TVA'], ['export', 'Export comptable']];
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
  const srcChip = p => p.src === 'auto' ? `<span class="chip info">Auto · ${esc(p.ref)}</span>` : `<span class="chip warn">Saisie</span>`;

  const R = {};
  R.tdb = m => {
    const L = lignes(), prod = -solde(L, '7'), chg = solde(L, '6'), tvaC = -solde(L, '44571'), tvaD = solde(L, '4456'), banque = solde(L, '512') + solde(L, '53'), cli = solde(L, '411'), fou = -(solde(L, '401') + solde(L, '404'));
    const Y = per.slice(0, 4), byM = (pre, sg) => MOIS.map((_, i) => { const k = `${Y}-${String(i + 1).padStart(2, '0')}`; return Math.max(0, sg * pieces().filter(p => p.date.startsWith(k)).flatMap(p => p.lines).filter(l => l.c.startsWith(pre)).reduce((s, l) => s + l.d - l.cr, 0)); });
    m.innerHTML = head(`Résultat ${per.length === 4 ? 'de l’exercice ' + per : 'du mois'} : ${eur(prod - chg)}`) + `<div class="kpis">
      <div class="kpi"><span>Produits HT</span><b>${eur(prod)}</b><small>locations et ventes</small></div><div class="kpi"><span>Charges HT</span><b>${eur(chg)}</b><small>achats et frais</small></div>
      <div class="kpi"><span>${tvaC - tvaD < 0 ? 'Crédit de TVA' : 'TVA à payer'}</span><b>${eur(Math.abs(tvaC - tvaD))}</b><small>collectée ${eur(tvaC)} · déductible ${eur(tvaD)}</small></div><div class="kpi"><span>Flux de trésorerie</span><b>${eur(banque)}</b><small>encaissements moins décaissements, hors solde d’ouverture</small></div>
      <div class="kpi"><span>Clients à encaisser</span><b>${eur(cli)}</b><small>compte 411</small></div><div class="kpi"><span>Fournisseurs à payer</span><b>${eur(Math.abs(fou) < .005 ? 0 : fou)}</b><small>comptes 401 et 404</small></div></div>
      <div class="cols"><div class="pan"><h3>Produits et charges ${Y} <span class="small mute">€ HT, écritures de la plateforme</span></h3>${DLU.legend([{nom: 'Produits', color: C[0]}, {nom: 'Charges', color: C[1]}])}<div class="fig tall" id="cc1"></div></div>
      <div class="pan"><h3>Dernières pièces</h3>${pieces().reverse().slice(0, 10).map(p => `<div class="li"><span style="flex:1"><b>${esc(p.num)}</b> · ${esc(p.lib)}<br><small class="mute">${fd(p.date)}</small></span><span style="text-align:right"><b>${eur(p.lines.reduce((s, l) => s + l.d, 0), 2)}</b><br>${srcChip(p)}</span></div>`).join('') || '<p class="mute small">Aucune pièce.</p>'}</div></div>`;
    DLU.bars(m.querySelector('#cc1'), MOIS, [{nom: 'Produits', data: byM('7', -1), color: C[0]}, {nom: 'Charges', data: byM('6', 1), color: C[1]}], {eur: true, k: true, titre: 'Produits et charges par mois'});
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
      ${P.map(p => p.lines.map((l, i) => `<tr class="${i ? '' : 'first'}"><td>${i ? '' : esc(p.num)}</td><td>${i ? '' : fd(p.date)}</td><td>${i ? '' : p.jnl}</td><td><b>${l.c}</b> <small class="mute">${esc(PCG[l.c] || '')}${l.auxL ? ' · ' + esc(l.auxL) : ''}</small></td><td>${i ? '' : esc(p.lib)}</td><td class="num">${l.d ? eur(l.d, 2) : ''}</td><td class="num">${l.cr ? eur(l.cr, 2) : ''}</td><td>${i ? '' : srcChip(p)}</td></tr>`).join('')).join('') || '<tr><td colspan="8" class="mute">Aucune écriture sur la période.</td></tr>'}</tbody></table></div></div>`;
  };
  R.gl = m => {
    const L = lignes().sort((a, b) => a.p.date.localeCompare(b.p.date)), used = [...new Set(L.map(l => l.c))].sort(); if (!used.includes(acc)) acc = used[0] || '411000';
    let run = 0; const rows = L.filter(l => l.c === acc);
    m.innerHTML = head('Grand livre', `<select class="acc" aria-label="Compte">${used.map(c => `<option value="${c}" ${c === acc ? 'selected' : ''}>${c} · ${esc(PCG[c] || '')}</option>`).join('')}</select>`) +
      `<div class="pan"><h3>${acc} · ${esc(PCG[acc] || '')}</h3><div class="scroll"><table><thead><tr><th>Date</th><th>Pièce</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th></tr></thead><tbody>
      ${rows.map(l => { run += l.d - l.cr; return `<tr><td>${fd(l.p.date)}</td><td>${esc(l.p.num)}</td><td>${esc(l.p.lib)}</td><td class="num">${l.d ? eur(l.d, 2) : ''}</td><td class="num">${l.cr ? eur(l.cr, 2) : ''}</td><td class="num"><b>${eur(run, 2)}</b></td></tr>`; }).join('') || '<tr><td colspan="6" class="mute">Aucun mouvement.</td></tr>'}</tbody></table></div></div>`;
  };
  R.balance = m => {
    const L = lignes(), map = new Map(); L.forEach(l => { const x = map.get(l.c) || {d: 0, c: 0}; x.d += l.d; x.c += l.cr; map.set(l.c, x); });
    const rows = [...map].sort((a, b) => a[0].localeCompare(b[0])), T = rows.reduce((s, [, x]) => ({d: s.d + x.d, c: s.c + x.c}), {d: 0, c: 0});
    m.innerHTML = head('Balance générale') + `<div class="pan"><div class="scroll"><table><thead><tr><th>Compte</th><th>Intitulé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde débiteur</th><th class="num">Solde créditeur</th></tr></thead><tbody>
      ${rows.map(([c, x]) => `<tr class="click" data-acc="${c}"><td><b>${c}</b></td><td>${esc(PCG[c] || '')}</td><td class="num">${eur(x.d, 2)}</td><td class="num">${eur(x.c, 2)}</td><td class="num">${x.d > x.c ? eur(x.d - x.c, 2) : ''}</td><td class="num">${x.c > x.d ? eur(x.c - x.d, 2) : ''}</td></tr>`).join('')}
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
    return [H.join('\t'), ...P.flatMap(p => p.lines.map(l => [p.jnl, JNL[p.jnl], p.num, ymd(p.date), l.c, PCG[l.c] || '', l.aux, l.auxL, p.piece, ymd(p.date), p.lib, num2(l.d), num2(l.cr), '', '', ymd(p.date), '', ''].map(cl).join('\t')))].join('\r\n') + '\r\n';
  }
  const csvq = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  function csv(P) { return '﻿' + [['Journal', 'N° écriture', 'Date', 'Compte', 'Intitulé du compte', 'Compte auxiliaire', 'Tiers', 'Pièce', 'Libellé', 'Débit', 'Crédit', 'Origine'].map(csvq).join(';'),
    ...P.flatMap(p => p.lines.map(l => [p.jnl, p.num, fd(p.date), l.c, PCG[l.c] || '', l.aux, l.auxL, p.piece, p.lib, num2(l.d), num2(l.cr), p.src === 'auto' ? p.ref : 'Saisie manuelle'].map(csvq).join(';')))].join('\r\n'); }
  function balCsv() { const map = new Map(); lignes().forEach(l => { const x = map.get(l.c) || {d: 0, c: 0}; x.d += l.d; x.c += l.cr; map.set(l.c, x); });
    return '﻿' + [['Compte', 'Intitulé', 'Débit', 'Crédit', 'Solde'].map(csvq).join(';'), ...[...map].sort().map(([c, x]) => [c, PCG[c] || '', num2(x.d), num2(x.c), num2(x.d - x.c)].map(csvq).join(';'))].join('\r\n'); }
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
    if (g('[data-kind]')) { kind = g('[data-kind]').dataset.kind; just = null; draw(); return; }
    if (g('tr[data-acc]')) { acc = g('tr[data-acc]').dataset.acc; sec = 'gl'; draw(); return; }
    if (g('[data-delec]')) { DLS.del('ecritures', g('[data-delec]').dataset.delec).then(() => toast('Pièce supprimée')); return; }
    if (g('[data-exp]')) { const k = g('[data-exp]').dataset.exp, P = pieces().filter(p => inPer(p.date)), end = per.length === 4 ? per + '1231' : ymd(per + '-28');
      if (k === 'fec') save(`${SIREN}FEC${end}.txt`, fec(P)); if (k === 'csv') save(`journal-dl-outillage-${per}.csv`, csv(P)); if (k === 'bal') save(`balance-dl-outillage-${per}.csv`, balCsv()); } });
  root.addEventListener('change', async e => { const t = e.target;
    if (t.classList.contains('per')) { per = t.value; draw(); } if (t.classList.contains('jf')) { jf = t.value; draw(); } if (t.classList.contains('acc')) { acc = t.value; draw(); }
    if (t.matches('[data-just]') && t.files[0]) { toast('Envoi du justificatif…'); try { const r = await DLS.media(t.files[0]); just = r.url; toast('Justificatif ajouté'); } catch (er) { toast('Échec de l’envoi'); } const l = t.closest('label'); if (l) l.firstChild.textContent = 'Justificatif ajouté ✓'; } });
  root.addEventListener('submit', async e => { e.preventDefault(); const f = e.target; if (!f.matches('.sp')) return; const v = id => f.querySelector('#' + id).value.trim();
    try { await DLS.add('ecritures', {type: kind, date: v('s-d'), piece: v('s-p'), tiers: v('s-t'), libelle: v('s-l'), compte: v('s-c'), ht: +v('s-h'), taux: +v('s-v'), mode: v('s-m'), regle: f.querySelector('#s-r').checked, just: just || null}, 'ecr');
      just = null; toast('Pièce enregistrée et passée en écriture'); draw(); } catch (er) { toast('Échec : ' + er.message); } });

  return {show() { const u = DLT.me(); if (!u) return; const nm = {id: u.id, nom: u.nom, role: u.role}; if (!booted || !me || me.id !== u.id) { booted = true; me = nm; shell(); } else { me = nm; draw(); } },
    refresh() { if (!booted || !me || root.hidden) return; const a = document.activeElement; if (a && a.closest && a.closest('#cmain form')) return; draw(); }, pieces, fec, csv};
})();
