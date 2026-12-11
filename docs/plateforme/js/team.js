/* DL Outillage Team : création et gestion des identifiants et mots de passe.
   Contrôle l'accès à l'application (location/vente), au dashboard et à la comptabilité.
   Le site public reste libre d'accès.
   Mots de passe : PBKDF2-SHA256 (210 000 itérations, sel aléatoire de 16 octets), jamais stockés en clair. */
window.DLT = (() => {
  const {esc, toast} = DLU;
  const root = document.getElementById('teamRoot');
  const MAX = 10, ITER = 210000, MINPW = 8, SK = 'dl-team-session', TTL = 8 * 3600e3;
  const ZONES = [['app', 'Application location / vente', '#app'], ['dash', 'Dashboard', '#dashboard'], ['compta', 'Comptabilité', '#comptabilite']];
  const ZL = Object.fromEntries(ZONES.map(z => [z[0], z[1]]));
  const ROLES = ['Administrateur', 'Vendeur', 'Technicien', 'Comptable'];
  const enc = new TextEncoder();
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  let shown = null, want = null, fails = 0, lockUntil = 0, view = 'home', editId = null, busy = false, logoOn = false;

  /* ---------- cryptographie ---------- */
  async function derive(pw, salt, iter) {
    const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter}, k, 256));
  }
  async function hashPw(pw) { const salt = rnd(16); return {algo: 'PBKDF2-SHA256', iter: ITER, sel: b64(salt), hash: b64(await derive(pw, salt, ITER)), v: b64(rnd(9))}; }
  async function checkPw(u, pw) {
    if (!u?.pw?.hash) return false;
    const h = await derive(pw, unb64(u.pw.sel), u.pw.iter || ITER), ref = unb64(u.pw.hash);
    let d = h.length ^ ref.length; for (let i = 0; i < Math.min(h.length, ref.length); i++) d |= h[i] ^ ref[i]; return d === 0;
  }
  const pwRule = pw => pw.length < MINPW ? `Au moins ${MINPW} caractères.` : !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? 'Au moins une lettre et un chiffre.' : '';
  const genPw = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', d = '23456789', r = rnd(10); let s = ''; for (let i = 0; i < 10; i++) s += (i === 4 || i === 8 ? d : a)[r[i] % (i === 4 || i === 8 ? d.length : a.length)]; return s; };

  /* ---------- session ---------- */
  const users = () => DLS.list('users').sort((a, b) => String(a.cree).localeCompare(String(b.cree)));
  const isAdmin = u => u?.role === 'Administrateur';
  const can = (u, z) => !!u && u.actif !== false && (isAdmin(u) || !!u.acces?.[z]);
  function me() {
    let s; try { s = JSON.parse(sessionStorage.getItem(SK) || 'null'); } catch (e) {} if (!s) return null;
    if (Date.now() - s.t > TTL) { sessionStorage.removeItem(SK); return null; }
    const u = DLS.get('users', s.uid);
    if (!u) return DLS.st.synced ? (sessionStorage.removeItem(SK), null) : null;
    if (u.actif === false || u.pw?.v !== s.v) { sessionStorage.removeItem(SK); return null; } // compte désactivé ou mot de passe changé : session révoquée
    return u;
  }
  const allowed = z => can(me(), z);
  function logout() { sessionStorage.removeItem(SK); shown = null; view = 'home'; location.hash = window.DL_APK ? '#app' : '#team'; show(); }
  const noPw = () => !users().some(u => u.pw?.hash && isAdmin(u));

  /* ---------- écrans ---------- */
  function splash(inner, kick = 'DL Outillage Team') {
    root.innerHTML = `<section class="ds-splash tm-splash"><div class="stage"></div><div class="side"><div class="kick">${kick}</div><h1>DL Outillage<br><span class="tm-red">Team</span></h1>${inner}</div></section>`;
    if (window.mountLogo3D) mountLogo3D(root.querySelector('.stage'), {dist: 11});
  }
  function loginView() {
    if (noPw()) return setupView();
    const zone = want && ZL[want.z];
    splash(`<p class="lead">L’accès sécurisé de l’équipe : application de location et de vente, dashboard et comptabilité. Le site internet reste ouvert à tous, sans identifiant.</p>
      ${zone ? `<p class="tm-need">Connectez-vous pour ouvrir <b>${esc(zone)}</b>.</p>` : ''}
      <form class="login plate tm-login" autocomplete="on"><h2>Connexion</h2><label for="t-id">Identifiant</label><input id="t-id" required autocomplete="username" autocapitalize="off" spellcheck="false">
      <label for="t-pw">Mot de passe</label><div class="tm-pwf"><input id="t-pw" type="password" required autocomplete="current-password"><button type="button" class="tm-eye" aria-label="Afficher le mot de passe">👁</button></div>
      <p class="err" aria-live="polite"></p><button class="btn red wide">Se connecter</button>${window.DL_APK ? '<p class="tm-demo">Version de test : identifiant <b>demo</b>, mot de passe <b>Demo2026</b>. Vos employés se connectent avec les identifiants créés dans le dashboard (DL Outillage Team).</p>' : ''}
      <p class="small mute" style="margin:12px 0 0">Mot de passe oublié : demandez à un administrateur de le réinitialiser dans DL Outillage Team.</p></form>`);
    const f = root.querySelector('form');
    f.addEventListener('submit', async e => { e.preventDefault(); if (busy) return; const err = f.querySelector('.err');
      if (Date.now() < lockUntil) { err.textContent = `Trop d’essais. Réessayez dans ${Math.ceil((lockUntil - Date.now()) / 1000)} s.`; return; }
      if (!DLS.st.synced) { err.textContent = 'Base en cours de connexion, réessayez dans un instant.'; return; }
      const id = f.querySelector('#t-id').value.trim().toLowerCase(), pw = f.querySelector('#t-pw').value, u = users().find(x => String(x.ident).toLowerCase() === id);
      busy = true; err.textContent = 'Vérification…';
      const ok = u ? await checkPw(u, pw) : (await derive(pw, rnd(16), ITER), false); busy = false;
      if (!ok || u.actif === false) { fails++; if (fails >= 5) { lockUntil = Date.now() + 30e3 * (fails - 4); }
        err.textContent = u && ok && u.actif === false ? 'Ce compte est désactivé.' : u && !u.pw?.hash ? 'Ce compte n’a pas encore de mot de passe : demandez-le à un administrateur.' : 'Identifiant ou mot de passe incorrect.'; f.querySelector('#t-pw').value = ''; return; }
      fails = 0; sessionStorage.setItem(SK, JSON.stringify({uid: u.id, v: u.pw.v, t: Date.now()}));
      DLS.patch('users', u.id, {derniere: new Date().toISOString()}).catch(() => {});
      if (u.pw.provisoire) { view = 'mdp'; return show(); }
      afterLogin(u); });
    f.querySelector('.tm-eye').onclick = () => { const i = f.querySelector('#t-pw'); i.type = i.type === 'password' ? 'text' : 'password'; };
    setTimeout(() => f.querySelector('#t-id')?.focus(), 50);
  }
  function afterLogin(u) {
    if (want && can(u, want.z)) { const h = want.h; want = null; location.hash = h; return; }
    want = null; view = 'home'; show();
  }
  function setupView() {
    splash(`<p class="lead">Première mise en service : créez le compte administrateur. Il pourra ensuite créer les identifiants de l’équipe et choisir qui accède à l’application, au dashboard et à la comptabilité.</p>
      <form class="login plate tm-setup"><h2>Compte administrateur</h2>
      <label for="s-n">Nom</label><input id="s-n" required value="David L.">
      <label for="s-i">Identifiant</label><input id="s-i" required value="david" pattern="[a-z0-9._\\-]+" autocomplete="username" title="minuscules, chiffres, point, tiret">
      <label for="s-p">Mot de passe</label><input id="s-p" type="password" required autocomplete="new-password">
      <label for="s-p2">Confirmer le mot de passe</label><input id="s-p2" type="password" required autocomplete="new-password">
      <p class="small mute">${MINPW} caractères minimum, avec au moins une lettre et un chiffre.</p><p class="err" aria-live="polite"></p>
      <button class="btn red wide">Créer le compte et me connecter</button></form>`, 'Mise en service');
    const f = root.querySelector('form');
    f.addEventListener('submit', async e => { e.preventDefault(); const v = id => f.querySelector('#' + id).value, err = f.querySelector('.err');
      if (!DLS.st.synced) { err.textContent = 'Base en cours de connexion, réessayez dans un instant.'; return; }
      if (!noPw()) return loginView();
      const pw = v('s-p'), r = pwRule(pw); if (r) { err.textContent = r; return; } if (pw !== v('s-p2')) { err.textContent = 'Les deux mots de passe sont différents.'; return; }
      const ident = v('s-i').trim().toLowerCase(), ex = users().find(u => u.ident === ident); err.textContent = 'Chiffrement du mot de passe…';
      const pwd = await hashPw(pw), acces = {app: true, dash: true, compta: true};
      const id = ex ? (await DLS.patch('users', ex.id, {nom: v('s-n').trim(), role: 'Administrateur', acces, actif: true, pw: pwd}), ex.id)
        : await DLS.add('users', {nom: v('s-n').trim(), ident, role: 'Administrateur', ag: 'Louvroil', acces, actif: true, pw: pwd}, 'usr');
      sessionStorage.setItem(SK, JSON.stringify({uid: id, v: pwd.v, t: Date.now()})); DLS.patch('users', id, {derniere: new Date().toISOString()}).catch(() => {}); toast('Compte administrateur créé'); afterLogin(DLS.get('users', id)); });
  }
  function mdpView(u) {
    const forced = !!u.pw?.provisoire;
    return `<div class="pan plate tm-pan"><h2>${forced ? 'Choisissez votre mot de passe' : 'Changer mon mot de passe'}</h2>${forced ? '<p class="mute">Votre mot de passe actuel est provisoire. Choisissez-en un personnel pour continuer.</p>' : ''}
      <form class="tm-mdp" autocomplete="on"><input type="text" autocomplete="username" value="${esc(u.ident)}" hidden>
      <label for="m-o">Mot de passe actuel</label><input id="m-o" type="password" required autocomplete="current-password">
      <label for="m-n">Nouveau mot de passe</label><input id="m-n" type="password" required autocomplete="new-password">
      <label for="m-n2">Confirmer</label><input id="m-n2" type="password" required autocomplete="new-password">
      <p class="small mute">${MINPW} caractères minimum, avec au moins une lettre et un chiffre.</p><p class="err" aria-live="polite"></p>
      <div class="tm-row"><button class="btn red">Enregistrer</button>${forced ? '' : '<button type="button" class="btn ghost" data-v="home">Annuler</button>'}</div></form></div>`;
  }
  function homeView(u) {
    const tiles = [['site', 'Site internet', '#accueil', 'Public, sans identifiant', true], ...ZONES.map(([z, l, h]) => [z, l, h, can(u, z) ? 'Accès autorisé' : 'Pas d’accès', can(u, z)])];
    return `<div class="tm-tiles">${tiles.map(([z, l, h, s, ok]) => ok ? `<a class="hc plate tm-tile" href="${h}"><span class="kick">${z === 'site' ? 'Public' : 'Sécurisé'}</span><h2>${esc(l)}</h2><p class="mute">${s}</p><span class="go">Ouvrir →</span></a>`
      : `<div class="hc plate tm-tile off"><span class="kick">Verrouillé</span><h2>${esc(l)}</h2><p class="mute">${s}. Un administrateur peut vous l’ouvrir.</p></div>`).join('')}</div>
      ${isAdmin(u) ? '' : `<p class="mute">Vous êtes connecté en tant que ${esc(u.role)}. Seul un administrateur peut créer des comptes.</p>`}`;
  }
  function accesView(u) {
    const us = users(), ed = editId && DLS.get('users', editId);
    const row = x => `<tr class="${x.actif === false ? 'tm-dis' : ''}"><td><b>${esc(x.nom)}</b><br><span class="small mute">${esc(x.ident)} · ${esc(x.ag || '')}</span></td>
      <td>${esc(x.role || '')}</td>${ZONES.map(([z]) => `<td class="c"><input type="checkbox" aria-label="${esc(ZL[z])} pour ${esc(x.nom)}" data-acc="${x.id}:${z}" ${can({...x, actif: true}, z) ? 'checked' : ''} ${isAdmin(x) ? 'disabled title="Un administrateur a tous les accès"' : ''}></td>`).join('')}
      <td>${!x.pw?.hash ? '<span class="chip warn">à définir</span>' : x.pw.provisoire ? '<span class="chip info">provisoire</span>' : '<span class="chip ok">défini</span>'}</td>
      <td class="small mute">${x.derniere ? new Date(x.derniere).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'}) : 'jamais'}</td>
      <td class="tm-act"><button class="btn sm ghost" data-edit="${x.id}">Modifier</button><button class="btn sm ghost" data-reset="${x.id}">Mot de passe</button>${x.id === u.id ? '<span class="chip ok">vous</span>' : `<button class="btn sm ghost" data-toggle="${x.id}">${x.actif === false ? 'Réactiver' : 'Désactiver'}</button><button class="btn sm ghost" data-del="${x.id}" aria-label="Supprimer ${esc(x.nom)}">×</button>`}</td></tr>`;
    const form = (x) => `<form class="tm-user" data-id="${x ? x.id : ''}"><div class="formgrid">
      <div><label for="u-n">Nom</label><input id="u-n" required value="${esc(x?.nom || '')}"></div>
      <div><label for="u-i">Identifiant</label><input id="u-i" required autocomplete="off" pattern="[a-z0-9._\\-]+" title="minuscules, chiffres, point, tiret" value="${esc(x?.ident || '')}"></div>
      <div><label for="u-r">Rôle</label><select id="u-r">${ROLES.map(r => `<option ${r === (x?.role || 'Vendeur') ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div><label for="u-a">Agence</label><select id="u-a">${['Louvroil', 'Fourmies'].map(a => `<option ${a === x?.ag ? 'selected' : ''}>${a}</option>`).join('')}</select></div></div>
      <fieldset class="tm-zones"><legend>Accès</legend>${ZONES.map(([z, l]) => `<label class="sw"><input type="checkbox" name="z" value="${z}" ${x ? (x.acces?.[z] || isAdmin(x) ? 'checked' : '') : z === 'app' ? 'checked' : ''}>${esc(l)}</label>`).join('')}<span class="small mute">Le rôle Administrateur ouvre tout, y compris cette gestion des accès.</span></fieldset>
      ${x ? '' : `<label for="u-p">Mot de passe provisoire</label><div class="tm-row"><input id="u-p" required value="${genPw()}" autocomplete="off" style="flex:1"><button type="button" class="btn sm ghost" data-gen>Générer</button></div><p class="small mute">La personne devra le changer à sa première connexion.</p>`}
      <p class="err" aria-live="polite"></p><div class="tm-row"><button class="btn red">${x ? 'Enregistrer' : 'Créer l’identifiant'}</button>${x ? '<button type="button" class="btn ghost" data-cancel>Annuler</button>' : ''}</div></form>`;
    return revealBox() + `<div class="pan plate tm-pan"><div class="tm-hd"><h2>Identifiants et accès</h2><span><b>${us.length}</b> sur ${MAX} comptes</span></div>
      <div class="tm-tw"><table class="tm-t"><thead><tr><th>Personne</th><th>Rôle</th>${ZONES.map(([, l]) => `<th class="c">${esc(l.replace(' location / vente', ''))}</th>`).join('')}<th>Mot de passe</th><th>Dernière connexion</th><th></th></tr></thead><tbody>${us.map(row).join('')}</tbody></table></div></div>
      <div class="pan plate tm-pan"><h2>${ed ? 'Modifier ' + esc(ed.nom) : 'Créer un identifiant'}</h2>${ed ? form(ed) : us.length >= MAX ? '<p style="color:var(--warn)">Limite de 10 comptes atteinte : supprimez un compte pour en ajouter un.</p>' : form(null)}</div>
`;
  }
  function appView() {
    const u = me(); if (!u) return loginView();
    if (u.pw?.provisoire) view = 'mdp';
    if (view === 'acces' && !isAdmin(u)) view = 'home';
    root.innerHTML = `<div class="tm"><header class="tm-top"><span class="l3d" aria-hidden="true"></span><div><b>DL Outillage Team</b><span class="small mute">${esc(u.nom)} · ${esc(u.role)}</span></div>
      <nav>${u.pw?.provisoire ? '' : `<button data-v="home" ${view === 'home' ? 'aria-current="page"' : ''}>Mes accès</button>${isAdmin(u) ? `<button data-v="acces" ${view === 'acces' ? 'aria-current="page"' : ''}>Identifiants et accès</button>` : ''}<button data-v="mdp" ${view === 'mdp' ? 'aria-current="page"' : ''}>Mon mot de passe</button>`}<button data-out>Se déconnecter</button></nav></header>
      <main class="wrap tm-main"><div class="tm-hero"><div class="tm-3d"></div><div><div class="kick">Espace équipe</div><h1>Bonjour ${esc(u.nom.split(' ')[0])}</h1><p class="mute">${view === 'acces' ? 'Créez les identifiants, définissez les mots de passe provisoires et choisissez qui ouvre l’application, le dashboard et la comptabilité.' : 'Vos outils DL Outillage. Le site internet reste public ; le reste passe par cette connexion.'}</p></div></div>
      ${view === 'acces' ? accesView(u) : view === 'mdp' ? mdpView(u) : homeView(u)}</main></div>`;
    if (window.mountLogo3D) { mountLogo3D(root.querySelector('.tm-top .l3d'), {mini: true, intro: false}); mountLogo3D(root.querySelector('.tm-3d'), {dist: 10, intro: !logoOn}); logoOn = true; }
  }
  function reveal(nom, ident, pw) { shown = {nom, ident, pw}; appView(); root.querySelector('.tm-pwbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); }
  const revealBox = () => !shown ? '' : `<div class="plate tm-pan tm-pwbox" role="alert"><h2>Mot de passe provisoire de ${esc(shown.nom)}</h2><p>Identifiant : <b>${esc(shown.ident)}</b><br>Mot de passe : <code>${esc(shown.pw)}</code></p>
      <p class="small mute">Notez-le et transmettez-le à la personne : il ne sera plus affiché. Elle choisira son propre mot de passe à la première connexion.</p><div class="tm-row"><button class="btn sm" data-copy="${esc(shown.pw)}">Copier</button><button class="btn sm ghost" data-hide>J’ai noté</button></div></div>`;

  /* ---------- actions ---------- */
  const run = (p, msg) => p.then(() => msg && toast(msg)).catch(e => toast('Erreur : ' + (e?.message || e)));
  const admins = () => users().filter(x => isAdmin(x) && x.actif !== false);
  root.addEventListener('click', async e => {
    const g = s => e.target.closest(s), u = me(); if (!u) return;
    if (g('[data-out]')) return logout();
    if (g('[data-v]')) { view = g('[data-v]').dataset.v; editId = null; return appView(); }
    if (!isAdmin(u)) return;
    if (g('[data-gen]')) { root.querySelector('#u-p').value = genPw(); return; }
    if (g('[data-edit]')) { editId = g('[data-edit]').dataset.edit; appView(); root.querySelector('.tm-user')?.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
    if (g('[data-cancel]')) { editId = null; return appView(); }
    if (g('[data-hide]')) { shown = null; return appView(); }
    if (g('[data-copy]')) { navigator.clipboard?.writeText(g('[data-copy]').dataset.copy).then(() => toast('Copié')); return; }
    if (g('[data-reset]')) { const x = DLS.get('users', g('[data-reset]').dataset.reset), pw = genPw(), pwd = await hashPw(pw);
      await run(DLS.patch('users', x.id, {pw: {...pwd, provisoire: true}}), 'Mot de passe réinitialisé : ses sessions sont fermées');
      if (x.id === u.id) sessionStorage.setItem(SK, JSON.stringify({uid: u.id, v: pwd.v, t: Date.now()}));
      appView(); reveal(x.nom, x.ident, pw); return; }
    if (g('[data-toggle]')) { const x = DLS.get('users', g('[data-toggle]').dataset.toggle);
      if (isAdmin(x) && x.actif !== false && admins().length < 2) return toast('Il faut garder au moins un administrateur actif.');
      return run(DLS.patch('users', x.id, {actif: x.actif === false}), x.actif === false ? 'Compte réactivé' : 'Compte désactivé : accès coupé immédiatement'); }
    if (g('[data-del]')) { const x = DLS.get('users', g('[data-del]').dataset.del);
      if (isAdmin(x) && admins().length < 2) return toast('Il faut garder au moins un administrateur.');
      const b = g('[data-del]'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmer la suppression'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '×'; } }, 4000); return; }
      return run(DLS.del('users', x.id), 'Compte supprimé'); }
  });
  root.addEventListener('change', e => { const t = e.target, u = me(); if (!t.dataset.acc || !isAdmin(u)) return; const [id, z] = t.dataset.acc.split(':'), x = DLS.get('users', id);
    run(DLS.patch('users', id, {acces: {...(x.acces || {}), [z]: t.checked}}), `${ZL[z]} : ${t.checked ? 'accès ouvert' : 'accès retiré'} pour ${x.nom}`); });
  root.addEventListener('submit', async e => {
    const f = e.target; if (f.matches('.tm-login, .tm-setup')) return; e.preventDefault(); const u = me(); if (!u) return loginView();
    const v = id => f.querySelector('#' + id).value, err = f.querySelector('.err');
    if (f.matches('.tm-mdp')) {
      if (!(await checkPw(u, v('m-o')))) { err.textContent = 'Mot de passe actuel incorrect.'; return; }
      const pw = v('m-n'), r = pwRule(pw); if (r) { err.textContent = r; return; } if (pw !== v('m-n2')) { err.textContent = 'Les deux mots de passe sont différents.'; return; }
      if (pw === v('m-o')) { err.textContent = 'Choisissez un mot de passe différent de l’actuel.'; return; }
      err.textContent = 'Chiffrement…'; const pwd = await hashPw(pw); await DLS.patch('users', u.id, {pw: pwd});
      sessionStorage.setItem(SK, JSON.stringify({uid: u.id, v: pwd.v, t: Date.now()})); toast('Mot de passe enregistré'); view = 'home';
      if (want && can(u, want.z)) return afterLogin(u); return appView();
    }
    if (f.matches('.tm-user') && isAdmin(u)) {
      const id = f.dataset.id, ident = v('u-i').trim().toLowerCase(), acces = Object.fromEntries(ZONES.map(([z]) => [z, f.querySelector(`input[name=z][value=${z}]`).checked])), role = v('u-r');
      if (users().some(x => x.ident === ident && x.id !== id)) { err.textContent = 'Identifiant déjà utilisé.'; return; }
      const data = {nom: v('u-n').trim(), ident, role, ag: v('u-a'), acces};
      if (id) { const x = DLS.get('users', id);
        if (isAdmin(x) && role !== 'Administrateur' && admins().length < 2) { err.textContent = 'Il faut garder au moins un administrateur.'; return; }
        await run(DLS.patch('users', id, data), 'Compte mis à jour'); editId = null; return appView(); }
      if (users().length >= MAX) { err.textContent = 'Limite de 10 comptes atteinte.'; return; }
      const pw = v('u-p'), r = pwRule(pw); if (r) { err.textContent = 'Mot de passe provisoire : ' + r; return; }
      err.textContent = 'Chiffrement du mot de passe…'; const pwd = await hashPw(pw);
      await run(DLS.add('users', {...data, actif: true, pw: {...pwd, provisoire: true}}, 'usr'), 'Identifiant créé'); appView(); reveal(data.nom, ident, pw);
    }
  });

  function show() { document.title = 'DL Outillage Team'; if (me()) appView(); else loginView(); }
  function refresh() { if (root.hidden || busy) return; if (!me() && root.querySelector('.tm-login') && !noPw()) return; const a = document.activeElement; if (a && root.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return; show(); }
  /* Garde : appelée par l'aiguillage avant d'ouvrir l'application, le dashboard ou la comptabilité. */
  function gate(z, h) { const u = me(); if (can(u, z) && !u.pw?.provisoire) return true; want = {z, h}; if (u && !u.pw?.provisoire) toast(`Votre compte n’a pas accès : ${ZL[z]}`); return false; }
  return {show, refresh, gate, me, allowed, logout, can, _hash: hashPw, _check: checkPw};
})();
