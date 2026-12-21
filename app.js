(function () {
  const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], V3 = THREE.Vector3, C = Models.C;
  const nf = (x, d = 0) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const D = DATA.models, RED = matchMedia('(prefers-reduced-motion: reduce)').matches, HOME = { yaw: .62, pitch: .36, zoom: 1, px: 0, py: 0 };
  const S = { kind: 'plant', mode: '3d', run: !RED, ex: 0, exNow: 0, tl: 0, shell: 'cut', names: false, tab: 'build', sel: null, solo: null, k: 1, loop: null, hidden: new Set(), game: null };
  const VIEW = { fission: { yaw: .18, pitch: .16 }, chain: { yaw: .42, pitch: .24 } };
  const R = Physics.reactor(), hist = []; let M = null, xr = null, xrPlaced = false, theta = 0, rpm = 1;
  const info = id => D[S.kind].parts[id], part = id => M.parts.find(p => p.id === id);

  // ---------- Cảnh ----------
  const view = $('view'), gl = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0); renderer.xr.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .02, 100);
  {
    const env = new THREE.Scene(), b = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m); };
    b(0, 0, 0, 30, 30, 30, 0x9fb0b5, .75); b(0, 13, 0, 14, .5, 10, 0xffffff, 6); b(-13, 3, 6, .5, 10, 8, 0xeaf6ff, 3); b(12, 2, 9, .5, 8, 5, 0xfff0dc, 3); b(0, -13, 0, 26, .5, 26, 0x55605f, .6);
    const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(env, .03).texture; g.dispose();
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(3, 6, 5); scene.add(sun);
  // inner thu mô hình (hoặc bộ phận đang xem riêng) về cỡ chuẩn: nửa bề ngang bằng 1, đáy ở y = 0
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); scene.add(root);
  const shade = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(10,40,46,.45)'); g.addColorStop(1, 'rgba(10,40,46,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); root.add(m); return m;
  })();
  const cam = { ...HOME }, place = { base: 0, yaw: 0, size: 1 }, fit = { c: new V3(), h: new V3(1, 1, 1), n: new V3(1, 1, 1), ok: false };

  // ---------- Dựng và đổi mô hình ----------
  function build() {
    if (M) { inner.remove(M.root); M.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); }); }
    M = Models[S.kind](); M.root.traverse(o => { if (o.userData.noPick) o.raycast = () => { }; }); inner.add(M.root); fit.ok = false; if (M.chain) { M.chain.k = S.k; M.fire(); } applyShell(); applyVis(); highlight();
  }
  function setKind(k) {
    S.kind = k; S.sel = S.solo = S.loop = null; S.hidden.clear(); S.game = null; $('game').textContent = 'Bắt đầu tìm'; hint(''); S.ex = S.exNow = S.tl = 0; $('ex').value = 0; Object.assign(cam, HOME); Object.assign(cam, VIEW[k]);
    build(); fillPanel(); showCard(); if (k === 'chain') { setTab('run'); kPanel(); } try { history.replaceState(null, '', k === 'plant' ? location.pathname : '#' + k); } catch (e) { /* mở trực tiếp từ tệp */ }
  }
  function applyShell() {
    const g = S.shell === 'ghost';
    for (const P of M.parts) {
      if (!P.full.length) continue; const s = P.soft ? (S.shell === 'full' ? 'full' : 'cut') : S.shell === 'off' && P.id === S.solo ? 'cut' : S.shell;
      P.full.forEach(o => { o.visible = s === 'full' || s === 'ghost'; }); P.cut.forEach(o => { o.visible = s === 'cut'; });
      if (!P.soft) for (const m of P.smats) { const b = m.userData.base; m.transparent = g || b[3]; m.opacity = g ? Math.min(b[2], .16) : b[2]; m.depthWrite = !m.transparent; m.needsUpdate = true; }
    }
    all('#shell button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === S.shell)); $('shell').hidden = !!(M.timeline || M.chain); $('exBox').hidden = !!M.chain; for (const i of ['kSeg', 'fire', 'kOut', 'chain']) $(i).hidden = !M.chain;
  }
  function applyVis() {
    for (const P of M.parts) P.obj.visible = S.solo ? P.id === S.solo : !S.hidden.has(P.id);
    M.extra.visible = !S.solo && S.exNow < .02; for (const f of M.flows) f.im.visible = !S.solo && S.exNow < .02 && (!S.loop || S.loop === f.loop);
  }
  function highlight() {
    for (const P of M.parts) for (const m of P.mats) { if (P.id === S.sel && !S.solo) { m.emissive.setHex(0x1b6fd0); m.emissiveIntensity = .6; } else { m.emissive.copy(m.userData.base[0]); m.emissiveIntensity = m.userData.base[1]; } }
    all('#parts button,#steps button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.sel)); all('#bars button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.kind + S.sel)); all('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === S.loop));
  }
  function select(id, fromList) {
    if (S.solo && id !== S.solo) S.solo = id;
    S.sel = id;
    if (id && fromList) {                                        // chọn từ danh sách: bảo đảm bộ phận nhìn thấy được
      S.hidden.delete(id); const P = part(id); if (P.only && S.shell === 'off') S.shell = 'cut'; else if (!P.only && S.shell === 'full') S.shell = 'cut'; ticks();
      if (M.timeline) { S.tl = { n0: .12, ba: .62, kr: .62, nn: .58, u2: .85, boron: .85, h2o: .85 }[id]; S.run = false; playTxt(); }
    }
    applyShell(); applyVis(); highlight(); showCard();
  }
  function showCard() {
    const i = S.sel && info(S.sel); $('card').hidden = !i || !!S.game; document.body.classList.toggle('picked', !$('card').hidden); $('solo').setAttribute('aria-pressed', !!S.solo); $('solo').textContent = S.solo ? 'Xem tất cả' : 'Xem riêng';
    if (i) { $('cardT').textContent = i[0]; $('cardD').textContent = i[1]; $('detail').hidden = !i[2]; $('solo').hidden = $('hide').hidden = !!(M.timeline || M.chain); }
  }
  const ticks = () => all('#parts input').forEach(b => { b.checked = !S.hidden.has(b.dataset.id); });

  // ---------- Bảng bài học ----------
  function fillPanel() {
    const d = D[S.kind]; $('title').textContent = d.title; $('intro').textContent = d.intro;
    $('parts').replaceChildren(...Object.keys(d.parts).map(id => {
      const c = el('input', { type: 'checkbox', checked: true, id: 'vis-' + id }), b = el('button', { textContent: d.parts[id][0] }); c.dataset.id = b.dataset.id = id; c.setAttribute('aria-label', 'Hiện ' + d.parts[id][0]);
      c.onchange = () => { c.checked ? S.hidden.delete(id) : S.hidden.add(id); S.solo = null; if (!c.checked && S.sel === id) S.sel = null; applyVis(); highlight(); showCard(); };
      b.onclick = () => select(S.sel === id ? null : id, true); return el('li', {}, c, b);
    }));
    $('stepT').textContent = S.kind === 'plant' ? 'Từ hạt nhân đến ổ điện' : S.kind === 'fission' ? 'Diễn biến' : S.kind === 'chain' ? 'Một thế hệ nơtron' : 'Dòng chảy bên trong';
    $('steps').replaceChildren(...d.steps.map(([id, t]) => { const b = el('button', { textContent: t }); b.dataset.id = id; b.onclick = () => select(S.sel === id ? null : id, true); return el('li', {}, b); }));
    $('loops').hidden = S.kind !== 'plant'; $('ctl').hidden = S.kind === 'fission' || S.kind === 'chain'; $('energy').hidden = S.kind !== 'fission'; $('exL').textContent = M.timeline ? 'Tiến trình' : 'Tháo rời';
    all('#kinds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.kind)); highlight();
    const on = document.querySelector('#kinds [aria-pressed=true]'), n = $('kinds'); if (on && n.scrollWidth > n.clientWidth) n.scrollLeft = on.offsetLeft - n.offsetLeft - 40;
  }
  const rows = (e, r) => e.replaceChildren(...r.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
  rows($('eNums'), [['Độ hụt khối', '≈ 0,215 u'], ['Năng lượng W = Δm·c²', '≈ 200 MeV'], ['Đổi ra jun', '≈ 3,2·10⁻¹¹ J'], ['1 kg U-235 phân hạch hết', '≈ 8,2·10¹³ J'], ['Lượng than tương đương', '≈ 2700 tấn']]);
  function numbers() {
    const mw = R.heat * 3000, e = R.elec, k = R.k; $('rodOut').textContent = Math.round(R.x * 100) + '%';
    rows($('nums'), [['Hệ số nhân nơtron k', nf(k, 3) + (Math.abs(k - 1) < .0004 ? ' (ổn định)' : k > 1 ? ' (tăng)' : ' (giảm)')], ['Công suất nhiệt', nf(mw) + ' MW'], ['Công suất điện', nf(e) + ' MW'], ['Hiệu suất', mw > 300 ? nf(e / mw * 100) + '%' : '–'], ['Nước ra khỏi lò', nf(290 + 35 * R.heat) + ' °C'], ['U-235 phân hạch mỗi ngày', nf(Physics.uPerDay(R.fis * 3000), 2) + ' kg'], ['Than cho cùng nhiệt lượng', nf(Physics.coalPerDay(mw)) + ' tấn/ngày']]);
  }
  function setTab(t) { S.tab = t; all('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); all('#panel section').forEach(s => { s.hidden = s.dataset.t !== t; }); $('panel').scrollTop = 0; }
  function plot() {
    const c = $('plot'), W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; const r = Math.min(devicePixelRatio, 2), cw = Math.round(W * r), ch = Math.round(H * r); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const x = c.getContext('2d'), L = 46, X = W - 8, T = 24, B = H - 10, y = v => B - (B - T) * v / 1.1; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H); x.font = '13px "Be Vietnam Pro","Segoe UI",sans-serif'; x.lineWidth = 1; x.strokeStyle = '#ccd8da'; x.fillStyle = '#4d6167'; x.textAlign = 'right';
    for (const v of [0, .5, 1]) { x.beginPath(); x.moveTo(L, y(v)); x.lineTo(X, y(v)); x.stroke(); x.fillText(v * 100 + '%', L - 6, y(v) + 4); }
    x.textAlign = 'left'; [['Nhiệt', '#c23a26', 0, L], ['Điện', '#8a6a00', 1, L + 70]].forEach(([n, col, k, px]) => { x.fillStyle = x.strokeStyle = col; x.fillRect(px, 8, 14, 4); x.fillText(n, px + 19, 14); x.lineWidth = 2.4; x.beginPath(); hist.forEach((h, i) => x.lineTo(X - (hist.length - 1 - i) * (X - L) / 239, y(h[k]))); x.stroke(); });
  }

  // ---------- Phản ứng dây chuyền ----------
  const kName = k => k < .98 ? 'Dưới hạn' : k > 1.02 ? 'Trên hạn' : 'Tới hạn';
  let kSeen = '';
  function kPanel() {
    const H = M.chain, k = S.k, n = H.hist[H.hist.length - 1] || 0, prev = H.hist[H.hist.length - 2]; $('kVal').textContent = nf(k, 2); $('k').value = k; all('#kSeg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === k));
    $('kOut').textContent = H.state === 'off' ? `Phản ứng đã tắt sau ${H.gen} thế hệ` : H.state === 'over' ? `Thế hệ ${H.gen}: ${n} phân hạch, vượt sức chứa mô hình` : H.gen ? `Thế hệ ${H.gen}: ${n} phân hạch` : 'Nơtron đang bay tới';
    $('kText').textContent = H.state === 'off' ? 'Phản ứng đã tắt. Bấm Bắn nơtron để thử lại.' : H.state === 'over' ? 'Số phân hạch tăng quá nhanh, mô hình không còn đủ hạt nhân. Bấm Bắn nơtron để xem lại.' : k < .98 ? 'Dưới hạn (k < 1): mỗi thế hệ có ít phân hạch hơn, phản ứng tắt dần.' : k > 1.02 ? 'Trên hạn (k > 1): số phân hạch tăng theo cấp số nhân.' : 'Tới hạn (k = 1): số phân hạch không đổi, công suất ổn định. Đây là chế độ của lò phản ứng.';
    rows($('kNums'), [['Thế hệ', nf(H.gen)], ['Phân hạch ở thế hệ này', nf(n)], ['Tỉ số so với thế hệ trước', prev ? nf(n / prev, 2) : '–'], ['Tổng số phân hạch', nf(H.total)], ['Năng lượng đã tỏa', nf(H.total * 200) + ' MeV'], ['Nơtron bị thanh điều khiển hấp thụ', nf(H.lost[0])], ['Nơtron thoát hoặc mất ở chỗ khác', nf(H.lost[1])]]);
    $('kTab').replaceChildren(...[...new Set([.8, 1, 1.5, 2, k])].sort((a, b) => a - b).map(q => { const tr = el('tr', {}, el('td', { textContent: nf(q, q * 10 % 1 > .01 && q * 10 % 1 < .99 ? 2 : q % 1 ? 1 : 0) }), el('td', { textContent: kName(q) }), el('td', { textContent: nf(1000 * q ** 10) })); if (q === k) tr.style.fontWeight = 700; return tr; }));
    const c = $('kPlot'), W = c.clientWidth, h = c.clientHeight; if (!W || !h) return; const r = Math.min(devicePixelRatio, 2); c.width = Math.round(W * r); c.height = Math.round(h * r);
    const x = c.getContext('2d'), show = H.hist.slice(-20), first = H.hist.length - show.length, max = Math.max(10, ...show), L = 34, B = h - 38, T = 20, bw = (W - L - 4) / Math.max(10, show.length); x.scale(r, r); x.font = '13px "Be Vietnam Pro","Segoe UI",sans-serif'; x.fillStyle = '#4d6167'; x.fillText('Số phân hạch', 0, 12); x.textAlign = 'center'; x.fillText('Thế hệ', L + (W - L) / 2, h - 4); x.strokeStyle = '#ccd8da'; x.beginPath(); x.moveTo(L, B + .5); x.lineTo(W, B + .5); x.stroke();
    show.forEach((v, i) => { const X = L + i * bw, y = B - (B - T - 16) * v / max; x.fillStyle = i === show.length - 1 ? '#b4531a' : '#0f5c6b'; x.fillRect(X + 2, y, bw - 4, B - y); x.fillStyle = '#14262b'; x.fillText(v, X + bw / 2, y - 4); x.fillStyle = '#4d6167'; if (show.length < 13 || i % 2 === 0) x.fillText(first + i + 1, X + bw / 2, B + 15); });
  }
  function setK(k, again) { S.k = M.chain.k = k; if (again || M.chain.state !== 'run') fire(); kPanel(); }
  function fire() { M.fire(); S.run = true; playTxt(); kPanel(); }

  // ---------- Câu hỏi, trò chơi ----------
  $('qs').replaceChildren(...DATA.quiz.map(([q, opts, ok, why]) => {
    const p = el('p', { className: 'note' }); p.setAttribute('role', 'status');
    const bs = opts.map((t, i) => { const b = el('button', { textContent: t }); b.onclick = () => { bs.forEach(z => { z.className = ''; }); b.className = i === ok ? 'ok' : 'no'; p.textContent = i === ok ? 'Đúng. ' + why : 'Chưa đúng, em thử lại.'; }; return b; });
    return el('fieldset', {}, el('legend', { textContent: q }), ...bs, p);
  }));
  const ask = () => `Chạm vào: ${info(S.game.cur)[0]}`;
  function nextFind(pre = '') {
    const g = S.game; if (!g.list.length) { S.game = null; $('game').textContent = 'Chơi lại'; return hint(`${pre}Xong! Em tìm đúng ${g.first}/${g.total} bộ phận ngay lần đầu.`, 7000); }
    g.cur = g.list.pop(); g.miss = false; hint(`${pre}${ask()} (${g.total - g.list.length}/${g.total})`);
  }
  $('game').onclick = () => {
    if (S.game) { S.game = null; $('game').textContent = 'Bắt đầu tìm'; return hint(''); }
    if (M.chain) setKind('fission');
    S.hidden.clear(); ticks(); S.solo = S.loop = null; S.names = false; $('names').setAttribute('aria-pressed', false); if (!M.timeline) S.ex = $('ex').value = 0; S.shell = 'cut'; select(null); if (M.timeline) { S.tl = .66; S.run = false; playTxt(); }
    const list = M.parts.filter(p => !p.wet && p.id !== 'n0').map(p => p.id).sort(() => Math.random() - .5).slice(0, 6);
    S.game = { list, total: list.length, first: 0 }; $('game').textContent = 'Dừng trò chơi'; document.body.classList.remove('open'); showCard(); nextFind();
  };
  function answer(id) {
    const g = S.game; if (!id) return;
    if (id === g.cur) { if (!g.miss) g.first++; S.sel = id; highlight(); setTimeout(() => { if (S.sel === id && $('card').hidden) { S.sel = null; highlight(); } }, 900); nextFind('Đúng. '); }
    else { g.miss = true; hint(`Đó là ${info(id)[0]}. ${ask()}`); }
  }
  let hintT; function hint(t, ms) { clearTimeout(hintT); $('hint').textContent = t; $('hint').hidden = !t; if (ms) hintT = setTimeout(() => S.game ? hint(ask()) : hint(''), ms); }

  // ---------- Chạm, kéo, chụm ----------
  const pts = new Map(), ray = new THREE.Raycaster(); let moved = 0, downAt = 0, pinch = 0, mid = null, multi = false, panning = false;
  const anchored = () => S.mode === 'xr' || (S.mode === 'card' && performance.now() - ARKit.cam.seen < 1200);
  const turn = (dx, dy) => { if (anchored()) place.yaw += dx; else { cam.yaw -= dx; cam.pitch = clamp(cam.pitch + dy, -.4, 1.5); } };
  const pan = (dx, dy) => { if (anchored()) return; const k = 2 * camera.position.distanceTo(aimAt) * Math.tan(camera.fov * Math.PI / 360) / view.clientHeight; cam.px = clamp(cam.px - dx * k, -1.2, 1.2); cam.py = clamp(cam.py + dy * k, -1.2, 1.2); };
  function down(e) {
    if (e.target !== gl && e.target !== view) return; try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* con trỏ đã nhả */ }
    if (!pts.size) { moved = 0; downAt = performance.now(); multi = false; panning = e.button === 2 || e.button === 1 || e.shiftKey; } else multi = true; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; mid = null;
  }
  function move(e) {
    const a = pts.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1 && moved > 6) panning ? pan(dx, dy) : turn(dx * .008, dy * .006);
    if (pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (pinch) { zoomBy(d / pinch); pan(m[0] - mid[0], m[1] - mid[1]); } pinch = d; mid = m; }
  }
  function up(e) { if (!pts.delete(e.pointerId)) return; pinch = 0; if (!pts.size && !multi && !panning && moved < 9 && performance.now() - downAt < 500 && e.type === 'pointerup') tap(e.clientX, e.clientY); }
  function zoomBy(k) { if (anchored()) { place.size = clamp(place.size * k, .3, 3); $('size').value = place.size; } else { cam.zoom = clamp(cam.zoom / k, .12, 2.2); $('size').value = 1 / cam.zoom; } }
  view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move); view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('contextmenu', e => { if (e.target === gl) e.preventDefault(); });
  view.addEventListener('wheel', e => { if (e.target !== gl) return; e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  addEventListener('keydown', e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k && !e.target.matches('input')) turn(...k); });
  function viewCam() { if (S.mode !== 'xr' || !renderer.xr.isPresenting) return camera; const c = renderer.xr.getCamera(); return c.cameras && c.cameras[0] || c; }
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  // Bộ phận đầu tiên tia chạm vào, bỏ qua vỏ trong suốt và khối nước
  const firstHit = () => ray.intersectObject(M.root, true).find(h => {
    const P = h.object.userData.part; if (!P || !seen(h.object)) return false; if (P.id === S.solo) return true;
    return !P.wet && !(S.shell === 'ghost' && !P.soft && (P.full.includes(h.object) || P.cut.includes(h.object)));
  });
  function tap(X, Y) {
    if (S.mode === 'xr' && !xrPlaced) return putDown();
    const b = view.getBoundingClientRect(), c = viewCam(), o = new V3().setFromMatrixPosition(c.matrixWorld), inv = c.projectionMatrix.clone().invert();
    const d = new V3((X - b.left) / b.width * 2 - 1, 1 - (Y - b.top) / b.height * 2, .5).applyMatrix4(inv).applyMatrix4(c.matrixWorld).sub(o).normalize(); ray.set(o, d);
    const hit = firstHit(), id = hit ? hit.object.userData.part.id : null; if (S.game) answer(id); else if (!S.solo) { S.loop = null; select(id === S.sel ? null : id); }
  }

  // ---------- Chế độ AR ----------
  function setMode(m) {
    S.mode = m; const c = document.body.classList; c.toggle('ar', m !== '3d'); c.toggle('cam', m === 'card'); c.toggle('xr', m === 'xr'); c.remove('open'); $('panelBtn').setAttribute('aria-expanded', false);
    $('arBtn').textContent = m === '3d' ? 'Xem AR' : 'Thoát AR'; $('panelBtn').hidden = $('sizeBox').hidden = m === '3d'; place.yaw = m === 'card' ? -.6 : 0; place.size = 1; $('size').value = 1; cam.zoom = 1;
    if (m === '3d') { ARKit.stopCam(); root.visible = true; if (!S.game) hint(''); }
    showCard(); resize();
  }
  function fail(t) { $('arErr').textContent = t; if (!$('arDlg').open) $('arDlg').showModal(); }
  $('arBtn').onclick = () => { if (S.mode === 'xr') return xr && xr.end(); if (S.mode === 'card') return setMode('3d'); $('arErr').textContent = ''; $('arDlg').showModal(); };
  $('arClose').onclick = () => $('arDlg').close();
  $('goCam').onclick = async () => {
    $('goCam').disabled = true;
    try { await ARKit.startCam($('cam')); $('arDlg').close(); setMode('card'); hint('Hướng camera vào thẻ AR. Chưa có thẻ thì kéo để xoay mô hình.', 6000); } catch (e) { ARKit.stopCam(); fail(e.message); }
    $('goCam').disabled = false;
  };
  $('goXR').onclick = async () => {
    $('goXR').disabled = true; $('arDlg').close(); xrPlaced = false;
    try {
      xr = await ARKit.startXR(renderer, scene, () => { xr = null; setMode('3d'); }); setMode('xr'); root.visible = false;
      xr.ses.addEventListener('select', () => { if (xr && !xr.overlay && !xrPlaced) putDown(); });
    } catch (e) { xr = null; setMode('3d'); fail('Không mở được AR đặt bàn trên thiết bị này. Hãy dùng camera và thẻ AR.'); }
    $('goXR').disabled = false;
  };
  function putDown() {
    const p = xr && xr.spot(); if (!p) return; const c = new V3().setFromMatrixPosition(viewCam().matrixWorld);
    root.position.copy(p); place.base = Math.atan2(c.x - p.x, c.z - p.z) - .5; place.yaw = 0; xrPlaced = true; root.visible = true; S.game ? hint(ask()) : hint('Chạm vào từng bộ phận để xem tên. Kéo để xoay, chụm để đổi cỡ.', 5000);
  }
  ARKit.xrOK().then(ok => { $('xrOpt').hidden = !ok; if (ok) $('goCam').classList.remove('main'); });

  // ---------- Nút bấm ----------
  $('kinds').replaceChildren(...Object.keys(D).map(k => { const b = el('button', { textContent: D[k].name }); b.dataset.k = k; b.onclick = () => setKind(k); return b; }));
  $('bars').replaceChildren(...DATA.barriers.map(([k, id, t, d]) => { const b = el('button', {}, el('span', {}, el('b', { textContent: t }), d)); b.dataset.id = k + id; b.onclick = () => { if (S.kind !== k) setKind(k); select(id, true); }; return el('li', {}, b); }));
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  document.querySelector('.chips').replaceChildren(...[['primary', 'primary', C.hot, C.cold, 'Vòng sơ cấp: nước nóng, nước nguội'], ['secondary', 'steam', C.steam, C.feed, 'Vòng thứ cấp: hơi, nước ngưng'], ['cooling', 'cooling', C.warm, C.cool, 'Vòng làm mát: nước ấm, nước mát'], ['grid', 'grid', C.elec, C.elec, 'Điện năng ra lưới']].map(([l, id, a, b, t]) => {
    const i = el('i'), q = el('button', {}, i, t); i.style.background = `linear-gradient(90deg,${hex(a)} 50%,${hex(b)} 50%)`; q.dataset.l = l; q.onclick = () => { S.loop = S.loop === l ? null : l; S.ex = $('ex').value = 0; select(S.loop ? id : null, true); }; return q;
  }));
  all('#tabs button').forEach(b => { b.onclick = () => setTab(b.dataset.t); });
  all('#shell button').forEach(b => { b.onclick = () => { S.shell = b.dataset.s; applyShell(); applyVis(); }; });
  $('ex').oninput = e => { const v = +e.target.value; if (M.timeline) { S.tl = Math.min(v, .999); S.run = false; playTxt(); } else S.ex = v; };
  $('size').oninput = e => { const k = +e.target.value; if (anchored()) place.size = k; else cam.zoom = clamp(1 / k, .3, 2.2); };
  $('rod').oninput = e => { R.x = e.target.value / 100; if (!S.run) { S.run = true; playTxt(); } };
  all('#kSeg button').forEach(b => { b.onclick = () => setK(+b.dataset.k, true); }); $('k').oninput = e => setK(+e.target.value); $('fire').onclick = fire;
  $('scram').onclick = () => { $('rod').value = 0; $('rod').oninput({ target: $('rod') }); hint('Thanh điều khiển rơi xuống, phân hạch dừng. Nhiên liệu vẫn còn nhiệt dư.', 6000); };
  $('full').onclick = () => { $('rod').value = 100; $('rod').oninput({ target: $('rod') }); };
  const playTxt = () => { $('play').textContent = S.run ? 'Tạm dừng' : 'Chạy'; }; $('play').onclick = () => { S.run = !S.run; playTxt(); };
  $('names').onclick = () => { S.names = !S.names; $('names').setAttribute('aria-pressed', S.names); };
  $('reset').onclick = () => {
    S.hidden.clear(); ticks(); S.solo = S.loop = null; S.ex = 0; $('ex').value = 0; S.shell = 'cut'; select(null); Object.assign(cam, HOME, VIEW[S.kind]); place.yaw = S.mode === 'card' ? -.6 : 0; place.size = 1; $('size').value = 1; if (M.timeline) S.tl = 0; if (M.chain) M.fire();
    if (S.mode === 'xr') { xrPlaced = false; root.visible = false; }
  };
  $('showAll').onclick = () => { S.hidden.clear(); ticks(); S.solo = null; if (S.shell === 'off') S.shell = 'cut'; applyShell(); applyVis(); showCard(); };
  $('cardX').onclick = () => { S.solo = S.loop = null; select(null); };
  $('solo').onclick = () => { S.solo = S.solo ? null : S.sel; Object.assign(cam, { px: 0, py: 0, zoom: 1 }); applyShell(); applyVis(); highlight(); showCard(); };
  $('hide').onclick = () => { S.hidden.add(S.sel); S.solo = null; ticks(); select(null); };
  $('detail').onclick = () => { const k = info(S.sel)[2]; setKind(k); };
  $('panelBtn').onclick = () => { const o = document.body.classList.toggle('open'); $('panelBtn').setAttribute('aria-expanded', o); };

  // ---------- Nhãn tên ----------
  let probe = 0; const tmp = new V3(), eye = new V3(), lab = new Map(), NS = 'http://www.w3.org/2000/svg';
  const spot = P => tmp.copy(P.anchor).add(P.obj.position).sub(P.home);
  const drop = l => { l.b.remove(); l.ln.remove(); l.c.remove(); };
  function labels() {
    const boxE = $('labels'), svg = $('lines');
    if (!S.names || !root.visible || S.game) { if (lab.size) { boxE.replaceChildren(); svg.replaceChildren(); lab.clear(); } return; }
    const W = view.clientWidth, H = view.clientHeight, c = viewCam(), vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, new THREE.Matrix4().copy(c.matrixWorld).invert()), L = [], live = new Set();
    // Mỗi khung hình kiểm tra hai bộ phận xem có bị che khuất không
    for (let i = 0; i < 2; i++) {
      const P = M.parts[probe++ % M.parts.length]; if (!P.obj.visible) continue; spot(P).applyMatrix4(M.root.matrixWorld); eye.setFromMatrixPosition(c.matrixWorld);
      const d = tmp.distanceTo(eye), k = root.scale.x; ray.set(eye, tmp.clone().sub(eye).normalize()); const h = firstHit(); P.covered = !!h && h.object.userData.part !== P && h.distance < d - .03 * k;
    }
    for (const P of M.parts) {
      if (!P.obj.visible || P.mute || (P.covered && P.id !== S.sel) || (P.only && S.shell === 'off')) continue; spot(P).applyMatrix4(M.root.matrixWorld).applyMatrix4(vp); if (tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > 1) continue;
      let l = lab.get(P.id);
      const name = P.alias || info(P.id)[0].replace(/ \(.*|:.*/, '');
      if (!l || l.P !== P || l.name !== name) {
        if (l) drop(l);
        const b = el('button', { textContent: name }); b.onclick = () => select(P.id); l = { P, name, b, ln: document.createElementNS(NS, 'line'), c: document.createElementNS(NS, 'circle') }; l.c.setAttribute('r', 4); boxE.append(b); svg.append(l.ln, l.c); l.w = b.offsetWidth; l.h = b.offsetHeight; lab.set(P.id, l);
      }
      l.x = (tmp.x + 1) / 2 * W; l.y = (1 - tmp.y) / 2 * H; l.b.className = P.id === S.sel ? 'on' : ''; live.add(P.id); L.push(l);
    }
    const top = !$('card').hidden ? $('card').offsetTop + $('card').offsetHeight + 8 : $('hint').hidden && !M.chain ? 12 : 64, bot = H - $('bar').offsetHeight - 24, room = Math.max(1, Math.floor((bot - top) / 30));
    L.sort((a, b) => a.x - b.x); const Rt = L.splice(Math.ceil(L.length / 2)); for (const A of [L, Rt]) while (A.length > room) { const i = A.findIndex(l => l.P.id !== S.sel); live.delete(A[i].P.id); A.splice(i, 1); }
    for (const [k, l] of lab) if (!live.has(k)) { drop(l); lab.delete(k); }
    for (const [side, A] of [[0, L], [1, Rt]]) {
      A.sort((a, b) => a.y - b.y); let y = top; for (const l of A) { l.t = Math.max(y, l.y - l.h / 2); y = l.t + l.h + 5; } y = bot; for (const l of [...A].reverse()) { l.t = Math.min(l.t, y - l.h); y = l.t - 5; }
      for (const l of A) { const X = side ? W - l.w - 10 : 10, e = side ? X : X + l.w; l.b.style.transform = `translate(${X}px,${l.t}px)`; for (const [k, v] of [['x1', e], ['y1', l.t + l.h / 2], ['x2', l.x], ['y2', l.y]]) l.ln.setAttribute(k, v); l.c.setAttribute('cx', l.x); l.c.setAttribute('cy', l.y); }
    }
  }

  // ---------- Vòng lặp ----------
  function resize() { if (renderer.xr.isPresenting) return; const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; }
  new ResizeObserver(resize).observe(view);
  const ease = t => t * t * (3 - 2 * t), q1 = new THREE.Quaternion(), UP = new V3(0, 1, 0), aimAt = new V3(), m4 = new THREE.Matrix4(), cardP = { pos: new V3(), quat: new THREE.Quaternion(), ok: false }; let last = 0, hT = 0, nT = 0;
  function reframe(dt) {                                         // đưa phần cần xem về cỡ chuẩn, chuyển mượt
    const b = new THREE.Box3(), t = ease(S.ex); if (M.fit && !S.solo) b.copy(M.fit); else for (const P of S.solo ? [part(S.solo)] : M.parts) b.union(P.box.clone().translate(P.ex.clone().multiplyScalar(t)));
    if (!S.solo && M.base) b.min.y = Math.min(b.min.y, -M.base); const c = b.getCenter(new V3()), h = b.getSize(new V3()).multiplyScalar(.5), k = fit.ok ? 1 - Math.exp(-dt * 7) : 1; fit.c.lerp(c, k); fit.h.lerp(h, k); fit.ok = true;
    const s = 1 / Math.max(Math.hypot(fit.h.x, fit.h.z), fit.h.y); fit.n.copy(fit.h).multiplyScalar(s); inner.scale.setScalar(s); inner.position.set(-fit.c.x * s, (fit.h.y - fit.c.y) * s, -fit.c.z * s); shade.scale.set(fit.n.x * 1.5, 1, fit.n.z * 1.7); shade.visible = !M.timeline && S.exNow < .02;
  }
  function freeCam(fov) {
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); camera.fov = fov;
    const n = fit.n, k = Math.tan(fov * Math.PI / 360), a = camera.aspect, H = view.clientHeight, small = view.clientWidth < 700 && !$('card').hidden, bar = Math.min(.45, $('bar').offsetHeight / H), top = small ? Math.min(.5, ($('card').offsetHeight + 12) / H) : 0, cy = Math.abs(Math.cos(cam.yaw)), sy = Math.abs(Math.sin(cam.yaw)), cp = Math.cos(cam.pitch), sp = Math.abs(Math.sin(cam.pitch));
    const w = n.x * cy + n.z * sy, dp = n.x * sy + n.z * cy, hh = n.y * cp + dp * sp, d = (Math.max(hh / (k * Math.max(.25, 1 - bar - top)), w / (k * a)) * 1.06 + dp * .75) * cam.zoom;
    aimAt.set(cam.px * Math.cos(cam.yaw), n.y + cam.py, -cam.px * Math.sin(cam.yaw)); camera.position.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(d).add(aimAt); camera.lookAt(aimAt);
    camera.setViewOffset(1000 * a, 1000, 0, 500 * (bar - top), 1000 * a, 1000);   // dồn mô hình lên phía trên thanh công cụ
  }
  function animate(dt, now) {
    if (S.run) {
      for (let i = 0; i < 4; i++) R.step(dt / 4); rpm += ((R.elec > 5 ? 1 : 0) - rpm) * dt * .5; theta += 2.4 * rpm * dt;   // máy phát hòa lưới quay đều, chỉ dừng khi hết hơi
      if (now - hT > 250) { hT = now; hist.push([R.heat, R.elec / 1000]); if (hist.length > 240) hist.shift(); }
      const v = { primary: 1, secondary: .06 + .94 * R.heat, cooling: .3 + .7 * R.heat, grid: R.elec / 1000 };
      for (const f of M.flows) f.u = (f.u + f.speed * v[f.loop] * dt) % 1;
      if (M.timeline) { S.tl = (S.tl + dt / 9) % 1; $('ex').value = S.tl; }
      if (M.puffs) for (const p of M.puffs) p.userData.f = (p.userData.f + dt * .11) % 1;
    }
    for (const f of M.flows) if (f.im.visible) { for (let i = 0; i < f.n; i++) { const k = Math.round((f.u + i / f.n) % 1 * f.K); f.im.setMatrixAt(i, m4.makeTranslation(f.pos[k].x, f.pos[k].y, f.pos[k].z)); f.im.setColorAt(i, f.cs[k]); } f.im.instanceMatrix.needsUpdate = f.im.instanceColor.needsUpdate = true; if (f.loop === 'grid') f.im.visible = R.elec > 5; }
    else if (f.loop === 'grid' && R.elec > 5 && !S.solo && S.exNow < .02 && (!S.loop || S.loop === 'grid')) f.im.visible = true;
    if (M.puffs) for (const p of M.puffs) { const f = p.userData.f, s = .9 + f * 1.7; p.position.set(Math.sin(f * 9 + p.id) * .18 + f * f * .7, 4 + f * 2.1, Math.cos(f * 7 + p.id) * .18); p.scale.set(s, s, 1); p.material.opacity = Math.min(1, f * 5) * (1 - f) * .95 * clamp(R.heat * 1.1, 0, 1); }
    for (const g of M.spins) g.rotation.x = theta;
    if (M.rods) M.rods.g.position.y += (-M.rods.travel * (1 - R.x) - M.rods.g.position.y) * (1 - Math.exp(-dt * 5));
    for (const m of M.glow) { const P = M.parts.find(q => q.mats.includes(m)); if (P.id !== S.sel || S.solo) m.emissiveIntensity = .04 + .75 * R.heat; }
    if (M.chain) { M.step(dt, now, S.run); const H = M.chain, s = H.state + H.gen + (H.gen ? '' : H.total); if (s !== kSeen) { kSeen = s; kPanel(); } }
    if (M.update) { M.update(S.tl, now); for (const m of M.live) if (S.sel !== 'boron') m.emissiveIntensity = m.userData.live; }
  }
  function tick(now, frame) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const was = S.exNow > .02; S.exNow += (S.ex - S.exNow) * (1 - Math.exp(-dt * 9)); if (Math.abs(S.ex - S.exNow) < .002) S.exNow = S.ex; if (was !== S.exNow > .02) applyVis();
    const t = ease(S.exNow); for (const P of M.parts) P.obj.position.copy(P.ex).multiplyScalar(t).add(P.home);
    animate(dt, now); reframe(dt);
    if (S.mode === 'xr') {
      if (xr && frame) { const f = xr.frame(frame, xrPlaced); if (!xrPlaced) { const h = f ? 'Chạm vào mặt bàn để đặt mô hình.' : 'Đưa điện thoại quét chậm quanh mặt bàn.'; if ($('hint').textContent !== h) hint(h); } }
      root.quaternion.setFromAxisAngle(UP, place.base + place.yaw); root.scale.setScalar(.36 * place.size);
    } else if (S.mode === 'card') {
      const q = ARKit.track(now), f = ARKit.fovY(view.clientWidth, view.clientHeight);
      if (q) { if (!cardP.ok) { cardP.pos.copy(q.pos); cardP.quat.copy(q.quat); cardP.ok = true; } else { const k = clamp(cardP.pos.distanceTo(q.pos) * 4 + .25, .25, 1); cardP.pos.lerp(q.pos, k); cardP.quat.slerp(q.quat, k); } }
      if (now - ARKit.cam.seen < 1200) {
        camera.clearViewOffset(); camera.fov = f; camera.position.set(0, 0, 0); camera.quaternion.identity(); camera.updateProjectionMatrix();
        root.position.copy(cardP.pos); root.quaternion.copy(cardP.quat).multiply(q1.setFromAxisAngle(UP, place.yaw)); root.scale.setScalar(1.15 * place.size);
      } else { cardP.ok = false; freeCam(f); }
    } else freeCam(34);
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(); renderer.render(scene, camera); labels();
    if (S.tab === 'run' && !$('ctl').hidden) { plot(); if (now - nT > 200) { nT = now; numbers(); } }
  }
  const h0 = location.hash.slice(1); setKind(D[h0] ? h0 : 'plant'); if (h0 !== 'chain') setTab('build'); numbers(); playTxt(); resize(); renderer.setAnimationLoop(tick);
  window.APP = { S, R, cam, place, get M() { return M; }, select, setKind, setMode, setTab, tick, camera, root, tap, spot, viewCam };
})();
