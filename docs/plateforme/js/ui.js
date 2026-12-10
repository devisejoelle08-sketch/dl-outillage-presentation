/* Outils communs à l'application et au dashboard */
window.DLU = (() => {
  const CATS = ['Gros œuvre et terrassement', 'Nacelles', 'Espaces verts', 'Compresseurs et air comprimé', 'Bâtiment et génie civil', 'Perforation et sciage', 'Groupes électrogènes et éclairage', 'Rénovation et peinture', 'Travaux du bois', 'Nettoyage', 'Transport et manutention', 'Aménagement de chantier', 'Soudure, pompe et plomberie', 'Outillage divers'];
  const ARTS = ['pelle', 'nacelle', 'tondeuse', 'compresseur', 'betonniere', 'outil', 'groupe', 'nettoyeur', 'outil', 'nettoyeur', 'camion', 'barriere', 'groupe', 'outil'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const eur = (n, d) => n == null || isNaN(n) ? '—' : new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', maximumFractionDigits: d ?? (Math.abs(n) >= 1000 || n % 1 === 0 ? 0 : 2)}).format(n);
  const num = n => new Intl.NumberFormat('fr-FR').format(n);
  const U = 'img/';
  const thumb = u => u;
  const safeUrl = u => typeof u === 'string' && (u.startsWith('https://') || u.startsWith('img/') || u.startsWith('/_blob/') || u.startsWith('data:image/') || u.startsWith('blob:')) ? u : '';
  const pic = (i, big) => { const u = safeUrl(big ? i.img : thumb(i.img)); return u ? `<img class="real" loading="lazy" src="${esc(u)}" ${big ? '' : `data-full="${esc(safeUrl(i.img))}"`} data-art="${esc(i.art || 'outil')}" alt="">` : `<div class="vis">${DLArt(i.art || 'outil')}</div>`; };
  const iso = d => d.toISOString().slice(0, 10);
  const today = () => iso(new Date());
  const addD = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const fd = s => { if (!s) return '—'; const [y, m, d] = String(s).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const ago = s => { if (!s) return ''; const m = Math.round((Date.now() - new Date(s)) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${fd(s)}`; };
  const finLoc = l => l.unite === 'heure' ? l.debut : addD(l.debut, Math.max(1, +l.jours || 1) - 1);
  const ST = {demande: ['Demande du site', 'bad'], reservee: ['Réservée', 'info'], en_cours: ['Sortie', 'warn'], rendue: ['Rendue', 'ok'], facturee: ['Facturée', 'ok'], annulee: ['Annulée', '']};
  const chip = s => { const [l, c] = ST[s] || [s, '']; return `<span class="chip ${c}">${esc(l)}</span>`; };
  const SRC = {app: 'Application', site: 'Site', dashboard: 'Dashboard', compta: 'Comptabilité', demo: 'Démo'};
  const tot = d => { const ht = (d.lignes || []).reduce((s, l) => s + (+l.q || 0) * (+l.pu || 0), 0) * (1 - (+d.remise || 0) / 100); return {ht, tva: ht * .2, ttc: ht * 1.2}; };
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const C = ['#ff5a4f', '#5b9be0', '#c99020', '#9b8cf0']; // palette validée (fond sombre)

  /* Activité récente, toutes sources confondues */
  function feed(n = 12) {
    const out = [];
    const lab = {locations: l => `${ST[l.statut]?.[0] || l.statut} · ${l.matNom || ''} · ${l.clientNom || ''}`, materiel: (m, id) => `Matériel ${m.supprime ? 'retiré' : 'mis à jour'} · ${m.nom || DLS.item(id)?.nom || id}`,
      factures: f => `Facture ${f.n} · ${f.statut}`, devis: d => `Devis ${d.n} · ${d.statut}`, clients: c => `Client · ${c.nom}`, achats: a => `${a.type === 'investissement' ? 'Investissement' : 'Achat'} · ${a.poste} · ${eur(a.montant)}`,
      messages: m => `Message du site · ${m.nom || ''}`, ecritures: e => `Écriture ${e.type === 'vente' ? 'de vente' : 'd’achat'} · ${e.libelle} · ${eur(e.ht)} HT`, users: u => `Utilisateur · ${u.nom}`};
    Object.keys(lab).forEach(c => DLS.S[c].forEach((v, id) => { if (v.maj && !v.test) out.push({t: v.maj, txt: lab[c](v, id), src: v.src, par: v.par}); }));
    return out.sort((a, b) => b.t.localeCompare(a.t)).slice(0, n);
  }

  /* Barres horizontales (une série) */
  const hbars = rows => { const mx = Math.max(1, ...rows.map(r => r[2] ?? r[1]));
    return `<div class="hbars">${rows.map(([l, v, t]) => `<div class="hb" title="${esc(l)} : ${t != null ? `${v} sur ${t}` : v}"><span class="l">${esc(l)}</span><div class="tr">${t != null ? `<i class="cp" style="width:${t / mx * 100}%"></i>` : ''}<i class="v" style="width:${v / mx * 100}%"></i></div><span class="n">${t != null ? `${v}/${t}` : esc(v)}</span></div>`).join('')}</div>`; };

  /* Barres verticales ou groupées avec info-bulle (SVG). series = [{nom, data, color}] */
  function bars(el, labels, series, opt = {}) {
    el.innerHTML = `<svg role="img" aria-label="${esc(opt.titre || '')}"></svg><div class="tip"></div>`; const s = el.querySelector('svg'), tip = el.querySelector('.tip');
    const draw = () => { const W = s.clientWidth, H = s.clientHeight; if (!W) return; const m = {l: 44, r: 8, t: 10, b: 24}, iw = W - m.l - m.r, ih = H - m.t - m.b;
      const mxv = Math.max(1, ...series.flatMap(x => x.data)), step = niceStep(mxv), mx = Math.ceil(mxv / step) * step, n = labels.length, bw = iw / n, k = series.length, gap = 2, w = Math.max(2, Math.min(28, (bw * .7 - gap * (k - 1)) / k));
      const Y = v => m.t + ih - v / mx * ih; let g = '';
      for (let v = 0; v <= mx; v += step) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${opt.k && v >= 1000 ? (v / 1000).toLocaleString('fr-FR', {maximumFractionDigits: 1}) + ' k' : num(v)}</text>`;
      labels.forEach((lb, i) => { const x0 = m.l + i * bw + (bw - (k * w + gap * (k - 1))) / 2;
        series.forEach((se, j) => { const v = se.data[i] || 0; if (v > 0) { const x = x0 + j * (w + gap), y = Y(v), h = m.t + ih - y, r = Math.min(4, w / 2, h);
          g += `<path d="M${x},${m.t + ih} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${m.t + ih} Z" fill="${se.color}"/>`; } });
        if (n <= 12 || i % 2 === 0) g += `<text x="${m.l + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--mute)">${esc(lb)}</text>`;
        g += `<rect class="hit" data-i="${i}" x="${m.l + i * bw}" y="${m.t}" width="${bw}" height="${ih}" fill="transparent"/>`; });
      s.innerHTML = g;
      s.querySelectorAll('.hit').forEach(r => { r.onpointerenter = () => { const i = +r.dataset.i; tip.style.display = 'block';
        tip.innerHTML = `<b>${esc(labels[i])}</b><br>` + series.map(se => `<span style="color:${se.color}">■</span> ${esc(se.nom)} <b>${opt.eur ? eur(se.data[i] || 0) : num(se.data[i] || 0)}</b>`).join('<br>');
        const x = m.l + i * bw + bw / 2; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px'; tip.style.top = '0px'; r.setAttribute('fill', '#ffffff0c'); };
        r.onpointerleave = () => { tip.style.display = 'none'; r.setAttribute('fill', 'transparent'); }; }); };
    new ResizeObserver(draw).observe(s); draw();
  }
  function niceStep(mx) { const raw = mx / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  const legend = series => `<div class="lg">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.nom)}</span>`).join('')}</div>`;

  /* Confirmation brève */
  let tt; function toast(msg) { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

  /* Chiffres de pilotage calculés depuis la base */
  function stats() {
    const it = DLS.items(true), locs = DLS.list('locations'), T = today(), ym = T.slice(0, 7);
    const unites = it.reduce((s, i) => s + i.qte, 0), louees = it.reduce((s, i) => s + i.loue, 0);
    const actives = locs.filter(l => DLS.actives.has(l.statut));
    const caMois = locs.filter(l => ['en_cours', 'rendue', 'facturee', 'reservee'].includes(l.statut) && String(l.debut).startsWith(ym)).reduce((s, l) => s + (+l.montant || 0), 0);
    const retard = actives.filter(l => l.statut === 'en_cours' && finLoc(l) < T), retoursJ = actives.filter(l => l.statut === 'en_cours' && finLoc(l) === T);
    const demandes = locs.filter(l => l.statut === 'demande');
    const parCat = CATS.map((n, k) => { const x = it.filter(i => i.c === k); return [n, x.reduce((s, i) => s + i.loue, 0), x.reduce((s, i) => s + i.qte, 0)]; });
    return {it, locs, unites, louees, dispo: unites - louees, taux: unites ? louees / unites * 100 : 0, actives, caMois, retard, retoursJ, demandes, parCat};
  }
  function weeks(n = 8) { const locs = DLS.list('locations').filter(l => ['en_cours', 'rendue', 'facturee', 'reservee'].includes(l.statut)); const out = [], lab = [];
    const d0 = new Date(); d0.setHours(12); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
    for (let w = n - 1; w >= 0; w--) { const a = new Date(d0); a.setDate(a.getDate() - 7 * w); const b = new Date(a); b.setDate(b.getDate() + 7); const A = iso(a), B = iso(b);
      lab.push(`${a.getDate()}/${a.getMonth() + 1}`); out.push(locs.filter(l => l.debut >= A && l.debut < B).reduce((s, l) => s + (+l.montant || 0), 0)); }
    return {lab, out}; }
  /* Mois par mois : historique importé + documents saisis dans la plateforme */
  function months() {
    const Y = new Date().getFullYear(), h = DLS.list('historique').find(x => +x.annee === Y) || {};
    const ca = MOIS.map((_, i) => +(h.ca?.[i] || 0)), ach = MOIS.map((_, i) => +(h.achats?.[i] || 0)), inv = MOIS.map((_, i) => +(h.invest?.[i] || 0));
    DLS.list('factures').forEach(f => { const d = String(f.date || ''); if (d.startsWith(String(Y))) ca[+d.slice(5, 7) - 1] += tot(f).ht; });
    DLS.list('achats').forEach(a => { const d = String(a.date || ''); if (d.startsWith(String(Y))) (a.type === 'investissement' ? inv : ach)[+d.slice(5, 7) - 1] += +a.montant || 0; });
    return {ca, ach, inv, marge: ca.map((v, i) => v - ach[i])};
  }
  const P = {txt: ''};
  function ping() { P.txt = 'Test en cours…'; P.ok = null;
    DLS.pingTest().then(r => { P.txt = `Réussi : écriture puis relecture dans la base ${r.mode === 'cloud' ? 'partagée' : 'locale'} en ${r.ms} ms (${new Date().toLocaleTimeString('fr-FR')}).`; P.ok = true; }, er => { P.txt = 'Échec : ' + (er.message || er.code); P.ok = false; })
      .finally(() => document.dispatchEvent(new Event('dl-ping'))); document.dispatchEvent(new Event('dl-ping')); }
  return {P, ping, CATS, ARTS, esc, eur, num, pic, safeUrl, today, addD, fd, ago, finLoc, ST, chip, SRC, tot, MOIS, C, feed, hbars, bars, legend, toast, stats, weeks, months};
})();
