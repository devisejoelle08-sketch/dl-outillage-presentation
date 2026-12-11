/* Version de démonstration en ligne : ouvre directement l'application, le dashboard et la comptabilité
   avec le compte « Démonstration » (identifiant demo, mot de passe Demo2026), partagé par les appareils reliés. */
(() => {
  const SK = 'dl-team-session', PW = 'Demo2026', ID = 'usr-demo';
  const ready = () => new Promise(r => { const t = setInterval(() => { if (window.DLS && DLS.st.synced && window.DLT) { clearInterval(t); r(); } }, 60); });
  let creating = false, shown = false;
  function bind() {
    const u = DLS.get('users', ID); if (!u?.pw?.hash) return false;
    let s = null; try { s = JSON.parse(sessionStorage.getItem(SK) || 'null'); } catch (e) {}
    if (DLT.me()) return true;
    if (window.DL_APK) return true; // application Android : vraie connexion avec l’identifiant créé dans DL Outillage Team
    sessionStorage.setItem(SK, JSON.stringify({uid: ID, v: u.pw.v, t: Date.now()}));
    dispatchEvent(new HashChangeEvent('hashchange')); banner(); return true;
  }
  function banner() {
    if (shown) return; shown = true; if (document.body.dataset.mode === 'app') return; const b = document.createElement('div'); b.className = 'demo-bn'; b.textContent = 'Version de démonstration · identifiant demo, mot de passe Demo2026';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:9999;background:#d32f2f;color:#fff;font:600 13px/1.2 system-ui,sans-serif;padding:8px 14px;border-radius:20px;box-shadow:0 4px 18px #0008;pointer-events:none;max-width:92vw;text-align:center';
    document.body.appendChild(b); setTimeout(() => b.remove(), 7000);
  }
  (async () => {
    await ready();
    if (location.protocol === 'https:' || window.DL_RELAY) await new Promise(r => setTimeout(r, 1800)); // laisse arriver la base d'un appareil déjà relié
    if (!bind() && !creating) { creating = true;
      const pw = await DLT._hash(PW);
      if (!DLS.get('users', ID)?.pw?.hash) await DLS.put('users', ID, {nom: 'Démonstration', ident: 'demo', role: 'Administrateur', ag: 'Louvroil', acces: {app: true, dash: true, compta: true}, actif: true, pw, cree: '2026-01-01'});
      bind(); }
    DLS.on(() => { if (!DLT.me()) bind(); });
  })();
})();
