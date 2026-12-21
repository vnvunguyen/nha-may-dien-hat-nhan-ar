/* Dựng 6 mô hình 3D bằng hình khối cơ bản. Mỗi bộ phận là một P: {id, obj, home, ex, mats, full/cut...} */
(function () {
  const T = THREE, PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), tmpC = new T.Color();
  const C = { hot: 0xe2452f, cold: 0x3a7bd5, steam: 0xf0a92a, feed: 0x149aa3, warm: 0xa3cf3a, cool: 0x2b9a57, elec: 0xffd23f, conc: 0xcdc9be, concCut: 0xa8a294, steel: 0xa9b6bc, steelCut: 0xd98a5b, dark: 0x4a585e, fuel: 0xd9a531, rod: 0x2f3b46, copper: 0xc4703a };

  // ---------- Hình học ----------
  // list: [geo, [x,y,z], [rx,ry,rz], màu]; gộp thành một BufferGeometry (giữ màu đỉnh có sẵn)
  function merge(list) {
    const P = [], N = [], K = [], I = []; let off = 0, tint = false; const m = new T.Matrix4(), c = new T.Color();
    for (let [g, p = [0, 0, 0], r = [0, 0, 0], col] of list) {
      m.compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(1, 1, 1)); g = g.clone().applyMatrix4(m);
      const a = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, ix = g.index;
      for (let i = 0; i < a.array.length; i++) { P.push(a.array[i]); N.push(n.array[i]); }
      if (k || col !== undefined) tint = true; c.set(col === undefined ? 0xffffff : col);
      for (let i = 0; i < a.count; i++) k ? K.push(k.getX(i), k.getY(i), k.getZ(i)) : K.push(c.r, c.g, c.b);
      if (ix) for (const i of ix.array) I.push(i + off); else for (let i = 0; i < a.count; i++) I.push(i + off); off += a.count;
    }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (tint) o.setAttribute('color', new T.Float32BufferAttribute(K, 3)); o.setIndex(I); return o;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, h, n = 24) => new T.CylinderGeometry(r, r, h, n), ball = (r, n = 20) => new T.SphereGeometry(r, n, Math.round(n * .7));
  const wall = (a, b, c, d, e, f) => [box(a, b, c), [d, e, f]];
  const tube = (c, r, n = 48, k = 10) => new T.TubeGeometry(c, n, r, k);
  const aim = (g, d) => g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  function bar(a, b, r, n = 6) { a = V(...a); b = V(...b); const d = b.clone().sub(a), g = aim(cyl(r, d.length(), n), d), m = a.add(b).multiplyScalar(.5); return g.translate(m.x, m.y, m.z); }
  const arc = (r, y, h, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.max(0, r * Math.cos(a)), y + h * Math.sin(a)]; });
  // Biên dạng kín [bán kính, cao], ngược chiều kim đồng hồ. Tách mặt tại góc gãy để bóng đổ đúng.
  function lathe(pr, seg, start = 0, len = 2 * PI) {
    const p = pr.filter((q, i) => { const o = pr[(i + pr.length - 1) % pr.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-5; }), n = p.length;
    const dir = i => { const a = p[i % n], b = p[(i + 1) % n]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, bend = i => { const d = Math.abs(dir(i) - dir((i + n - 1) % n)) % (2 * PI); return Math.min(d, 2 * PI - d) > .5; };
    let s = 0; while (s < n && !bend(s)) s++; const out = []; let run = [p[s % n]];
    for (let k = 1; k <= n; k++) { const i = (s + k) % n; run.push(p[i]); if (bend(i) || k === n) { if (run.some(q => q[0] > 1e-4)) out.push([new T.LatheGeometry(run.map(q => new T.Vector2(...q)), seg, start, len)]); run = [p[i]]; } }
    return merge(out);
  }
  const faces = (pr, angles) => { const g = new T.ShapeGeometry(new T.Shape(pr.map(q => new T.Vector2(...q)))); return merge(angles.map(a => [g, [0, 0, 0], [0, a - PI / 2, 0]])); };
  const tank = (r, w, yb, yt, hb, ht) => [...arc(r, yb, hb, -PI / 2, 0), ...arc(r, yt, ht, 0, PI / 2), ...arc(r - w, yt, ht - w, PI / 2, 0), ...arc(r - w, yb, hb - w, 0, -PI / 2)];
  const drum = (r, w, a, b, hole) => [[hole, a], [r, a], [r, b], [hole, b], [hole, b - w], [r - w, b - w], [r - w, a + w], [hole, a + w]];
  const nozzle = (r, a, b) => lathe([[r - .05, a], [r, a], [r, b], [r + .05, b], [r + .05, b + .1], [r - .05, b + .1]], 28);
  // Đường kín hoặc hở qua các điểm; sub(i, j) là đoạn giữa hai điểm, trùng khít với đường gốc
  function route(pts, closed = true) {
    const c = new T.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), n = closed ? pts.length : pts.length - 1;
    c.sub = (i, j) => { const s = new T.Curve(); s.getPoint = (t, o) => c.getPoint((i + (j - i) * t) / n, o); return s; }; c.segs = n; return c;
  }

  // ---------- Khung chung ----------
  function Model() {
    const M = { root: new T.Group(), parts: [], flows: [], extra: new T.Group(), glow: [], spins: [], rods: null, update: null }; M.root.add(M.extra);
    M.part = (id, ex = [0, 0, 0], o = {}) => {
      const P = Object.assign({ id, obj: new T.Group(), home: V(0, 0, 0), ex: V(...ex), mats: [], full: [], cut: [], smats: [] }, o); if (o.at) P.home = V(...o.at); P.obj.position.copy(P.home); M.root.add(P.obj); M.parts.push(P);
      P.mat = (color, k = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ color, metalness: .25, roughness: .55 }, k)); if (k.opacity) { m.transparent = true; m.depthWrite = false; } m.userData.base = [m.emissive.clone(), m.emissiveIntensity, m.opacity, m.transparent]; P.mats.push(m); return m; };
      P.add = (g, m, p, r, to = P.obj) => { const s = g.isObject3D ? g : new T.Mesh(g, m); if (p) s.position.set(...p); if (r) s.rotation.set(...r); s.userData.part = P; to.add(s); return s; };
      // Vỏ tròn xoay có hai dạng: kín và cắt một góc phần tư bắt đầu từ góc "open"
      P.shell = (pr, m, mc, { seg = 48, open = 0, p, r } = {}) => {
        const s = open + PI / 2; P.full.push(P.add(lathe(pr, seg), m, p, r)); P.cut.push(P.add(lathe(pr, seg, s, 1.5 * PI), m, p, r), P.add(faces(pr, [s, s + 1.5 * PI]), mc, p, r)); for (const q of [m, mc]) { q.side = T.DoubleSide; if (!P.smats.includes(q)) P.smats.push(q); }
      };
      P.pair = (gf, gc, m) => { P.full.push(P.add(gf, m)); P.cut.push(P.add(gc, m)); if (!P.smats.includes(m)) P.smats.push(m); };
      return P;
    };
    M.spin = P => { const g = new T.Group(); M.spins.push(g); P.obj.add(g); return g; };
    // Hạt chạy trong ống: color(i) trả màu theo chỉ số điểm trên đường
    M.flow = (c, n, r, speed, color, loop) => {
      const K = 300, pos = [], idx = []; for (let k = 0; k <= K; k++) { const t = c.getUtoTmapping(k / K); pos.push(c.getPoint(t)); idx.push(t * c.segs); }
      const im = new T.InstancedMesh(ball(r, 10), new T.MeshStandardMaterial({ roughness: .4 }), n); im.frustumCulled = false; im.userData.noPick = true; const cs = idx.map(i => new T.Color(color(i)));
      for (let i = 0; i < n; i++) im.setColorAt(i, cs[0]); M.root.add(im); M.flows.push({ im, n, pos, cs, K, speed: speed / c.getLength(), u: 0, loop });
    };
    M.done = () => {
      M.root.updateMatrixWorld(true);
      for (const P of M.parts) { P.box = P.box || new T.Box3().setFromObject(P.obj, false); P.anchor = P.anchor ? V(...P.anchor) : P.box.getCenter(V()); }
      return M;
    };
    return M;
  }
  function inst(geo, mat, list) { const im = new T.InstancedMesh(geo, mat, list.length), m = new T.Matrix4(); list.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(...p))); return im; }
  const cells = (step, R) => { const o = [], n = Math.ceil(R / step); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * step <= R) o.push([i * step, j * step, i, j]); return o; };
  // Rôto trục x: các tầng [x, bán kính trong, bán kính ngoài]
  function blades(st, n, w) { const L = []; for (const [x, a, b] of st) { L.push([cyl(a, w * 1.3, 28), [x, 0, 0], [0, 0, PI / 2]]); for (let i = 0; i < n; i++) { const h = b - a, g = box(w * .3, h, w).applyMatrix4(new T.Matrix4().makeRotationY(.75)); g.translate(0, a + h / 2, 0); L.push([g, [x, 0, 0], [i / n * 2 * PI, 0, 0]]); } } return merge(L); }
  const LIE = [0, 0, -PI / 2], TOP = 1.5 * PI;                   // vỏ nằm ngang: trục y của biên dạng thành trục x, cắt phía trên mặt trước
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

  // ---------- 1. Toàn nhà máy ----------
  function plant() {
    const M = Model(); let P, m, mc, s, L; M.base = .18;
    const slab = new T.Mesh(box(17, .16, 7.4), new T.MeshStandardMaterial({ color: 0xb9c8b0, roughness: .95 })); slab.position.set(.6, -.1, .2);
    const pad = new T.Mesh(merge([wall(5, .05, 5, -4, 0, 0), wall(5.2, .05, 3.2, 1.35, 0, 0), wall(1.8, .05, 1.7, -6.6, 0, 2.6), wall(1.5, .05, 1.2, 3.5, 0, 2.6)]), new T.MeshStandardMaterial({ color: 0xaab2b3, roughness: .9 }));
    const deck = new T.Mesh(merge([wall(4.5, .08, .16, 1.3, 1.12, .62), wall(4.5, .08, .16, 1.3, 1.12, -.62), ...[-.85, .4, 2.15, 3.45].flatMap(x => [wall(.1, 1.1, .1, x, .56, .62), wall(.1, 1.1, .1, x, .56, -.62), wall(.12, .08, 1.3, x, 1.12, 0)])]), new T.MeshStandardMaterial({ color: 0x8d989b, roughness: .8 }));
    for (const q of [slab, pad, deck]) { q.userData.noPick = true; M.extra.add(q); }

    P = M.part('containment', [0, 4.6, 0], { at: [-4, 0, 0], anchor: [-4.6, 4.5, -.8], only: true });
    P.shell([[2.1, 0], ...arc(2.1, 3.1, 1.6, 0, PI / 2, 20), ...arc(1.95, 3.1, 1.45, PI / 2, 0, 20), [1.95, 0]], P.mat(C.conc, { roughness: .9, metalness: 0 }), P.mat(C.concCut, { roughness: 1, metalness: 0 }), { seg: 72 });

    P = M.part('vessel', [-1.3, 0, 1.2], { at: [-4.7, 0, .1], anchor: [-4.95, .75, .4] }); P.shell(tank(.46, .07, .75, 1.85, .4, .4), P.mat(C.steel, { metalness: .5 }), P.mat(C.steelCut), { seg: 40 });
    P.add(merge([[new T.TorusGeometry(.48, .045, 8, 40, 1.5 * PI), [0, 1.78, 0], [PI / 2, 0, PI / 2]]]), P.mat(C.dark));
    P = M.part('fuel', [-1.3, 0, 2.6], { at: [-4.7, 0, .1], anchor: [-4.62, 1, .35] }); m = P.mat(C.fuel, { emissive: 0xff5a14, emissiveIntensity: .1 }); M.glow.push(m); P.add(merge(cells(.112, .35).map(([x, z]) => [box(.09, .66, .09), [x, 1.05, z]])), m);
    P = M.part('rods', [-1.3, 1.6, 2.6], { at: [-4.7, 0, .1], anchor: [-4.7, 2.6, .1] }); const rg = new T.Group(); P.obj.add(rg); L = cells(.224, .3);
    P.add(merge(L.flatMap(([x, z]) => [[cyl(.018, .68, 8), [x + .056, 1.72, z + .056]], [cyl(.01, .9, 6), [x + .056, 2.45, z + .056]]])), P.mat(C.rod, { metalness: .5 }), null, null, rg); P.add(merge(L.map(([x, z]) => [cyl(.032, .5, 10), [x + .056, 2.5, z + .056]])), P.mat(0x6d7f88, { metalness: .5 })); M.rods = { g: rg, travel: .62 };

    P = M.part('pressurizer', [-.4, .6, -1.6], { at: [-3.75, 0, -1.1] }); P.shell(tank(.22, .04, 1.9, 2.75, .2, .2), P.mat(0xb7a5c9), P.mat(C.steelCut), { seg: 28 }); P.add(tube(route([[0, 1.72, 0], [.02, 1.55, .3], [.1, 1.5, .87]], false), .035, 20, 8), P.mat(C.hot)); P.add(cyl(.175, .42, 24), P.mat(0x5fa8e6, { opacity: .6 }), [0, 2.05, 0]);
    P = M.part('sg', [1.1, 0, -1.6], { at: [-3, 0, -.5], anchor: [-2.9, 2.7, -.3] }); P.shell([...arc(.31, 1.05, .28, -PI / 2, 0), [.31, 2.1], [.43, 2.35], ...arc(.43, 2.85, .3, 0, PI / 2), ...arc(.38, 2.85, .25, PI / 2, 0), [.38, 2.37], [.26, 2.12], ...arc(.26, 1.05, .23, 0, -PI / 2)], P.mat(0x8fb3ad, { metalness: .4 }), P.mat(C.steelCut), { seg: 40 });
    L = []; for (let z = -.16; z <= .17; z += .08) for (const a of [.05, .11, .17]) if (Math.hypot(a, z) < .24) L.push([tube(route([[-a, 1.05, z], [-a, 1.5, z], [-a, 1.95, z], [0, 1.95 + a, z], [a, 1.95, z], [a, 1.5, z], [a, 1.05, z]], false), .014, 28, 5)]); P.add(merge(L), P.mat(C.copper, { metalness: .5 })); P.add(cyl(.26, .05, 28), P.mat(C.dark), [0, 1.04, 0]);
    P = M.part('rcp', [.5, 0, 1.9], { at: [-3.3, 0, .7] }); P.add(merge([[ball(.2), [0, .6, 0]], [cyl(.09, .25, 16), [0, .85, 0]], [cyl(.16, .5, 20), [0, 1.2, 0]], [cyl(.18, .04, 20), [0, .97, 0]], [cyl(.1, .06, 16), [0, 1.48, 0]], ...[0, 1, 2].map(i => [cyl(.02, .5, 6), [.17 * Math.cos(i * 2.1), .25, .17 * Math.sin(i * 2.1)]])]), P.mat(0x3f7f8a, { metalness: .4 }));
    P = M.part('eccs', [-1.5, .4, -1.2], { at: [-5.15, 0, -.95] }); P.add(merge([[lathe(tank(.26, .03, 1.15, 1.75, .2, .2), 28)], ...[0, 1, 2].map(i => [cyl(.02, 1.1, 6), [.2 * Math.cos(i * 2.1), .55, .2 * Math.sin(i * 2.1)]])]), P.mat(0xd8dde0, { metalness: .3 })); P.add(tube(route([[.05, .95, .05], [.15, .85, .3], [.3, 1.35, .6], [.36, 1.45, .75]], false), .028, 24, 8), P.mat(0x6b8fd6));

    // Vòng sơ cấp
    const A = route([[-4.7, .72, .1], [-4.7, 1.1, .1], [-4.62, 1.5, .07], [-4.24, 1.55, -.05], [-3.7, 1.5, -.2], [-3.32, .85, -.42], [-3.1, .82, -.55], [-3.1, 1.7, -.55], [-3, 2.05, -.5], [-2.9, 1.7, -.45], [-2.9, .82, -.4], [-2.92, .5, -.05], [-3.3, .6, .7], [-3.85, 1.15, .62], [-4.32, 1.42, .34], [-4.4, 1.15, .3], [-4.5, .6, .22]]);
    P = M.part('primary', [0, 0, 0], { anchor: [-3.6, 1.45, -.24] }); P.add(tube(A.sub(3, 6), .085), P.mat(C.hot, { opacity: .5 })); P.add(merge([[tube(A.sub(10, 12), .085)], [tube(A.sub(12, 14), .085)]]), P.mat(C.cold, { opacity: .5 }));
    M.flow(A, 64, .042, 1.1, i => i > 1.2 && i < 8 ? C.hot : C.cold, 'primary');
    // Vòng thứ cấp
    const B = route([[-2.76, 1.25, -.42], [-2.78, 1.9, -.4], [-3, 2.8, -.5], [-3, 3.25, -.5], [-2.3, 3.3, -.5], [-1.4, 2.5, -.3], [-.75, 2.35, -.1], [-.35, 1.95, 0], [.2, 1.72, .12], [1.2, 1.72, .2], [1.2, .9, .15], [1.2, .28, .1], [.5, .2, .5], [-.3, .3, .85], [-1.3, .5, .7], [-1.95, 1.2, 0], [-2.35, 1.72, -.4], [-2.68, 1.72, -.5]]);
    P = M.part('steam', [0, 1.2, 0], { anchor: [-1.9, 3.02, -.4] }); P.add(tube(B.sub(3, 7), .075, 70), P.mat(C.steam, { opacity: .5 })); P.add(merge([[tube(B.sub(11, 13), .06)], [tube(B.sub(13, 17), .06, 60)]]), P.mat(C.feed, { opacity: .5 }));
    M.flow(B, 96, .036, 1.3, i => i > .8 && i < 10.4 ? C.steam : C.feed, 'secondary');
    // Vòng làm mát
    const K = route([[1.85, .45, .25], [.75, .5, .25], [.62, .65, 0], [.75, .8, -.25], [1.85, .8, -.25], [2.9, .5, -.8], [4.4, .3, -1], [5.6, .35, -.9], [6.6, .6, -.7], [6.7, 1.2, -.6], [7, .85, -.25], [6.4, .28, .1], [5.2, .24, .5], [4.4, .3, .6], [3, .32, .6]]);
    P = M.part('cooling', [0, 0, 0], { anchor: [4.4, .35, -1] }); P.add(tube(K.sub(4, 9), .1, 70), P.mat(C.warm, { opacity: .5 })); P.add(merge([[tube(K.sub(11, 13), .1)], [tube(K.sub(13, 15), .1)]]), P.mat(C.cool, { opacity: .5 }));
    M.flow(K, 80, .05, 1.2, i => i > 2 && i < 10.2 ? C.warm : C.cool, 'cooling');

    P = M.part('hall', [0, 3.6, -1.2], { only: true, anchor: [.2, 2.4, -1.35] });
    { const back = wall(5, 2.7, .07, 1.35, 1.35, -1.4), ribs = [-.4, .6, 1.6, 2.6, 3.5].map(x => wall(.08, 2.7, .06, x, 1.35, -1.34)); P.pair(merge([back, wall(.07, 2.7, 2.8, -1.12, 1.35, 0), wall(.07, 2.7, 2.8, 3.82, 1.35, 0), wall(5, 2.7, .07, 1.35, 1.35, 1.4), wall(5.15, .1, 3, 1.35, 2.75, 0), ...ribs]), merge([back, wall(.07, 2.7, 1.2, -1.12, 1.35, -.8), ...ribs]), P.mat(0xbfd0d6, { roughness: .8, metalness: .1 })); }

    P = M.part('turbine', [-.4, 1.6, 1.2], { at: [0, 1.7, 0], anchor: [1.2, 1.8, .45] }); m = P.mat(0x4f8fa3, { metalness: .45 }); mc = P.mat(C.steelCut); P.shell(drum(.36, .04, -.6, .25, .08), m, mc, { r: LIE, open: TOP, seg: 40 }); P.shell([[.08, .5], [.42, .5], [.6, .85], [.6, 1.55], [.42, 1.9], [.08, 1.9], [.08, 1.86], [.4, 1.86], [.56, 1.53], [.56, .87], [.4, .54], [.08, .54]], m, mc, { r: LIE, open: TOP, seg: 40 });
    s = M.spin(P); m = P.mat(0xc9d3d6, { metalness: .7, roughness: .35 }); P.add(blades([[-.45, .13, .22], [-.32, .13, .25], [-.18, .13, .28], [-.04, .13, .31], [.11, .13, .32], [.72, .15, .42], [.88, .15, .48], [1.04, .15, .44], [1.36, .15, .44], [1.52, .15, .48], [1.68, .15, .42]], 22, .07), m, null, null, s); P.add(cyl(.07, 2.95, 16), m, [.85, 0, 0], [0, 0, PI / 2], s);
    P = M.part('generator', [1.1, 1.6, 1.2], { at: [2.9, 1.7, 0] }); P.shell(drum(.42, .13, -.52, .52, .09), P.mat(0xd0763c, { metalness: .35 }), P.mat(0x8f9ca2), { r: LIE, open: TOP, seg: 40 });
    s = M.spin(P); P.add(merge([[cyl(.22, .72, 20), [0, 0, 0], [0, 0, PI / 2], 0x5b6b73], [box(.74, .08, .14), [0, .2, 0], undefined, 0xc83a32], [box(.74, .08, .14), [0, -.2, 0], undefined, 0x2f62c4], [cyl(.07, 1.35, 14), [0, 0, 0], [0, 0, PI / 2], 0xc9d3d6]]), P.mat(0xffffff, { vertexColors: true, metalness: .4 }), null, null, s);
    P = M.part('condenser', [.2, 0, 2.6], { at: [1.2, 0, 0], anchor: [1.2, .75, .5] });
    { const base = [wall(1.4, .05, 1.1, 0, .13, 0), wall(1.4, .95, .04, 0, .6, -.53), wall(.04, .95, 1.1, -.68, .6, 0), wall(.04, .95, 1.1, .68, .6, 0)]; P.pair(merge([...base, wall(1.4, .95, .04, 0, .6, .53)]), merge([...base, wall(1.4, .28, .04, 0, .27, .53)]), P.mat(0x7394a0, { metalness: .3 })); }
    L = []; for (let y = .42; y < .9; y += .09) for (let z = -.42; z < .45; z += .105) L.push([cyl(.022, 1.34, 6), [0, y, z], [0, 0, PI / 2]]); P.add(merge(L), P.mat(C.cool, { metalness: .4 })); P.add(box(1.32, .1, 1.02), P.mat(C.feed, { opacity: .6 }), [0, .22, 0]);
    const pump = (id, at, ex, c) => { P = M.part(id, ex, { at }); P.add(merge([[cyl(.15, .14, 20), [0, 0, 0], [PI / 2, 0, 0]], [cyl(.1, .34, 16), [0, 0, .24], [PI / 2, 0, 0]], [box(.3, .1, .6), [0, -.2, .12]]]), P.mat(c, { metalness: .4 })); };
    pump('feedpump', [-.3, .3, .85], [-.6, 0, 2.2], 0x187a80); pump('cwpump', [4.4, .3, .6], [0, 0, 2], 0x24734a);

    P = M.part('tower', [.6, 0, -.6], { at: [6.7, 0, -.7], anchor: [6.1, 3.2, -.2] }); m = P.mat(0xd9d6cc, { roughness: .95, metalness: 0 });
    { const f = y => 1.05 * Math.sqrt(1 + ((y - 3.5) / 2.1) ** 2), Y = Array.from({ length: 25 }, (_, i) => .45 + i / 24 * 4.05); P.shell([...Y.map(y => [f(y), y]), ...[...Y].reverse().map(y => [f(y) - .07, y])], m, P.mat(C.concCut, { roughness: 1, metalness: 0 }), { seg: 64 }); }
    L = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, b = a + PI / 24, q = (r, t, y) => [r * Math.cos(t), y, r * Math.sin(t)]; L.push([bar(q(1.95, a, .02), q(1.82, b, .47), .025)], [bar(q(1.95, a + PI / 12, .02), q(1.82, b, .47), .025)]); }
    m = P.mat(0xd9d6cc, { roughness: .95, metalness: 0 }); L.push([lathe([[1.98, 0], [2.05, 0], [2.05, .2], [1.98, .2]], 56)]); P.add(merge(L), m); P.add(cyl(1.98, .04, 48), P.mat(0x55b48a, { roughness: .15 }), [0, .13, 0]); P.add(cyl(1.5, .16, 40), P.mat(0x6f8b86, { roughness: 1 }), [0, .85, 0]); P.add(merge([0, 1, 2, 3].map(i => [cyl(.025, 2.6, 8), [0, 1.2, 0], [PI / 2, 0, i * PI / 4]])), P.mat(C.warm));
    M.puffs = []; for (let i = 0; i < 16; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 })); q.userData.noPick = true; q.userData.f = i / 16; P.obj.add(q); M.puffs.push(q); }
    P.box = new T.Box3(V(4.6, 0, -2.8), V(8.8, 5.1, 1.4));

    P = M.part('transformer', [.6, .5, 1], { at: [3.5, 0, 2.6], anchor: [3.5, .4, 2.95] }); P.add(merge([wall(.8, .6, .5, 0, .36, 0), ...[-3, -2, -1, 0, 1, 2, 3].flatMap(i => [wall(.03, .5, .12, i * .11, .36, .31), wall(.03, .5, .12, i * .11, .36, -.31)]), [cyl(.09, .5, 16), [.1, .8, -.15], [0, 0, PI / 2]]]), P.mat(0x6f8a78, { metalness: .3 })); P.add(merge([-.25, 0, .25].flatMap(x => [[cyl(.03, .4, 10), [x, .85, .1]], ...[0, 1, 2, 3].map(k => [cyl(.055, .025, 12), [x, .74 + k * .08, .1]])])), P.mat(0x8a4b35));
    P.add(tube(route([[-.6, 1.3, -2.3], [-.6, .9, -1.9], [-.45, .75, -1.2], [-.3, .85, -.4], [-.15, .7, -.2]], false), .04, 30, 8), P.mat(C.dark));
    P = M.part('grid', [1, .6, .8], { anchor: [5.6, 1.95, 3.3] }); L = [];
    for (const x of [5.6, 8.3]) {
      const y = 2.9, w = .3, h = [0, .75, 1.4, 1.95, 2.4, 2.75], r = t => w - (w - .05) * t / 2.75;
      for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.push([bar([x + i * w, 0, y + j * w], [x + i * .05, 2.75, y + j * .05], .018)]);
      for (let k = 0; k < 5; k++) { const a = r(h[k]), b = r(h[k + 1]); for (const e of [1, -1]) L.push([bar([x - a, h[k], y + e * a], [x + b, h[k + 1], y + e * b], .01)], [bar([x + e * a, h[k], y - a], [x + e * b, h[k + 1], y + b], .01)]); }
      for (const [q, l] of [[1.95, .6], [2.4, .45]]) L.push([bar([x, q, y - l], [x, q, y + l], .022)]);
    }
    P.add(merge(L), P.mat(0x7b8a90, { metalness: .5 })); P.add(merge([[-.25, 1.87, -.6], [0, 1.87, .6], [.25, 2.32, -.45]].map(([x, h, z]) => [tube(route([[3.5 + x, 1.06, 2.7], [4.6, 1.2 + (h - 1.06) * .4, 2.8 + z * .5], [5.6, h, 2.9 + z], [6.95, h - .22, 2.9 + z], [8.3, h, 2.9 + z]], false), .012, 50, 5)])), P.mat(0x39464b));
    M.flow(route([[2.9, 1.3, .3], [2.9, .9, .7], [3.05, .75, 1.4], [3.2, .85, 2.2], [3.5, 1.06, 2.7], [4.6, 1.52, 3.1], [5.6, 1.87, 3.5], [6.95, 1.65, 3.5], [8.3, 1.87, 3.5]], false), 26, .045, 2.4, () => C.elec, 'grid');

    P = M.part('pool', [-.8, 0, 1.2], { at: [-6.6, 0, 2.6] }); P.add(merge([wall(1.4, .62, .1, 0, .31, -.6), wall(1.4, .62, .1, 0, .31, .6), wall(.1, .62, 1.3, -.65, .31, 0), wall(.1, .62, 1.3, .65, .31, 0), wall(1.4, .06, 1.3, 0, .03, 0)]), P.mat(0xcfd6d3, { roughness: .9 }));
    { const a = wall(1.5, .8, .05, 0, 1, -.65), b = wall(.05, .8, 1.3, -.72, 1, 0); P.pair(merge([a, b, wall(1.5, .8, .05, 0, 1, .65), wall(.05, .8, 1.3, .72, 1, 0), wall(1.6, .06, 1.45, 0, 1.42, 0)]), merge([a, b]), P.mat(0xbfd0d6)); }
    P.add(merge(cells(.17, .55).filter(c => Math.abs(c[2]) < 4 && Math.abs(c[3]) < 4).map(([x, z]) => [box(.11, .3, .11), [x, .2, z]])), P.mat(0x7d6a3a)); P.add(box(1.2, .46, 1.1), P.mat(0x2f8fe0, { opacity: .55, emissive: 0x1f7fff, emissiveIntensity: .45 }), [0, .32, 0]);
    return M.done();
  }

  // ---------- 2. Lò phản ứng ----------
  function reactor() {
    const M = Model(); let P, m; const out = V(1, 0, -.35).normalize(), inn = V(-1, 0, .35).normalize(), fa = cells(.168, .72), rc = fa.filter(c => c[2] % 2 === 0 && c[3] % 2 === 0);
    P = M.part('vessel', [0, 0, 0], { only: true, anchor: [-.86, 1.6, .7] }); P.shell([...arc(1.12, 1, 1, -PI / 2, 0, 18), [1.12, 3.15], [1.2, 3.3], [1.2, 4.1], [1.34, 4.1], [1.34, 4.35], [.98, 4.35], ...arc(.98, 1, .86, 0, -PI / 2, 18)], P.mat(C.steel, { metalness: .5 }), P.mat(C.steelCut), { seg: 72 });
    P = M.part('head', [0, 3.4, 0], { only: true, anchor: [-.7, 5.05, .5] }); P.shell([[.98, 4.37], [1.34, 4.37], [1.34, 4.6], ...arc(1.12, 4.6, .9, 0, PI / 2, 18), ...arc(.98, 4.6, .76, PI / 2, 0, 18)], P.mat(C.steel, { metalness: .5 }), P.mat(C.steelCut), { seg: 72 });
    { const b = i => { const a = (i + .5) / 32 * 2 * PI; return [cyl(.03, .62, 8), [1.24 * Math.sin(a), 4.4, 1.24 * Math.cos(a)]]; }, all = [...Array(32).keys()]; P.pair(merge(all.map(b)), merge(all.filter(i => i >= 8).map(b)), P.mat(C.dark, { metalness: .6 })); }
    P = M.part('drive', [0, 5.2, 0], { anchor: [0, 6.4, 0] }); P.add(merge(rc.flatMap(([x, z]) => [[cyl(.055, 1.5, 14), [x, 6.15, z]], [cyl(.07, .35, 14), [x, 6.3, z]], [cyl(.035, .9, 10), [x, 5.2, z]]])), P.mat(0x587078, { metalness: .5 }));
    P = M.part('rods', [0, 2.6, 0], { anchor: [.33, 3.9, .33] }); const rg = new T.Group(); P.obj.add(rg); P.add(merge(rc.flatMap(([x, z]) => [...[[0, 0], [.04, .04], [.04, -.04], [-.04, .04], [-.04, -.04]].map(([a, b]) => [cyl(.013, 1.85, 6), [x + a, 4.02, z + b]]), [cyl(.05, .04, 10), [x, 4.95, z]], [cyl(.016, 1.6, 6), [x, 5.75, z]]])), P.mat(C.rod, { metalness: .5 }), null, null, rg); M.rods = { g: rg, travel: 1.75 };
    P = M.part('barrel', [-3.1, 0, 0], { only: true, anchor: [0, 3.6, .82] }); P.shell([[.84, 1], [.84, 4.25], [.92, 4.25], [.92, 4.32], [.79, 4.32], [.79, 1]], P.mat(0x93a8a4, { metalness: .5 }), P.mat(0x5f7d78), { seg: 64 });
    P = M.part('fuel', [3.2, 0, 0], { anchor: [.3, 2.2, .5] }); m = P.mat(C.fuel, { emissive: 0xff5a14, emissiveIntensity: .1 }); M.glow.push(m); P.add(merge(fa.map(([x, z]) => [box(.145, 1.8, .145), [x, 2.15, z]])), m); P.add(merge(fa.flatMap(([x, z]) => [1.23, 1.85, 2.45, 3.06].map(y => [box(.15, .05, .15), [x, y, z]]))), P.mat(0x7c6a3c, { metalness: .4 }));
    P = M.part('plate', [3.2, -.9, 0], { anchor: [.4, 1.1, .6] }); { const s = new T.Shape(); s.absarc(0, 0, .82, 0, 2 * PI); for (const [x, z] of fa) { const h = new T.Path(); h.absarc(x, z, .045, 0, 2 * PI, true); s.holes.push(h); } P.add(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 10 }), P.mat(0x7f929a, { metalness: .5 }), [0, 1.13, 0], [PI / 2, 0, 0]); }
    P = M.part('water', [0, 0, 0], { only: true, wet: true, anchor: [.8, 3.9, -.3] }); m = P.mat(0x3d9be0, { opacity: .2, roughness: .1 }); P.shell([...arc(.96, 1, .84, -PI / 2, 0, 14), [.96, 4.3], [0, 4.3]], m, m, { seg: 40 });
    P = M.part('inlet', [-1.4, 0, .5]); m = P.mat(C.cold); m.side = T.DoubleSide; P.add(aim(nozzle(.24, 1.1, 1.75), inn).translate(0, 3.7, 0), m);
    P = M.part('outlet', [1.4, 0, -.5]); m = P.mat(C.hot); m.side = T.DoubleSide; P.add(aim(nozzle(.24, .85, 1.75), out).translate(0, 3.7, 0), m);
    for (let k = 0; k < 6; k++) {
      const a = [2.2, 3.1, 4.0, 4.9, 5.7, .15][k], s = Math.sin(a), c = Math.cos(a), q = [.0, .2, .4, .55, .3, .45][k], w = (r, y) => [r * s, y, r * c];
      M.flow(route([[inn.x * 1.8, 3.7, inn.z * 1.8], [inn.x * 1.05, 3.7, inn.z * 1.05], w(.9, 3.3), w(.9, 1.2), w(.5, .45), w(q, .9), w(q, 2), w(q, 3.3), w(q * .7, 3.7), [out.x * .8, 3.7, out.z * .8], [out.x * 1.8, 3.7, out.z * 1.8]], false), 26, .035, 1.6, i => i > 6 ? C.hot : C.cold, 'primary');
    }
    return M.done();
  }

  // ---------- 3. Bình sinh hơi ----------
  function sg() {
    const M = Model(); let P, m;
    P = M.part('shell', [0, 0, -3.2], { only: true, anchor: [-1.1, 5.6, .7] }); P.shell([[1.02, 1.22], [1.02, 4.3], [1.4, 4.95], ...arc(1.4, 6.5, .95, 0, 1.35, 14), [.3, 7.5], [.22, 7.5], ...arc(1.31, 6.5, .86, 1.35, 0, 14), [1.31, 4.98], [.93, 4.33], [.93, 1.22]], P.mat(0x8fb3ad, { metalness: .4 }), P.mat(C.steelCut), { seg: 64 });
    P = M.part('tubes', [0, 0, 0], { anchor: [.4, 3.2, .5] });
    { const L = [], h = new T.Color(C.hot), c = new T.Color(C.cold), k = new T.Color();
      for (let z = -.78; z <= .79; z += .13) for (let a = .1; a < .86; a += .125) if (Math.hypot(a, z) < .87) {
        const t = tube(route([[-a, 1.2, z], [-a, 2.4, z], [-a, 3.6, z], [-a * .72, 3.6 + a * .72, z], [0, 3.6 + a, z], [a * .72, 3.6 + a * .72, z], [a, 3.6, z], [a, 2.4, z], [a, 1.2, z]], false), .033, 40, 6), n = t.attributes.position.count, col = [];
        for (let i = 0; i < n; i++) { k.copy(h).lerp(c, Math.floor(i / 7) / 40); col.push(k.r, k.g, k.b); } t.setAttribute('color', new T.Float32BufferAttribute(col, 3)); L.push([t]);
      }
      P.add(merge(L), P.mat(0xffffff, { vertexColors: true, metalness: .4, roughness: .4 })); }
    P = M.part('support', [2.8, 0, 0], { anchor: [.64, 2.77, .65] }); m = P.mat(0x9aa7ad, { metalness: .5, opacity: .55 }); m.side = T.DoubleSide; P.add(merge([2, 2.75, 3.5].map(y => [cyl(.91, .04, 48), [0, y, 0]])), m);
    P = M.part('sheet', [0, -1, 0], { anchor: [.7, 1.1, .7] }); P.add(cyl(1.02, .2, 56), P.mat(C.dark, { metalness: .5 }), [0, 1.11, 0]);
    P = M.part('channel', [0, -2.1, 0], { anchor: [-.5, .35, .56] }); P.shell([...arc(1.02, 1, .95, -PI / 2, 0), ...arc(.92, 1, .85, 0, -PI / 2)], P.mat(C.steel, { metalness: .5 }), P.mat(C.steelCut), { seg: 56 });
    { const s = new T.Shape(Array.from({ length: 29 }, (_, i) => { const t = -PI * i / 28; return new T.Vector2(.92 * Math.cos(t), .85 * Math.sin(t)); })); m = P.mat(0x7f929a); m.side = T.DoubleSide; P.add(new T.ShapeGeometry(s, 24), m, [0, 1, 0], [0, PI / 2, 0]); }
    P = M.part('hot', [-1.2, -2.2, 0], { anchor: [-1.2, .3, .18] }); m = P.mat(C.hot); m.side = T.DoubleSide; P.add(aim(nozzle(.2, .93, 1.55), V(-1, -.55, 0)).translate(0, .9, 0), m);
    P = M.part('cold', [1.2, -2.2, 0]); m = P.mat(C.cold); m.side = T.DoubleSide; P.add(aim(nozzle(.2, .93, 1.55), V(1, -.55, 0)).translate(0, .9, 0), m);
    P = M.part('feed', [2.6, .7, 0], { anchor: [1.05, 5.05, .3] }); P.add(merge([[new T.TorusGeometry(1.12, .06, 10, 56), [0, 5.05, 0], [PI / 2, 0, 0]], [cyl(.12, .85, 20), [1.55, 5.05, 0], [0, 0, PI / 2]], [cyl(.17, .08, 20), [1.98, 5.05, 0], [0, 0, PI / 2]]]), P.mat(C.feed, { metalness: .3 }));
    P = M.part('separator', [0, 1.9, 0], { anchor: [.3, 5.8, .5] }); m = P.mat(0xc9b26a, { metalness: .5 }); m.side = T.DoubleSide; P.add(merge([[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [.72 * Math.cos(i * PI / 3), .72 * Math.sin(i * PI / 3)])].flatMap(([x, z]) => [[lathe([[.24, 5.35], [.27, 5.35], [.27, 6.1], [.24, 6.1]], 24), [x, 0, z]], ...[0, 1, 2, 3].map(i => [box(.48, .1, .015), [x, 5.75, z], [.7, i * PI / 4, 0]])])), m); P.add(cyl(1.2, .05, 48), P.mat(0x8c9a9f, { opacity: .5 }), [0, 5.32, 0]); P.add(merge([-3, -2, -1, 0, 1, 2, 3].map(i => wall(.05, .25, 1.4 - Math.abs(i) * .12, i * .2, 6.55, 0))), m);
    P = M.part('steam', [0, 3, 0]); m = P.mat(C.steam); m.side = T.DoubleSide; P.add(lathe([[.23, 7.4], [.3, 7.4], [.3, 8.2], [.38, 8.2], [.38, 8.3], [.23, 8.3]], 32), m);
    for (const [a, z] of [[.6, .39], [.35, .65], [.225, -.26], [.725, 0]]) M.flow(route([[-1.4, .15, 0], [-.8, .6, z * .4], [-a, 1.15, z], [-a, 2.4, z], [-a, 3.6, z], [-a * .72, 3.6 + a * .72, z], [0, 3.6 + a, z], [a * .72, 3.6 + a * .72, z], [a, 3.6, z], [a, 2.4, z], [a, 1.15, z], [.8, .6, z * .4], [1.4, .15, 0]], false), 34, .05, 1.5, i => i < 6 ? C.hot : C.cold, 'primary');
    for (const t of [.5, 1.3, 2.4, 3.6, 5]) { const c = Math.cos(t), s = Math.sin(t); M.flow(route([[2, 5.05, 0], [1.2 * Math.cos(t * .3), 5.05, 1.2 * Math.sin(t * .3)], [1.15 * c, 4.8, 1.15 * s], [.9 * c, 3.9, .9 * s], [.9 * c, 1.5, .9 * s], [.5 * c, 1.45, .5 * s], [.45 * c, 3, .45 * s], [.5 * c, 4.7, .5 * s], [.72 * c, 5.8, .72 * s], [.4 * c, 6.8, .4 * s], [0, 7.4, 0], [0, 8.4, 0]], false), 30, .045, 1.5, i => i < 6.3 ? C.feed : C.steam, 'secondary'); }
    return M.done();
  }

  // ---------- 4. Tua bin, máy phát ----------
  function turbine() {
    const M = Model(), at = [0, 2.6, 0], R90 = [0, 0, PI / 2]; let P, m;
    P = M.part('hpcase', [-1.2, 2.2, 0], { at, only: true, anchor: [-3.9, 3.1, -.4] }); P.shell(drum(.78, .1, -4.2, -2.6, .17), P.mat(0x4f8fa3, { metalness: .45 }), P.mat(C.steelCut), { r: LIE, open: TOP, seg: 56 });
    P = M.part('hp', [-1.2, 0, 0], { at, anchor: [-3.4, 3, .35] }); P.add(blades([[-3.95, .25, .42], [-3.75, .25, .46], [-3.55, .25, .5], [-3.35, .25, .54], [-3.15, .25, .58], [-2.95, .25, .62], [-2.78, .25, .64]], 32, .11), P.mat(0xd6c08a, { metalness: .7, roughness: .35 }), null, null, M.spin(P));
    P = M.part('lpcase', [0, 3.4, 0], { at, only: true, anchor: [-1.2, 3.8, -.6] }); P.shell([[.17, -2.2], [1.1, -2.2], [1.55, -1.75], [1.55, .65], [1.1, 1.1], [.17, 1.1], [.17, 1.02], [1.05, 1.02], [1.46, .61], [1.46, -1.71], [1.05, -2.12], [.17, -2.12]], P.mat(0x4f8fa3, { metalness: .45 }), P.mat(C.steelCut), { r: LIE, open: TOP, seg: 64 });
    P = M.part('lp', [0, 0, 0], { at, anchor: [.2, 3.5, .5] }); P.add(blades([.22, .48, .76, 1.06, 1.38].flatMap((d, i) => [[-.55 - d, .3, .62 + i * .17], [-.55 + d, .3, .62 + i * .17]]), 40, .14), P.mat(0xc9d3d6, { metalness: .7, roughness: .35 }), null, null, M.spin(P));
    P = M.part('shaft', [0, 0, 2.8], { at, anchor: [1.45, 2.7, .1] }); P.add(merge([[cyl(.15, 9.6, 24), [.5, 0, 0], R90], [cyl(.27, .12, 24), [1.4, 0, 0], R90], [cyl(.27, .12, 24), [1.55, 0, 0], R90], ...[0, 1, 2, 3, 4, 5].map(i => [cyl(.03, .34, 8), [1.47, .21 * Math.cos(i * PI / 3), .21 * Math.sin(i * PI / 3)], R90]), [cyl(.24, .1, 24), [-2.4, 0, 0], R90]]), P.mat(0xb9c3c7, { metalness: .7, roughness: .3 }), null, null, M.spin(P));
    P = M.part('stator', [2, 2.6, 0], { at, only: true, anchor: [2.6, 3.5, -.4] }); P.shell([[.88, 2.2], [1.12, 2.2], [1.12, 4], [.88, 4]], P.mat(0x7c8b92, { metalness: .4 }), P.mat(0x5e6d74), { r: LIE, open: TOP, seg: 56 }); m = P.mat(0xd0763c, { metalness: .3 }); P.shell([[1.13, 2.05], [1.2, 2.05], [1.2, 4.15], [1.13, 4.15]], m, m, { r: LIE, open: TOP, seg: 56 });
    P = M.part('coils', [2, 0, 2.6], { at, soft: true, anchor: [4.24, 1.85, .3] });
    { // 36 rãnh, ba pha xếp thứ tự U, −W, V, −U, W, −V. Dạng cắt bỏ các rãnh ở góc phần tư phía trên mặt trước.
      const col = [0xe0b020, 0x2fae62, 0xd84a3c], all = [...Array(36).keys()], L = i => { const a = (i + .5) / 36 * 2 * PI; return [box(2.15, .11, .1), [3.1, .8 * Math.cos(a), .8 * Math.sin(a)], [a, 0, 0], col[[0, 2, 1][Math.floor(i / 6) % 3]]]; };
      const ring = (x, k) => { const c = new T.Curve(), a = k * PI / 3; c.getPoint = (t, o = V()) => { const q = a + t * PI / 3; return o.set(x, .8 * Math.cos(q), .8 * Math.sin(q)); }; return [tube(c, .07, 10, 8), undefined, undefined, col[[0, 2, 1][k % 3]]]; };
      P.pair(merge([...all.map(L), ...[2.02, 4.18].flatMap(x => [0, 1, 2, 3, 4, 5].map(k => ring(x, k)))]), merge([...all.filter(i => i > 8).map(L), ...[2.02, 4.18].flatMap(x => [2, 3, 4, 5].map(k => ring(x, k)))]), P.mat(0xffffff, { vertexColors: true, metalness: .3 })); }
    P = M.part('rotor', [2, 0, 0], { at, anchor: [3.1, 3, .3] }); P.add(merge([[cyl(.5, 1.8, 36), [3.1, 0, 0], R90, 0x5b6b73], [box(1.7, .22, .5), [3.1, .5, 0], undefined, 0xc83a32], [box(1.7, .22, .5), [3.1, -.5, 0], undefined, 0x2f62c4], ...[1, -1].flatMap(k => [[box(1.9, .1, .1), [3.1, .3, k * .46], undefined, C.copper], [box(1.9, .1, .1), [3.1, -.3, k * .46], undefined, C.copper]])]), P.mat(0xffffff, { vertexColors: true, metalness: .3 }), null, null, M.spin(P));
    P = M.part('exciter', [3, 0, 0], { at }); P.add(merge([[cyl(.42, .6, 32), [4.8, 0, 0], R90], [cyl(.3, .12, 28), [5.16, 0, 0], R90], [box(.7, .15, .8), [4.8, -.45, 0]]]), P.mat(0x8a6aa8, { metalness: .35 }));
    P = M.part('condcase', [0, -1.4, -2.4], { only: true, anchor: [-1.9, .4, .9] }); { const base = [wall(3, .08, 2.4, -.55, -.75, 0), wall(3, 2.1, .07, -.55, .3, -1.18), wall(.07, 2.1, 2.4, -2.02, .3, 0), wall(.07, 2.1, 2.4, .92, .3, 0)]; P.pair(merge([...base, wall(3, 2.1, .07, -.55, .3, 1.18)]), merge([...base, wall(3, .5, .07, -.55, -.5, 1.18)]), P.mat(0x7394a0, { metalness: .3 })); }
    P = M.part('condtubes', [0, -1.6, 1.4], { anchor: [-.5, .3, .9] }); { const L = []; for (let y = -.35; y < .8; y += .17) for (let z = -.95; z < 1; z += .19) L.push([cyl(.045, 3.3, 8), [-.55, y, z], R90]); P.add(merge(L), P.mat(C.cool, { metalness: .45 })); P.add(box(2.86, .16, 2.28), P.mat(C.feed, { opacity: .6 }), [-.55, -.62, 0]); }
    const X = route([[-3.95, 4.9, -.9], [-3.95, 4.4, -.6], [-3.95, 3.6, -.1], [-3.95, 3.0, .3], [-3.4, 2.98, .42], [-2.75, 3.05, .4], [-2.75, 3.7, -.1], [-2.2, 4.5, -.3], [-1.2, 4.75, -.3], [-.55, 4.5, -.2], [-.55, 3.9, -.1]], false);
    P = M.part('pipes', [0, 4.6, 0], { anchor: [-1.7, 4.7, -.3] }); P.add(merge([[tube(X.sub(0, 2.6), .17, 40, 16)], [tube(X.sub(6, 10), .22, 60, 16)]]), P.mat(C.steam, { opacity: .55 }));
    M.flow(X, 44, .06, 2, () => C.steam, 'secondary');
    for (const d of [1, -1]) for (const z of [.75, .35]) M.flow(route([[-.55, 3.9, -.1], [-.55 + d * .2, 3.35, z], [-.55 + d * .8, 3.3, z + .1], [-.55 + d * 1.42, 3, z + .2], [-.55 + d * 1.2, 1.6, z], [-.55 + d * .9, .5, z], [-.55 + d * .7, -.55, z]], false), 18, .055, 1.8, i => i < 4.8 ? C.steam : C.feed, 'secondary');
    return M.done();
  }

  // ---------- 5. Nhiên liệu ----------
  function fuel() {
    const M = Model(), X = -1.15, p = .085, y0 = .55, y1 = 5.35, ym = (y0 + y1) / 2; let P, m;
    // Vị trí 24 ống dẫn và ống đo ở giữa trong bó 17 × 17
    const G = new Set(); [[2, [5, 8, 11]], [3, [3, 13]], [5, [2, 5, 8, 11, 14]], [8, [2, 5, 8, 11, 14]], [11, [2, 5, 8, 11, 14]], [13, [3, 13]], [14, [5, 8, 11]]].forEach(([r, c]) => c.forEach(k => G.add(r + ',' + k)));
    const rods = [], front = [], gt = []; for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) (G.has(i + ',' + j) ? gt : i > 7 && j > 7 ? front : rods).push([(i - 8) * p, ym, (j - 8) * p]);
    M.count = [rods.length + front.length, gt.length];
    P = M.part('topn', [0, 1.7, 0], { at: [X, 0, 0], anchor: [X, 5.7, .76] }); { const w = 1.5, f = (y, h, t) => [wall(w, h, t, 0, y, w / 2 - t / 2), wall(w, h, t, 0, y, -w / 2 + t / 2), wall(t, h, w, w / 2 - t / 2, y, 0), wall(t, h, w, -w / 2 + t / 2, y, 0)]; P.add(merge([wall(w, .06, w, 0, 5.45, 0), ...f(5.65, .34, .05), ...f(5.85, .08, .16)]), P.mat(C.steel, { metalness: .6 })); }
    P = M.part('frods', [0, 0, 2.4], { at: [X, 0, 0], soft: true, anchor: [X - .3, 3.3, .72] }); m = P.mat(0xb9a36a, { metalness: .55, roughness: .35 }); { const g = cyl(.034, y1 - y0, 9), hs = 2.2 - y0, pe = P.mat(0xff8a3c, { emissive: 0xff5a14, emissiveIntensity: .4 }); M.glow.push(pe); P.add(inst(g, m, rods)); P.full.push(P.add(inst(g, m, front))); P.cut.push(P.add(inst(cyl(.034, hs, 9), m, front.map(q => [q[0], y0 + hs / 2, q[2]]))), P.add(inst(cyl(.026, .03, 9), pe, front.map(q => [q[0], y0 + hs + .012, q[2]])))); }
    P.box = new T.Box3(V(X - .74, y0, -.74), V(X + .74, y1, .74));
    P = M.part('guide', [0, 0, 0], { at: [X, 0, 0], anchor: [X + .26, 4.4, .26] }); P.add(inst(cyl(.038, y1 - y0 + .2, 12), P.mat(0x3a7bd5, { metalness: .4 }), gt)); P.box = new T.Box3(V(X - .6, y0, -.6), V(X + .6, y1 + .1, .6));
    P = M.part('grid', [0, 0, -2.4], { at: [X, 0, 0], anchor: [X + .74, 3.05, .3] }); { const L = [], w = 17 * p + .03; for (let k = 0; k < 7; k++) { const y = .85 + k * .7; for (let i = 0; i <= 17; i++) { const q = (i - 8.5) * p, e = i % 17 === 0, h = e ? .17 : .11, t = e ? .02 : .008; L.push(wall(w, h, t, 0, y, q), wall(t, h, w, q, y, 0)); } } P.add(merge(L), P.mat(0x7f98a3, { metalness: .6 })); }
    P = M.part('botn', [0, -1.2, 0], { at: [X, 0, 0], anchor: [X, .45, .76] }); P.add(merge([wall(1.5, .1, 1.5, 0, .45, 0), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => wall(.24, .4, .24, a * .62, .2, b * .62))]), P.mat(C.steel, { metalness: .6 }));
    const Q = 1.55;
    P = M.part('clad', [2, 0, 0], { at: [Q, 0, 0], only: true, anchor: [Q - .3, 4, .3] }); P.shell([[.38, .35], [.45, .35], [.45, 5.5], [.38, 5.5]], P.mat(0xa8b4ae, { metalness: .6, roughness: .35 }), P.mat(C.steelCut), { seg: 48 });
    P = M.part('pellet', [0, 0, 0], { at: [Q, 0, 0], anchor: [Q, 2.3, .36] }); m = P.mat(0x6a5038, { emissive: 0xff5a14, emissiveIntensity: .2, roughness: .8 }); M.glow.push(m); P.add(merge([0, 1, 2, 3, 4, 5, 6].map(i => [lathe([[0, .77 + i * .5], [.3, .75 + i * .5], [.35, .8 + i * .5], [.35, 1.18 + i * .5], [.3, 1.23 + i * .5], [0, 1.21 + i * .5]], 40)])), m);
    P = M.part('spring', [0, .7, 0], { at: [Q, 0, 0] }); { const c = new T.Curve(); c.getPoint = (t, o = V()) => o.set(.27 * Math.cos(t * 14 * PI), 4.28 + t, .27 * Math.sin(t * 14 * PI)); P.add(tube(c, .035, 220, 8), P.mat(0x59b7c9, { metalness: .6, roughness: .3 })); }
    P = M.part('plug', [0, 0, 1.6], { at: [Q, 0, 0], anchor: [Q, 5.6, .2] }); P.add(merge([[lathe([[0, .1], [.2, .1], [.45, .3], [.45, .35], [.375, .35], [.375, .7], [0, .7]], 40)], [lathe([[0, 5.33], [.375, 5.33], [.375, 5.5], [.45, 5.5], [.45, 5.55], [.2, 5.75], [0, 5.75]], 40)]]), P.mat(0x8c9a9f, { metalness: .6 }));
    return M.done();
  }

  // ---------- 6. Phân hạch ----------
  function pack(n, r, seed = 1) {                                // xếp n quả cầu thành khối gần cầu
    const o = [], a = r * 1.72 / Math.SQRT2, rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) for (let k = -9; k < 10; k++) if ((i + j + k) % 2 === 0) o.push(V(i * a + .1, j * a + .07, k * a + .04));
    return o.sort((p, q) => p.lengthSq() - q.lengthSq()).slice(0, n).map(v => v.add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(r * .45)));
  }
  function fission() {
    const M = Model(), r = .13, RED = new T.Color(0xd8483c), GRY = new T.Color(0x9fb0bb); let P; M.timeline = true;
    // 236 nuclôn = 141 (Ba) + 3 nơtron + 92 (Kr), chia theo hướng D
    const D = V(-.3, .94, -.12).normalize(), all = pack(236, r).sort((a, b) => b.dot(D) - a.dot(D)), free = all.splice(141, 3), sets = [all.slice(0, 141), all.slice(141)], prot = [56, 36], end = [D.clone().multiplyScalar(1.5), D.clone().multiplyScalar(-2.2)];
    const shuffle = n => { let s = 7; const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const nuc = (P, pts, np) => { const im = inst(ball(r, 14), P.mat(0xffffff, { roughness: .45, metalness: .05 }), pts.map(v => v.toArray())); shuffle(pts.length).forEach((k, i) => im.setColorAt(i, k < np ? RED : GRY)); im.frustumCulled = false; P.add(im); return im; };
    P = M.part('n0'); const Pn = P, n0 = P.add(ball(r, 16), P.mat(0x9fb0bb, { emissive: 0x2f7fd0, emissiveIntensity: .35 })); P.box = new T.Box3(V(-4.4, -.2, -.2), V(-4, .2, .2));
    const frag = ['ba', 'kr'].map((id, k) => {
      const P = M.part(id), im = nuc(P, sets[k], prot[k]); let slot = -1, best = 1e9;
      if (!k) sets[0].forEach((q, i) => { const d = q.x * 2 + Math.abs(q.y - .3) + Math.abs(q.z); im.getColorAt(i, tmpC); if (d < best && tmpC.r < tmpC.b) { best = d; slot = i; } });   // chỗ nơtron tới sẽ chiếm
      const goal = pack(sets[k].length, r, 5 + k).sort((a, b) => b.dot(D) - a.dot(D)); P.box = new T.Box3(V(-.9, -.9, -.9).add(end[k]), V(.9, .9, .9).add(end[k])); return { P, im, from: sets[k], goal, end: end[k], slot };
    });
    const tar = [V(4.1, 1.75, -.3), V(3.75, .1, .5), V(3.6, -1.75, 0)];
    P = M.part('nn'); P.box = new T.Box3(V(.8, -1.2, -.3), V(2.8, 1.2, .4)); const Pf = P, nm = P.mat(0x9fb0bb, { emissive: 0x2f7fd0, emissiveIntensity: .35 }), nn = [0, 1, 2].map(() => P.add(ball(r, 16), nm));
    P = M.part('u2', [0, 0, 0], { at: tar[0].toArray() }); nuc(P, pack(235, r, 3), 92); P.box = new T.Box3(V(-1, -1, -1).add(tar[0]), V(1, 1, 1).add(tar[0])); const Pu = P;
    P = M.part('boron', [0, 0, 0], { at: [4.15, .05, .5] }); const Bm = P.mat(C.rod, { metalness: .5, emissive: 0x3fae7a, emissiveIntensity: 0 }); P.add(new T.CapsuleGeometry(.24, .85, 6, 24), Bm, [0, 0, 0], [.25, 0, -.3]);
    P = M.part('h2o', [0, 0, 0], { at: tar[2].toArray() }); const Ph = P;
    { const wm = P.mat(0xffffff, { vertexColors: true, roughness: .3 }), mol = merge([[ball(.24, 18), [0, 0, 0], undefined, 0x3a7bd5], [ball(.15, 14), [.2, .18, 0], undefined, 0xf4f6f7], [ball(.15, 14), [-.2, .18, 0], undefined, 0xf4f6f7]]); [[.3, 0, 0, 0], [.95, .35, .4, 1], [.8, -.55, -.3, 2.3], [.05, -.75, .4, 4], [1.45, -.2, -.1, 5]].forEach(([x, y, z, a]) => P.add(mol, wm, [x, y, z], [a, a * 2, a])); }
    const flash = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color: 0xffd98a, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); flash.userData.noPick = true; M.root.add(flash);
    const m4 = new T.Matrix4(), v = V(), w = V(), away = V(-.9, -.55, .7), cl = x => Math.min(1, Math.max(0, x)), sm = x => (x = cl(x), x * x * (3 - 2 * x));
    // Mốc thời gian t (0–1): 0,22 nơtron chạm; 0,4 vỡ; 0,7 nơtron mới tới đích
    M.update = (t, now) => {
      const hit = t >= .22, wob = hit && t < .4 ? (t - .22) / .18 : 0, g = cl((t - .4) / .4), go = 1 - (1 - g) ** 2.2, re = sm(g * 2.5), st = 1 + (t < .4 ? .32 * wob * Math.abs(Math.sin(wob * 9)) + .25 * wob : .3 * (1 - re)), sq = 1 / Math.sqrt(st);
      n0.visible = !hit; Pn.mute = hit; Pf.mute = t < .43; Pf.alias = t >= .7 ? 'Nơtron bị làm chậm' : null; frag[0].P.alias = t < .22 ? 'Hạt nhân U-235' : t < .4 ? 'U-236 không bền' : null; frag[1].P.mute = t < .4; n0.position.set(-4.2 + 3.3 * cl(t / .22), .1, 0); Pn.anchor.copy(n0.position);
      for (const F of frag) {
        F.from.forEach((p, i) => { const d = p.dot(D), j = .012, s = i === F.slot && !hit ? 1e-4 : 1; v.copy(p).addScaledVector(D, -d).multiplyScalar(sq).addScaledVector(D, d * st).lerp(w.copy(F.goal[i]), re).addScaledVector(F.end, go); v.x += Math.sin(now * .011 + i * 7) * j; v.y += Math.cos(now * .013 + i * 5) * j; F.im.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(v)); });
        F.im.instanceMatrix.needsUpdate = true; F.im.boundingSphere = null; F.im.boundingBox = null; F.P.anchor.copy(F.end).multiplyScalar(t < .4 ? .25 : Math.max(.25, go));
      }
      nn.forEach((q, i) => { const k = cl((t - .4) / .3), z = cl((t - .7) / .3); q.visible = !z || i === 2; q.position.copy(free[i]).lerp(tar[i], k * [.79, .92, .97][i]); if (i === 2) q.position.addScaledVector(away, z); }); Pf.anchor.copy(nn[nn[1].visible ? 1 : 2].position);
      const h = cl((t - .7) / .3); Pu.obj.scale.setScalar(1 + .05 * Math.sin(h * 40) * (1 - h * .4)); Bm.userData.live = 1.2 * Math.sin(h * PI); Ph.obj.rotation.z = .5 * (1 - Math.exp(-h * 5));
      const f = t > .4 ? Math.exp(-(t - .4) * 16) : 0; flash.visible = f > .02; flash.scale.setScalar(1 + (1 - f) * 7); flash.material.opacity = f;
    };
    M.live = [Bm]; M.fit = new T.Box3(V(-5, -2.9, -1), V(6, 2.7, 1)); M.done(); M.update(0, 0); return M;
  }
  // ---------- 7. Phản ứng dây chuyền ----------
  function chain() {
    const M = Model(), pos = [], rods = [-2.2, 0, 2.2].flatMap(x => [[x, -.65], [x, .65]]); let P;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) pos.push([(i - 4) * 1.1 + (j % 2 - .5) * .3, (j - 2) * .98, (k - 1) * 1.3 + (i % 2 - .5) * .3]);
    const H = Physics.chain(pos, rods), N = pos.length, T0 = 1.6; let ph = .3, flash = 0;
    // Mỗi hạt nhân là một cụm tượng trưng, không vẽ đủ 235 nuclôn
    const clump = (n, r, seed) => { const pts = pack(n, r, seed); return merge(pts.map((v, i) => [ball(r, 8), v.toArray(), undefined, i % 5 < 2 ? 0xd8483c : 0x9fb0bb])); };
    P = M.part('water', [0, 0, 0], { wet: true, anchor: [4.6, -2.3, 1.8] }); P.add(box(10, 4.9, 3.7), P.mat(0x3d9be0, { opacity: .1, roughness: .1 })); P.box = new T.Box3(V(-5, -2.45, -1.85), V(5, 2.45, 1.85));
    P = M.part('u', [0, 0, 0], { anchor: pos[2] }); const Pu = P, U = P.add(new T.InstancedMesh(clump(11, .105, 3), P.mat(0xffffff, { vertexColors: true, roughness: .45, metalness: .05 }), N)); P.box = new T.Box3(V(-4.8, -2.2, -1.7), V(4.8, 2.2, 1.7));
    P = M.part('frag', [0, 0, 0], { anchor: [0, 0, 0] }); const Pf = P, F = P.add(new T.InstancedMesh(clump(5, .1, 5), P.mat(0xffffff, { vertexColors: true, roughness: .5, metalness: .05, emissive: 0xff5a14, emissiveIntensity: .35 }), N * 2)); P.box = Pu.box;
    P = M.part('neut', [0, 0, 0], { anchor: [0, 0, 0] }); const Pn = P, Q = P.add(new T.InstancedMesh(ball(.12, 12), P.mat(0xffffff, { roughness: .4, metalness: 0, emissive: 0xffffff, emissiveIntensity: .05 }), 420)); P.box = Pu.box; const COL = [0xffc21a, 0x2fae62, 0x8b98a0].map(c => new T.Color(c)); const L = new T.InstancedMesh(new T.CylinderGeometry(.03, .012, 1, 6), new T.MeshBasicMaterial({ transparent: true, opacity: .6, depthWrite: false }), 420), qt = new T.Quaternion(), up = V(0, 1, 0), sc = V(1, 1, 1), a0 = V(0, 0, 0), a1 = V(0, 0, 0); L.userData.noPick = true; P.obj.add(L); for (let i = 0; i < 420; i++) { Q.setColorAt(i, COL[0]); L.setColorAt(i, COL[0]); }
    P = M.part('crod', [0, 0, 0], { anchor: [2.2, 2.3, .65] }); const Pc = P, Rg = new T.Group(); P.obj.add(Rg); P.add(merge(rods.map(([x, z]) => [cyl(.12, 4.4, 18), [x, 0, z]])), P.mat(C.rod, { metalness: .5 }), null, null, Rg); P.add(merge(rods.map(([x, z]) => [cyl(.17, .14, 18), [x, 2.27, z]])), P.mat(0x3fae7a, { metalness: .4 }), null, null, Rg); P.box = Pu.box;
    const G = new T.InstancedMesh(ball(.42, 14), new T.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending }), N); G.userData.noPick = true; M.root.add(G);
    for (const q of [U, F, Q, G, L]) q.frustumCulled = false;
    const axis = pos.map((_, i) => V(Math.sin(i * 2.4), Math.cos(i * 1.7), Math.sin(i * 3.1 + 1)).normalize()), grow = pos.map(() => 1), m4 = new T.Matrix4(), v = V(), sm = x => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x));
    const put = (im, i, x, y, z, s) => im.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z));
    let rodY = 4.4 * (1 - H.ins);
    M.chain = H; M.fire = () => { H.reset(); ph = .3; flash = 0; grow.fill(1); };
    // Nửa đầu của một thế hệ: hạt nhân vỡ. Phần còn lại: nơtron bay tới đích.
    M.step = (dt, now, run) => {
      if (run && (H.state === 'run' || flash > 0)) { ph += dt / T0; flash = Math.max(0, flash - dt / T0 * 2.2); if (ph >= 1 && H.state === 'run') { H.next(); ph = 0; flash = 1; } }
      rodY += (4.4 * (1 - H.ins) - rodY) * (1 - Math.exp(-dt * 4)); Rg.position.y = rodY; Pc.anchor.y = 2.27 + rodY;
      let f = 0, g = 0; const nowSet = new Set(H.now);
      pos.forEach((p, i) => {
        const a = H.age[i], live = a < 0; if (!live) grow[i] = 0; else if (grow[i] < 1) grow[i] = Math.min(1, grow[i] + dt * 1.5); const j = .012; put(U, i, p[0] + Math.sin(now * .004 + i) * j, p[1] + Math.cos(now * .005 + i * 2) * j, p[2], live ? Math.max(1e-4, sm(grow[i])) : 1e-4);
        if (!live) { const t = a ? 1 : sm((1 - flash) * 1.4), d = .13 + .17 * t, s = a >= 2 ? Math.max(.02, 1 - ph) : 1; for (const e of [1, -1]) { v.copy(axis[i]).multiplyScalar(d * e); put(F, f++, p[0] + v.x, p[1] + v.y, p[2] + v.z, s); } if (f === 2) Pf.anchor.set(...p); }
        if (nowSet.has(i) && flash > 0) put(G, g++, p[0], p[1], p[2], .5 + (1 - flash) * 1.5);
      });
      F.count = f; G.count = g; G.material.opacity = .55 * flash; Pf.mute = !f;
      const k = H.gen ? sm((ph - .12) / .88) : ph; H.neutrons.forEach((n, i) => { const s = n.kind === 2 ? 1 - .85 * Math.max(0, (k - .6) / .4) : 1; put(Q, i, n.from[0] + (n.to[0] - n.from[0]) * k, n.from[1] + (n.to[1] - n.from[1]) * k, n.from[2] + (n.to[2] - n.from[2]) * k, s); Q.setColorAt(i, COL[n.kind]); L.setColorAt(i, COL[n.kind]); a0.set(...n.from); a1.set(...n.to).sub(a0).multiplyScalar(Math.max(.002, k)); const len = a1.length(); qt.setFromUnitVectors(up, v.copy(a1).normalize()); L.setMatrixAt(i, m4.compose(a0.addScaledVector(a1, .5), qt, sc.set(1, len, 1))); if (!i) Pn.anchor.set(...n.from).lerp(v.set(...n.to), k); });
      Q.count = L.count = H.neutrons.length; L.instanceMatrix.needsUpdate = L.instanceColor.needsUpdate = true; Pn.mute = !Q.count; for (const q of [U, F, Q, G]) { q.instanceMatrix.needsUpdate = true; q.boundingSphere = null; q.boundingBox = null; } Q.instanceColor.needsUpdate = true;
    };
    M.fit = new T.Box3(V(-5, -2.45, -1.85), V(5, 4.9, 1.85)); M.done(); M.step(0, 0, false); return M;
  }
  window.Models = { plant, reactor, sg, turbine, fuel, fission, chain, C };
})();
