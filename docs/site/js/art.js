/* Illustrations de secours quand une photo ne peut pas s'afficher. */
window.DLArt = (() => {
  const G = '#2a2d31', S = '#9aa3ad', R = '#d7261e', W = '#f3f1ed';
  const wheel = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${G}"/><circle cx="${x}" cy="${y}" r="${r*.45}" fill="${S}"/>`;
  const ART = {
    pelle:`<rect x="58" y="116" width="104" height="22" rx="11" fill="${G}"/>${[72,94,116,138].map(x=>`<circle cx="${x+5}" cy="127" r="6" fill="${S}"/>`).join('')}
      <rect x="70" y="84" width="88" height="32" rx="6" fill="${R}"/><rect x="118" y="50" width="38" height="40" rx="5" fill="${R}"/><rect x="124" y="56" width="26" height="22" rx="3" fill="#bcd3e6" opacity=".85"/>
      <g class="a-arm" style="transform-origin:84px 92px"><path d="M84 92 L54 48 L28 86" fill="none" stroke="${R}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 82 l18 4 -4 20 q-14 2 -20 -10z" fill="${G}"/></g>`,
    nacelle:`<rect x="50" y="116" width="140" height="18" rx="4" fill="${R}"/>${wheel(70,138,10)}${wheel(170,138,10)}
      <g class="a-lift" style="transform-origin:120px 116px">${[0,1,2].map(i=>`<path d="M64 ${112-i*22} L176 ${90-i*22} M64 ${90-i*22} L176 ${112-i*22}" stroke="${G}" stroke-width="6"/>`).join('')}
      <rect x="52" y="34" width="136" height="12" rx="2" fill="${R}"/><path d="M56 34 V14 H184 V34 M90 14 V34 M150 14 V34" fill="none" stroke="${S}" stroke-width="4"/></g>`,
    compresseur:`<path d="M30 112 H6" stroke="${G}" stroke-width="6" stroke-linecap="round"/><rect x="30" y="56" width="164" height="66" rx="14" fill="${R}"/>
      ${[0,1,2,3,4,5].map(i=>`<rect x="${120+i*11}" y="70" width="5" height="36" rx="2" fill="${G}" opacity=".7"/>`).join('')}<rect x="44" y="68" width="56" height="16" rx="3" fill="${W}"/>${wheel(112,130,16)}`,
    groupe:`<g class="a-vib"><rect x="44" y="52" width="150" height="80" rx="8" fill="${R}"/><rect x="56" y="64" width="64" height="40" rx="4" fill="${G}"/>${[0,1].map(i=>`<circle cx="${74+i*28}" cy="84" r="8" fill="${W}"/>`).join('')}
      ${[0,1,2,3,4].map(i=>`<rect x="134" y="${64+i*11}" width="48" height="5" rx="2" fill="${G}" opacity=".7"/>`).join('')}<rect x="168" y="36" width="10" height="18" fill="${S}"/></g>
      <path d="M40 132 H198" stroke="${G}" stroke-width="8" stroke-linecap="round"/>`,
    piqueur:`<g class="a-vib"><rect x="84" y="20" width="72" height="12" rx="6" fill="${G}"/><rect x="104" y="30" width="32" height="64" rx="8" fill="${R}"/><rect x="98" y="54" width="44" height="22" rx="4" fill="${G}"/>
      <rect x="114" y="94" width="12" height="30" fill="${S}"/><path d="M114 124 h12 l-6 16z" fill="${S}"/></g>`,
    betonniere:`<path d="M80 136 L112 86 L148 136" fill="none" stroke="${G}" stroke-width="7"/>${wheel(150,136,12)}
      <g class="a-drum" style="transform-origin:116px 70px"><path d="M78 92 Q70 50 104 34 L136 30 Q164 46 154 92 Q116 112 78 92z" fill="${R}"/><path d="M92 56 H148 M86 74 H156" stroke="${G}" stroke-width="4" opacity=".5"/></g><ellipse cx="120" cy="30" rx="18" ry="6" fill="${G}"/>`,
    plaque:`<path d="M150 104 L196 40" stroke="${G}" stroke-width="7" stroke-linecap="round"/><path d="M186 34 l20 14" stroke="${G}" stroke-width="7" stroke-linecap="round"/>
      <g class="a-vib"><rect x="56" y="70" width="80" height="40" rx="6" fill="${R}"/><rect x="66" y="80" width="30" height="20" rx="3" fill="${G}"/><rect x="40" y="112" width="120" height="16" rx="3" fill="${G}"/></g>`,
    nettoyeur:`<rect x="58" y="50" width="70" height="78" rx="10" fill="${R}"/><rect x="68" y="62" width="50" height="22" rx="4" fill="${G}"/>${wheel(76,132,12)}
      <path d="M126 112 C170 120 170 70 196 64" fill="none" stroke="${G}" stroke-width="5"/><path d="M190 60 l14 -4" stroke="${S}" stroke-width="6" stroke-linecap="round"/>
      <g class="a-spray">${[0,1,2,3].map(i=>`<circle cx="${214+i*8}" cy="${54-i*2+(i%2)*6}" r="2.5" fill="#6fa8dc"/>`).join('')}</g>`
    ,tondeuse:`<rect x="60" y="74" width="96" height="44" rx="14" fill="${R}"/><rect x="80" y="60" width="44" height="20" rx="6" fill="${G}"/>${wheel(72,126,12)}${wheel(146,126,12)}
      <path d="M150 80 L200 30 M188 24 l22 16" stroke="${G}" stroke-width="7" stroke-linecap="round"/>`,
    outil:`<g class="a-vib"><rect x="70" y="56" width="100" height="40" rx="12" fill="${R}"/><rect x="170" y="68" width="34" height="14" rx="3" fill="${S}"/><rect x="204" y="72" width="22" height="6" fill="${G}"/>
      <path d="M96 96 L88 138 H126 L120 96z" fill="${G}"/><rect x="86" y="128" width="44" height="14" rx="3" fill="${G}"/></g>`,
    camion:`<rect x="30" y="64" width="118" height="54" rx="4" fill="${R}"/><path d="M148 78 H184 L206 100 V118 H148z" fill="${R}"/><path d="M156 84 H180 L194 100 H156z" fill="#bcd3e6"/>
      <rect x="30" y="112" width="176" height="10" fill="${G}"/>${wheel(66,126,15)}${wheel(176,126,15)}`,
    barriere:`${[0,1].map(i=>`<g transform="translate(${i*86} 0)"><rect x="36" y="50" width="80" height="62" rx="3" fill="none" stroke="${S}" stroke-width="5"/>${[0,1,2,3,4].map(j=>`<path d="M${48+j*14} 52 V110" stroke="${S}" stroke-width="3"/>`).join('')}
      <rect x="32" y="112" width="12" height="20" fill="${R}"/><rect x="108" y="112" width="12" height="20" fill="${R}"/></g>`).join('')}`
  };
  const art = (k, bg) => `<svg viewBox="0 0 240 160" class="art" role="img" aria-label="Illustration">${bg?`<rect width="240" height="160" fill="${bg}"/>`:''}<ellipse cx="120" cy="146" rx="96" ry="7" fill="#000" opacity=".14"/>${ART[k]||ART.groupe}</svg>`;

  return art;
})();
