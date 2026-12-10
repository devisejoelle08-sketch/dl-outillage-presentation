/* Logo DL Outillage en 3D : lettres DL extrudées, couronne dentée en acier, plaque "OUTILLAGE". */
window.mountLogo3D = function (host, opt = {}) {
  if (!window.THREE) { host.innerHTML = window.DL ? '' : ''; return null; }
  const T = THREE;
  const W = () => host.clientWidth || 600, H = () => host.clientHeight || 400;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opt.capture }); }
  catch (e) { host.classList.add('no3d'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W(), H());
  renderer.outputEncoding = T.sRGBEncoding;
  host.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(32, W() / H(), 0.1, 100);
  cam.position.set(0, opt.mini ? 0 : 0.2, opt.dist || (opt.mini ? 7.4 : 11));

  scene.add(new T.HemisphereLight(0xffffff, 0x30343a, 0.75));
  const key = new T.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new T.PointLight(0xff6a4d, 2.2, 30); rim.position.set(-6, -2, -3); scene.add(rim);
  const cool = new T.PointLight(0x7fb4ff, 1.2, 30); cool.position.set(6, 3, -4); scene.add(cool);

  const red = new T.MeshStandardMaterial({ color: 0xd7261e, metalness: 0.35, roughness: 0.28 });
  const edge = new T.MeshStandardMaterial({ color: 0x8f1410, metalness: 0.5, roughness: 0.35 });
  const steel = new T.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.75, roughness: 0.3 });
  const dark = new T.MeshStandardMaterial({ color: 0x24272b, metalness: 0.4, roughness: 0.5 });
  const ext = { depth: 0.55, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 40 };

  // Lettre D
  const D = new T.Shape(); D.moveTo(0, 0); D.lineTo(0.7, 0); D.absarc(0.7, 1, 1, -Math.PI / 2, Math.PI / 2, false); D.lineTo(0, 2); D.lineTo(0, 0);
  const hole = new T.Path(); hole.moveTo(0.42, 0.42); hole.lineTo(0.42, 1.58); hole.lineTo(0.7, 1.58); hole.absarc(0.7, 1, 0.58, Math.PI / 2, -Math.PI / 2, true); hole.lineTo(0.42, 0.42);
  D.holes.push(hole);
  // Lettre L
  const L = new T.Shape(); L.moveTo(2.0, 0); L.lineTo(3.45, 0); L.lineTo(3.45, 0.44); L.lineTo(2.44, 0.44); L.lineTo(2.44, 2); L.lineTo(2.0, 2); L.lineTo(2.0, 0);
  const letters = new T.Group();
  [D, L].forEach(s => { const g = new T.ExtrudeGeometry(s, ext); letters.add(new T.Mesh(g, [red, edge])); });
  letters.children.forEach(m => m.geometry.translate(-1.72, -1, -0.27));

  // Couronne dentée
  const gearShape = (r1, r2, n, rh) => {
    const s = new T.Shape();
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, st = Math.PI * 2 / n;
      const pts = [[r1, a], [r2, a + st * .18], [r2, a + st * .5], [r1, a + st * .68]];
      pts.forEach(([r, t], j) => (i === 0 && j === 0 ? s.moveTo : s.lineTo).call(s, Math.cos(t) * r, Math.sin(t) * r));
    }
    const hh = new T.Path(); hh.absarc(0, 0, rh, 0, Math.PI * 2, true); s.holes.push(hh); return s;
  };
  const gear = new T.Mesh(new T.ExtrudeGeometry(gearShape(2.55, 2.85, 24, 2.25), { depth: 0.3, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2 }), steel);
  gear.geometry.translate(0, 0, -0.15); gear.position.z = -0.9;
  const gear2 = new T.Mesh(new T.ExtrudeGeometry(gearShape(0.62, 0.8, 10, 0.25), { depth: 0.25, bevelEnabled: false }), dark);
  gear2.position.set(2.55, -2.2, -0.6);

  // Plaque OUTILLAGE (texture canvas)
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160;
  const cx = cv.getContext('2d'); cx.fillStyle = '#17191c'; cx.fillRect(0, 0, 1024, 160);
  cx.fillStyle = '#f3f1ed'; cx.font = '800 104px Archivo, "Arial Black", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (cx.letterSpacing !== undefined) cx.letterSpacing = '18px';
  cx.fillText('OUTILLAGE', 520, 86);
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const plate = new T.Mesh(new T.BoxGeometry(4.6, 0.72, 0.16), [dark, dark, dark, dark, new T.MeshStandardMaterial({ map: tex, roughness: .6 }), dark]);
  plate.position.set(0, -1.75, 0.35);

  const logo = new T.Group(); logo.add(gear, gear2, letters, plate); scene.add(logo);
  if (opt.y) logo.position.y = opt.y;
  if (opt.mini) { plate.visible = false; gear2.visible = false; }

  // Étincelles
  const N = 160, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { vel.push(null); }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const sparks = new T.Points(pg, new T.PointsMaterial({ color: 0xffb36b, size: 0.05, transparent: true, opacity: .9 }));
  scene.add(sparks);
  const spawn = i => { const a = Math.random() * Math.PI * 2; vel[i] = [Math.cos(a) * .05, Math.random() * .06 + .01, Math.sin(a) * .02, 60 + Math.random() * 60];
    pos[i * 3] = Math.cos(a) * 2.85; pos[i * 3 + 1] = Math.sin(a) * 2.85; pos[i * 3 + 2] = -0.8; };
  for (let i = 0; i < N; i++) { spawn(i); vel[i][3] = Math.random() * 100; }

  let mx = 0, my = 0, t0 = performance.now(), run = true, intro = opt.intro !== false;
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  host.addEventListener('pointerleave', () => { mx = my = 0; });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const frame = (now) => {
    const t = (now - t0) / 1000;
    const k = intro ? Math.min(1, t / 2.2) : 1, e = 1 - Math.pow(1 - k, 3);
    letters.position.z = (1 - e) * 6; letters.rotation.y = (1 - e) * -2.4 + Math.sin(t * .7) * .22 * (reduce ? 0 : 1) + mx * .6;
    letters.rotation.x = my * .4 + Math.sin(t * .5) * .05;
    plate.position.y = -1.75 - (1 - e) * 3; plate.rotation.y = letters.rotation.y * .5;
    gear.rotation.z = -t * .35 * (reduce ? .2 : 1); gear.scale.setScalar(.6 + .4 * e);
    gear2.rotation.z = t * .35 * 24 / 10 * (reduce ? .2 : 1);
    logo.rotation.y = mx * .25; logo.rotation.x = my * .15;
    for (let i = 0; i < N; i++) { const v = vel[i]; v[3]--; if (v[3] < 0) spawn(i);
      pos[i * 3] += v[0]; pos[i * 3 + 1] += v[1]; v[1] -= .002; pos[i * 3 + 2] += v[2]; }
    pg.attributes.position.needsUpdate = true; sparks.visible = !reduce && !opt.mini;
    renderer.render(scene, cam);
  };
  let seen = true; const io = new IntersectionObserver(es => { seen = es[0].isIntersecting; }); io.observe(host);
  const loop = now => { if (run && seen && host.offsetParent !== null) frame(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }); ro.observe(host);
  return { pause() { run = false; }, play() { run = true; }, replay() { t0 = performance.now(); intro = true; } };
};
