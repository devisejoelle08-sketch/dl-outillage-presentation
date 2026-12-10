/* Version de démonstration en ligne : ouvre directement l'application, le dashboard et la comptabilité
   avec un compte « Démonstration » (identifiant demo, mot de passe Demo2026). La gestion des accès reste visible dans DL Outillage Team. */
(() => {
  const SK = 'dl-team-session', PW = 'Demo2026';
  const ready = () => new Promise(r => { const t = setInterval(() => { if (window.DLS && DLS.st.synced && window.DLT) { clearInterval(t); r(); } }, 60); });
  (async () => {
    await ready(); if (DLT.me()) return;
    let u = DLS.list('users').find(x => x.ident === 'demo'), id;
    if (!u || !u.pw?.hash) {
      const pw = await DLT._hash(PW), d = {nom: 'Démonstration', ident: 'demo', role: 'Administrateur', ag: 'Louvroil', acces: {app: true, dash: true, compta: true}, actif: true, pw};
      id = u ? (await DLS.patch('users', u.id, d), u.id) : await DLS.add('users', d, 'usr');
    } else id = u.id;
    sessionStorage.setItem(SK, JSON.stringify({uid: id, v: DLS.get('users', id).pw.v, t: Date.now()}));
    dispatchEvent(new HashChangeEvent('hashchange'));
    const b = document.createElement('div'); b.textContent = 'Version de démonstration · identifiant demo, mot de passe Demo2026';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:9999;background:#d32f2f;color:#fff;font:600 13px/1 system-ui,sans-serif;padding:8px 14px;border-radius:20px;box-shadow:0 4px 18px #0008;pointer-events:none';
    document.body.appendChild(b); setTimeout(() => b.remove(), 7000);
  })();
})();
