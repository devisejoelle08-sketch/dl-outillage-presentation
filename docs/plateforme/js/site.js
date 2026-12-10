/* Site DL Outillage : une page par adresse (#accueil, #location, #categorie-…, #materiel-…, etc.). */
{
const U = 'img/';
const CATS = [
  ['gros-oeuvre-et-terrassement', 'Gros œuvre et terrassement', '2021/10/Prix-terrassement-1024x683-1.jpg', 'pelle'],
  ['nacelles', 'Nacelles', '2021/10/nacelles-telescopiques-jusqu-a-41-m-de-hauteur-1200sjp-1350sjp-002615948-product_maxi.jpg', 'nacelle'],
  ['espaces-verts', 'Espaces verts', '2021/10/SERVI_ESPACES_VERTS2.jpg', 'tondeuse'],
  ['compresseurs-air-comprime', 'Compresseurs et air comprimé', '2021/10/compresseur-d-air-diesel-e-air-250-009832945-product_maxi.jpeg', 'compresseur'],
  ['batiment-genie-civil', 'Bâtiment et génie civil', '2021/10/617b8472e308.jpg', 'betonniere'],
  ['perforation-sciage', 'Perforation et sciage', '2021/10/sciage-a-main-54-l760-h550.jpg', 'outil'],
  ['groupe-electrogene-eclairage', 'Groupes électrogènes et éclairage', '2021/10/hub-groupe-electrogene-pjp5c20a1fd45a8dc00011eead4.jpg', 'groupe'],
  ['renovation-peinture', 'Rénovation et peinture', '2021/10/104956ab401e14e405b0aa282d1fda53.jpeg', 'nettoyeur'],
  ['travaux-du-bois', 'Travaux du bois', '2021/10/choisir_une_ponceuse_a_parquet_les_conseils.jpg', 'outil'],
  ['nettoyage', 'Nettoyage', '2021/10/nettoyeur-haute-pression-750x410-1.jpg', 'nettoyeur'],
  ['transport-manutention', 'Transport et manutention', '2021/10/support-dalle-goulotte-gravats.jpg', 'camion'],
  ['amenagement-de-chantier', 'Aménagement de chantier', '2021/10/signalisation-de-chantier.jpg', 'barriere'],
  ['soudure-pompe-plomberie', 'Soudure, pompe et plomberie', '2021/10/57fb766256de0-main-14365061.jpg', 'groupe'],
  ['outillage-divers', 'Outillage divers', '2021/10/S0-mecanique-rothewald-cle-dynamometrique-serrez-sans-stresser-603320.jpg', 'outil']];
const FIX = {'Perçeuse magnétique': 'Perceuse magnétique', 'Mat. d’éclairage': 'Mât d’éclairage'};
let ITEMS = DLS.items();
const VENTE = window.DL_DATA.vente;
const NEWS = [
  ['18 septembre 2026', 'Gerbeur à la location chez DL Outillage !', '2026/09/1-300x158.jpg'],
  ['18 septembre 2026', 'Nouveauté de la rentrée', '2026/09/pellet-2026-200x300.png'],
  ['2 juillet 2026', 'En location chez nous !', '2026/07/1000029018-300x300.png'],
  ['18 juin 2026', 'Arrivage de juin', '2026/06/1000027989-200x300.png'],
  ['17 juin 2026', 'Elle est enfin prête !', '2026/06/1000027974-1-300x225.jpg'],
  ['28 avril 2026', 'Nouveauté : laser Geo Fennel à la vente', '2026/04/file_000000003f8072469c256325bb860cef-200x300.png']];
const BRANDS = 'ACF Agria Altrad Atlas Atlas·Copco Ausa Bobcat Bosch Brennenstuhl Dimaco Etesia Etramo Flex France·Power Gehl Geo·Fennel Golz Graco Hamm Honda Hubière Husqvarna Imer Iseki Iveco JLG Kubota Lacme Makita Metabo Mondelin Multitel Norton Rabaud Saelen Secomat Sima SPLUS Yanmar'.split(' ').map(b => b.replace('·', ' '));
const AG = [
  {v: 'Louvroil', a: '246 route d’Avesnes, 59720 Louvroil', t: '03 27 65 04 86', m: 'locationdl@orange.fr', h: 'Lundi au vendredi : 8 h – 12 h et 13 h 30 – 18 h', q: '246+route+d%27Avesnes+59720+Louvroil'},
  {v: 'Fourmies', a: 'ZI La Marlière, rue Marceau Batteux, 59610 Fourmies', t: '03 27 62 37 51', m: 'dloutillagefourmies@orange.fr', h: 'Lundi au vendredi : 8 h – 12 h et 14 h – 18 h', q: 'ZI+La+Marli%C3%A8re+rue+Marceau+Batteux+59610+Fourmies'}];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const eur = n => new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0}).format(n);
const thumb = u => u || null;
const pic = (src, art, alt, full = '') => src ? `<img class="real" loading="lazy" src="${esc(src)}" ${full ? `data-full="${esc(full)}"` : ''} data-art="${art}" alt="${esc(alt)}">` : `<div class="vis">${DLArt(art)}</div>`;
const catOf = i => CATS[i.c];
const priceTxt = i => i.prixJour != null ? `dès ${eur(i.prixJour)} TTC / jour` : i.prixHeure != null ? `${eur(i.prixHeure)} TTC / heure` : 'Tarif sur devis';
const dispoChip = i => i.dispo > 0 ? `<span class="chip ok">${i.dispo} disponible${i.dispo > 1 ? 's' : ''} sur ${i.qte}</span>` : `<span class="chip warn">Tout est loué</span>`;

/* Photo bloquée ou absente : illustration de secours */
document.addEventListener('error', e => { const t = e.target; if (t.tagName !== 'IMG' || !t.classList.contains('real')) return;
  if (t.dataset.full && !t.dataset.tried) { t.dataset.tried = 1; t.src = t.dataset.full; return; }
  if (t.classList.contains('bgphoto')) { t.remove(); return; }
  const d = document.createElement('div'); d.className = 'vis'; d.innerHTML = DLArt(t.dataset.art); t.replaceWith(d); }, true);

const card = i => `<a class="card plate reveal" href="#materiel-${i.id}"><div class="ph">${pic(thumb(i.img), i.art, i.nom, i.img)}</div>
  <div class="bd"><span class="small mute">${esc(catOf(i)?.[1] || '')}${i.nouveau ? ' · <b style="color:var(--red)">Nouveau</b>' : ''}</span><h3>${esc(i.nom)}</h3><span class="small">${i.dispo > 0 ? `<span style="color:var(--ok)">● ${i.dispo} dispo.</span>` : '<span style="color:var(--warn)">● loué</span>'}</span><div class="pr"><b class="small">${priceTxt(i)}</b><span class="go">Voir →</span></div></div></a>`;
const catCard = ([s, n, img, art], k) => { const nb = ITEMS.filter(i => i.c === k).length;
  return `<a class="card cat plate reveal" href="#categorie-${s}"><div class="ph"><span class="count">${nb}</span>${pic(U + img, art, n)}</div><div class="bd"><h3>${esc(n)}</h3><span class="go">${nb} matériel${nb > 1 ? 's' : ''} →</span></div></a>`; };
const crumb = (...p) => `<nav class="crumb" aria-label="Fil d’Ariane"><a href="#accueil">Accueil</a>${p.map(([h, t]) => ` / ${h ? `<a href="${h}">${esc(t)}</a>` : esc(t)}`).join('')}</nav>`;
const agCards = () => AG.map(a => `<div class="plate"><div class="kick">Agence</div><h3>${a.v}</h3><p>${a.a}<br><b class="nowrap">${a.t}</b><br>${a.m}</p><p class="mute small">${a.h}</p>
  <a class="btn" href="https://www.google.com/maps/search/?api=1&query=${a.q}">Itinéraire</a></div>`).join('');

const PAGES = {
  accueil: () => `
  <section class="hero"><div class="bgimg"><img class="real bgphoto" src="${U}2021/09/DSC00692.jpg" alt="" data-art="pelle"></div><div class="floor"></div>
    <div class="txt"><div class="kick">Location · Vente · Dépannage · Livraison</div>
      <h1>Le matériel de chantier, prêt à partir.</h1>
      <p class="lead">Mini-pelles, nacelles, compactage, espaces verts, outillage : louez à la journée dans nos agences de Louvroil et Fourmies, ou faites-vous livrer sur chantier.</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn red" href="#location">Voir le matériel</a><a class="btn" href="#contact">Demander un devis</a></div>
      <div class="hud"><div><b>${ITEMS.length}</b><span>matériels à louer</span></div><div><b>${CATS.length}</b><span>catégories</span></div><div><b>2</b><span>agences</span></div><div><b>2000</b><span>année de création</span></div></div></div>
    <div class="stage" id="hero3d" aria-label="Logo DL Outillage en 3D"></div></section>
  <section class="band"><div class="wrap"><div class="kick">Nos services</div><h2>Tout pour le chantier, au même comptoir</h2><div class="svc">
    <div class="plate reveal"><div class="n">01</div><h3>Location</h3><p class="mute">À la journée ou au long cours, pour les professionnels et les particuliers.</p><a class="go" style="color:var(--red);font-weight:700;text-decoration:none" href="#location">Le parc →</a></div>
    <div class="plate reveal"><div class="n">02</div><h3>Vente</h3><p class="mute">Machines professionnelles, outillage et consommables à prix attractifs.</p><a style="color:var(--red);font-weight:700;text-decoration:none" href="#vente-et-depannage">La vente →</a></div>
    <div class="plate reveal"><div class="n">03</div><h3>Dépannage</h3><p class="mute">Notre atelier répare l’électroportatif comme les engins de chantier.</p><a style="color:var(--red);font-weight:700;text-decoration:none" href="#vente-et-depannage">L’atelier →</a></div>
    <div class="plate reveal"><div class="n">04</div><h3>Livraison</h3><p class="mute">Livraison et reprise sur votre chantier, aux horaires convenus.</p><a style="color:var(--red);font-weight:700;text-decoration:none" href="#contact">Nous contacter →</a></div></div></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><div class="kick">Le parc</div><h2>${ITEMS.length} matériels dans ${CATS.length} catégories</h2><div class="grid">${CATS.map(catCard).join('')}</div></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><div class="kick">Les plus demandés</div><h2>Prix affichés, réservation en ligne</h2>
    <div class="grid">${[...ITEMS.filter(i => i.nouveau), ...['mini-pelleteuses-de-1-a-10-tonnes', 'nacelle-articulee-automotrice-diesel', 'camion-nacelle', 'chariot-elevateur', 'dumper', 'les-nettoyeurs-haute-pression', 'grignoteuse-de-souche', 'remorques'].map(s => ITEMS.find(i => i.slug === s))].filter(Boolean).slice(0, 8).map(card).join('')}</div></div></section>
  <section class="band" style="background:linear-gradient(180deg,transparent,#ff3b2f10,transparent)"><div class="wrap"><div class="kick">Qualité et sécurité</div><h2>Chaque machine part contrôlée</h2><div class="why">
    <div class="plate reveal"><h3>Testée au retour</h3><p class="mute">Chaque machine est vérifiée à l’atelier après chaque location, sous la responsabilité d’un technicien.</p></div>
    <div class="plate reveal"><h3>Démonstration au départ</h3><p class="mute">Prise en main, test de démarrage et conseils d’utilisation avant de partir, contrat à l’appui.</p></div>
    <div class="plate reveal"><h3>Protections fournies</h3><p class="mute">Casque, lunettes, masque, protections auditives. Seuls les consommables utilisés sont facturés.</p></div>
    <div class="plate reveal"><h3>Contrôles à jour</h3><p class="mute">Nous vérifions que les certificats de contrôle obligatoires sont présents et valides.</p></div></div></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><div class="kick">Actualités</div><h2>Du nouveau au dépôt</h2><div class="grid">${NEWS.slice(0, 3).map(newsCard).join('')}</div>
    <p style="margin-top:20px"><a class="btn" href="#actualites">Toutes les actualités</a></p></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><div class="kick">Nos agences</div><h2>Louvroil et Fourmies</h2><div class="ag">${agCards()}</div></div></section>`,

  location: () => `<div class="wrap">${crumb([0, 'Location'])}<div class="phead"><div class="kick">Location</div><h1>Le parc de location</h1>
    <p class="mute" style="max-width:60ch">${ITEMS.length} matériels pour les professionnels et les particuliers. Cherchez une machine ou parcourez les catégories.</p>
    <div class="tools"><input type="search" id="q" placeholder="Rechercher : nacelle, plaque, tronçonneuse…" aria-label="Rechercher du matériel"></div><div id="res"></div></div>
    <div class="grid" style="margin-bottom:60px">${CATS.map(catCard).join('')}</div></div>`,

  vente: () => `<div class="wrap">${crumb([0, 'Vente et dépannage'])}<div class="phead"><div class="kick">Vente et dépannage</div><h1>Acheter, réparer, entretenir</h1>
    <p class="mute" style="max-width:62ch">Nous vendons une large gamme de machines professionnelles à prix attractifs, et notre atelier répare votre outillage, de l’électroportatif aux engins de chantier.</p></div>
    <h2>En vente au magasin</h2><div class="grid">${VENTE.map(v => `<div class="card plate reveal"><div class="ph">${pic(v.img, 'outil', v.nom)}</div><div class="bd"><h3>${esc(v.nom)}</h3>${v.desc ? `<p class="small mute">${esc(v.desc)}</p>` : ''}<div class="pr"><b class="small">Prix en magasin</b><a class="go" href="#contact">Renseignements →</a></div></div></div>`).join('')}</div>
    <div class="band"><div class="why"><div class="plate"><h3>Atelier de dépannage</h3><p class="mute">Diagnostic, réparation et entretien de vos machines, quelle que soit la marque. Apportez-la à l’agence ou demandez un enlèvement.</p><a class="btn red" href="#contact">Demander une réparation</a></div>
    <div class="plate"><h3>Les marques que nous suivons</h3><div class="brands">${BRANDS.map(b => `<span>${b}</span>`).join('')}</div></div></div></div></div>`,

  qui: () => `<div class="wrap">${crumb([0, 'Qui sommes-nous'])}<div class="phead"><div class="kick">Qui sommes-nous</div><h1>Depuis 2000, au service des chantiers de l’Avesnois</h1></div>
    <div class="prose"><p>DL Outillage a été créée en 2000 par Didier Lemaire et n’a cessé de grandir depuis. Bricoleurs, artisans et entreprises du bâtiment trouvent chez nous une large sélection de matériel des grandes marques, en travaux publics, bâtiment, espaces verts, rénovation et travail en hauteur.</p>
    <p>Nous privilégions des machines récentes. Vous ne trouvez pas ce qu’il vous faut sur le site ? Appelez-nous : notre parc ne se résume pas à ces pages.</p>
    <h2>La location et la livraison</h2><p>Nous vous aidons à établir le devis, à réserver et à vous faire livrer sur chantier aux horaires convenus. Avant chaque départ : démonstration, test de sécurité, conseils et contrat. Une caution est demandée ; au retour, nous vérifions l’état et le niveau de carburant, puis nous vous la rendons.</p>
    <h2>La qualité</h2><p>Chaque machine est testée et contrôlée à l’atelier à son retour de location, sous la responsabilité d’un technicien.</p>
    <h2>La sécurité</h2><p>Les équipements de protection sont fournis : casque, lunettes, masque, protections auditives. Ce qui n’a pas servi peut être rendu. Nous vérifions que les certificats de contrôle obligatoires sont présents et valides.</p>
    <h2>Le dépannage et la vente</h2><p>Notre atelier répare l’outillage, de l’électroportatif aux engins. Nous vendons aussi des machines professionnelles à prix attractifs.</p>
    <p style="margin:30px 0 60px"><a class="btn red" href="#location">Voir le parc</a></p></div></div>`,

  actualites: () => `<div class="wrap">${crumb([0, 'Actualités'])}<div class="phead"><div class="kick">Actualités</div><h1>Les nouvelles du dépôt</h1></div><div class="grid" style="margin-bottom:60px">${NEWS.map(newsCard).join('')}</div></div>`,

  contact: () => `<div class="wrap">${crumb([0, 'Contact'])}<div class="phead"><div class="kick">Contact</div><h1>Une question, un devis ?</h1><p class="mute">Appelez l’agence la plus proche ou écrivez-nous : réponse sous un jour ouvré.</p></div>
    <div class="prod" style="margin-bottom:60px"><div class="ag" style="grid-template-columns:1fr">${agCards()}</div>${form('Votre message', '')}</div></div>`,

  mentions: () => `<div class="wrap">${crumb([0, 'Mentions légales'])}<div class="prose" style="margin-bottom:60px"><h1>Mentions légales</h1>
    <h2>Éditeur</h2><p>DL OUTILLAGE, EURL au capital de 120 000 €<br>246 route d’Avesnes, 59720 Louvroil<br>SIREN 431 311 133 · SIRET 431 311 133 00026<br>Téléphone : 03 27 65 04 86 · locationdl@orange.fr</p>
    <h2>Directrice de la publication</h2><p>Solène Vanderstichel, gérante.</p>
    <h2>Hébergement</h2><p>OVH SAS, 2 rue Kellermann, 59053 Roubaix Cedex 1.</p>
    <h2>Photos</h2><p>Les photos du matériel appartiennent à DL Outillage ou à leurs auteurs. Toute reproduction est interdite sans autorisation.</p></div></div>`,

  confidentialite: () => `<div class="wrap">${crumb([0, 'Politique de confidentialité'])}<div class="prose" style="margin-bottom:60px"><h1>Politique de confidentialité</h1>
    <p>Les informations envoyées par les formulaires (nom, téléphone, e-mail, message) servent uniquement à répondre à votre demande de devis ou de réservation. Elles ne sont ni vendues ni cédées.</p>
    <h2>Durée de conservation</h2><p>Trois ans après le dernier contact, sauf obligation légale (factures : dix ans).</p>
    <h2>Vos droits</h2><p>Vous pouvez accéder à vos données, les rectifier ou les faire effacer en écrivant à locationdl@orange.fr ou au 246 route d’Avesnes, 59720 Louvroil. Vous pouvez aussi saisir la CNIL.</p>
    <h2>Cookies</h2><p>Ce site n’utilise pas de cookie publicitaire.</p></div></div>`
};
function newsCard([d, t, img]) { return `<article class="card news plate reveal"><div class="ph">${pic(U + img, 'pelle', t)}</div><div class="bd"><time>${d}</time><h3>${esc(t)}</h3></div></article>`; }
function form(title, prod, pid) {
  return `<form class="plate form" data-prod="${esc(prod)}" data-id="${esc(pid || '')}"><h2 style="font-size:26px">${title}</h2>
    ${prod ? `<div class="row2"><div><label for="f-d">Date de début</label><input id="f-d" type="date" required></div><div><label for="f-n">Durée (jours)</label><input id="f-n" type="number" min="1" value="1" required></div></div>` : ''}
    <div class="row2"><div><label for="f-nom">Nom</label><input id="f-nom" required autocomplete="name"></div><div><label for="f-tel">Téléphone</label><input id="f-tel" type="tel" required autocomplete="tel"></div></div>
    <div class="row2"><div><label for="f-mail">E-mail</label><input id="f-mail" type="email" autocomplete="email"></div><div><label for="f-ag">Agence</label><select id="f-ag"><option>Louvroil</option><option>Fourmies</option></select></div></div>
    <label for="f-msg">Message</label><textarea id="f-msg">${prod ? `Bonjour, je souhaite louer : ${esc(prod)}.` : ''}</textarea>
    <label style="display:flex;gap:10px;align-items:flex-start;font-weight:400"><input type="checkbox" required style="width:20px;min-height:20px;margin-top:3px;flex:none"><span>J’accepte que mes données servent à traiter ma demande (<a href="#confidentialite">confidentialité</a>).</span></label>
    <button class="btn red" style="width:100%;margin-top:16px">${prod ? 'Demander la réservation' : 'Envoyer'}</button><div class="out" aria-live="polite"></div></form>`;
}
function catPage(s) {
  const k = CATS.findIndex(c => c[0] === s); if (k < 0) return null; const [, n] = CATS[k]; const list = ITEMS.filter(i => i.c === k);
  return `<div class="wrap">${crumb(['#location', 'Location'], [0, n])}<div class="phead"><div class="kick">Catégorie</div><h1>${esc(n)}</h1><p class="mute">${list.length} matériel${list.length > 1 ? 's' : ''} à louer. Tarifs TTC, caution demandée au départ.</p></div>
    <div class="grid" style="margin-bottom:60px">${list.map(card).join('')}</div></div>`;
}
function prodPage(s) {
  const i = ITEMS.find(x => x.id === s); if (!i) return null; const [cs, cn] = catOf(i) || CATS[13]; const rel = ITEMS.filter(x => x.c === i.c && x !== i).slice(0, 4);
  return `<div class="wrap">${crumb(['#location', 'Location'], ['#categorie-' + cs, cn], [0, i.nom])}
    <div class="prod" style="margin:10px 0 40px"><div><div class="ph plate">${i.img ? `<img class="real" src="${esc(i.img)}" data-full="${esc(i.img)}" data-art="${i.art}" alt="${esc(i.nom)}">` : `<div class="vis">${DLArt(i.art)}</div>`}</div>${i.photo === 'web' ? '<p class="small mute" style="margin:6px 2px 0">Photo non contractuelle (modèle équivalent)</p>' : ''}${i.video ? `<video class="plate" src="${esc(i.video)}" controls muted playsinline loop style="width:100%;margin-top:12px;background:#000"></video>` : ''}</div>
    <div><div class="kick">${esc(cn)}</div><h1 style="font-size:clamp(32px,4vw,52px)">${esc(i.nom)}</h1><div class="price">${priceTxt(i)}</div><p class="small mute">Prix TTC. Caution demandée au départ.</p>
      <p style="font-size:18px">${esc(i.desc || '')}</p>${i.specs.length ? `<h3>Modèles et caractéristiques</h3><ul class="specs">${i.specs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn red" href="#resa" data-scroll="resa">Réserver ce matériel</a>${dispoChip(i)}</div></div></div>
    <div id="resa" style="max-width:760px;margin-bottom:60px">${form('Demande de réservation', i.nom, i.id)}</div>
    ${rel.length ? `<h2>Dans la même catégorie</h2><div class="grid" style="margin-bottom:60px">${rel.map(card).join('')}</div>` : ''}</div>`;
}

/* routes */
const R = {accueil: 'accueil', location: 'location', 'vente-et-depannage': 'vente', 'qui-sommes-nous': 'qui', actualites: 'actualites', contact: 'contact', 'mentions-legales': 'mentions', confidentialite: 'confidentialite'};
const TITLES = {accueil: 'Location de matériel à Louvroil et Fourmies', location: 'Location', vente: 'Vente et dépannage', qui: 'Qui sommes-nous', actualites: 'Actualités', contact: 'Contact', mentions: 'Mentions légales', confidentialite: 'Confidentialité'};
const main = document.getElementById('main');
let hero = null, lastH = null, flash = null;
function route(keep) {
  ITEMS = DLS.items();
  const h = location.hash.slice(1) || 'accueil'; let html = null, key = R[h], title = '';
  if (key) { html = PAGES[key](); title = TITLES[key]; }
  else if (h.startsWith('categorie-')) { html = catPage(h.slice(10)); title = CATS.find(c => c[0] === h.slice(10))?.[1]; }
  else if (h.startsWith('materiel-')) { html = prodPage(h.slice(9)); title = ITEMS.find(i => i.id === h.slice(9))?.nom; key = 'location'; }
  if (h.startsWith('categorie-')) key = 'location';
  if (!html) { html = PAGES.accueil(); key = 'accueil'; title = TITLES.accueil; }
  const y = scrollY, q0 = document.getElementById('q')?.value;
  main.innerHTML = html; document.title = `${title} · DL Outillage`;
  document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', R[a.getAttribute('href').slice(1)] === key));
  document.querySelector('.nav').classList.remove('open');
  if (keep && h === lastH) { scrollTo(0, y); main.querySelectorAll('.reveal').forEach(e => e.classList.add('in')); } else window.scrollTo(0, 0);
  lastH = h;
  if (key === 'accueil' && window.mountLogo3D) { if (!hero) { hero = document.createElement('div'); hero.style.cssText = 'position:absolute;inset:0'; document.getElementById('hero3d').appendChild(hero); mountLogo3D(hero, {dist: 11.5}); } else document.getElementById('hero3d').appendChild(hero); }
  const q = document.getElementById('q');
  if (q) { const run = () => { const v = q.value.trim().toLowerCase(); const r = v.length < 2 ? [] : ITEMS.filter(i => (i.nom + ' ' + (i.desc || '')).toLowerCase().includes(v));
    document.getElementById('res').innerHTML = v.length < 2 ? '' : r.length ? `<p class="mute">${r.length} résultat${r.length > 1 ? 's' : ''}</p><div class="grid" style="margin-bottom:30px">${r.map(card).join('')}</div>` : `<p class="mute">Aucun matériel trouvé. Appelez-nous : notre parc ne se limite pas au site.</p>`; reveal(); };
    q.addEventListener('input', run); if (keep && q0) { q.value = q0; run(); } }
  const d = document.getElementById('f-d'); if (d) d.value = new Date().toISOString().slice(0, 10);
  if (flash && flash.h === h && Date.now() - flash.t < 20000) { const o = main.querySelector('form.form .out'); if (o) o.innerHTML = flash.html; }
  reveal();
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
function reveal() { document.querySelectorAll('#main .reveal:not(.in)').forEach(el => io.observe(el)); }
document.addEventListener('submit', async e => { const f = e.target.closest('form.form'); if (!f) return; e.preventDefault();
  const out = f.querySelector('.out'), v = id => f.querySelector(id)?.value?.trim() || '', ag = v('#f-ag'), prod = f.dataset.prod;
  const btn = f.querySelector('button'); btn.disabled = true;
  try {
    DLS.setWho({nom: v('#f-nom') || 'Visiteur', src: 'site'});
    if (prod) { const i = DLS.item(f.dataset.id), j = Math.max(1, +v('#f-n') || 1);
      await DLS.add('locations', {statut: 'demande', mat: f.dataset.id, matNom: i?.nom || prod, client: null, clientNom: v('#f-nom'), tel: v('#f-tel'), mail: v('#f-mail'), agence: ag, debut: v('#f-d'), jours: j, unite: 'jour', qte: 1, pu: i?.prixJour ?? null, montant: i?.prixJour != null ? i.prixJour * j : null, message: v('#f-msg')}, 'web');
    } else await DLS.add('messages', {nom: v('#f-nom'), tel: v('#f-tel'), mail: v('#f-mail'), agence: ag, texte: v('#f-msg'), lu: false}, 'msg');
    flash = {h: location.hash.slice(1) || 'accueil', t: Date.now(), html: `<div class="okmsg">Merci ${esc(v('#f-nom'))}, votre demande est arrivée à l’agence de ${esc(ag)} : elle apparaît déjà dans l’application et le dashboard. Pour une urgence : ${ag === 'Fourmies' ? AG[1].t : AG[0].t}.</div>`}; out.innerHTML = flash.html;
    f.querySelectorAll('input:not([type=checkbox]):not([type=date]):not([type=number]),textarea').forEach(x => { x.value = ''; });
  } catch (err) { out.innerHTML = `<div class="okmsg" style="border-color:var(--warn);color:var(--warn)">Envoi impossible pour l’instant (${esc(err.message || err)}). Appelez le ${ag === 'Fourmies' ? AG[1].t : AG[0].t}.</div>`; }
  btn.disabled = false; });
document.addEventListener('click', e => { const s = e.target.closest('[data-scroll]'); if (s) { e.preventDefault(); document.getElementById(s.dataset.scroll)?.scrollIntoView({behavior: 'smooth'}); } });
document.querySelector('.burger').onclick = () => document.querySelector('.nav').classList.toggle('open');
let logoOn = false;
window.SiteView = {
  show() { if (!logoOn && window.mountLogo3D) { logoOn = true; mountLogo3D(document.querySelector('#siteRoot .brand .l3d'), {mini: true, intro: false}); } route(); },
  refresh() { const a = document.activeElement; if (a && main.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.id !== 'q') return; route(true); }
};
document.getElementById('agfoot').innerHTML = AG.map(a => `<div><b>${a.v}</b><br>${a.a}<br>${a.t}<br>${a.m}<br><span class="mute small">${a.h}</span></div>`).join('');
}
