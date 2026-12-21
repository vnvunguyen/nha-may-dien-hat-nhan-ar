/* Mô hình lò rút gọn để dạy học. Công suất tính theo tỉ lệ với định mức 3000 MW nhiệt, 1000 MW điện. */
(function () {
  const X0 = .3, DECAY = .065;                                   // X0: độ rút thanh vừa đủ tới hạn khi lò nguội; DECAY: phần nhiệt do sản phẩm phân hạch
  function reactor() {
    const R = {
      x: 1, fis: 1, d1: 1, d2: 1, k: 1, heat: 1,                 // x: độ rút thanh điều khiển (0 cắm hết, 1 rút hết)
      step(dt) {
        const rho = (R.x - X0) / (1 - X0) - R.fis;                // nước và nhiên liệu nóng lên làm phản ứng yếu bớt
        R.k = 1 + .02 * rho; R.fis = Math.max(1e-4, R.fis + R.fis * (rho > 0 ? 1.1 : 1.6) * rho * dt + (rho < 0 ? .9 * rho * R.fis * dt : 0));
        R.d1 += (R.fis - R.d1) * dt / 12; R.d2 += (R.fis - R.d2) * dt / 160;   // nhiệt dư giảm nhanh rồi chậm (thời gian đã rút ngắn)
        R.heat = (1 - DECAY) * R.fis + DECAY * (.4 * R.d1 + .6 * R.d2);
      },
      get elec() { return Math.max(0, (R.heat - .08) / .92) * 1000; }                      // MW; dưới 8% công suất không chạy tua bin
    }; return R;
  }
  const uPerDay = mw => mw * 1e6 * 86400 / (200e6 * 1.602e-19) / 6.022e23 * .235;          // kg U-235, 200 MeV mỗi phân hạch
  const coalPerDay = mw => mw * 1e6 * 86400 / 3e7 / 1000;                                  // tấn than 30 MJ/kg
  /* Phản ứng dây chuyền theo từng thế hệ. pos: vị trí các hạt nhân, rods: trục các thanh điều khiển [x, z].
     Mỗi phân hạch sinh 2 hoặc 3 nơtron (trung bình 2,43). Trong số đó, trung bình k nơtron gây phân hạch tiếp. */
  function chain(pos, rods, rnd = Math.random) {
    const REST = 3, H = {                                          // REST: sau 3 thế hệ, chỗ đã phân hạch được thay bằng hạt nhân mới
      k: 1, gen: 0, state: 'run', hist: [], total: 0, age: pos.map(() => -1), now: [], neutrons: [], lost: [0, 0],
      get ins() { return Math.max(0, Math.min(1, (2 - H.k) / 1.5)); },                       // độ cắm thanh điều khiển: k = 2 rút hết, k = 0,5 cắm hết
      start() { return H.k > 1.6 ? 1 : H.k > 1.02 ? 2 : H.k < .98 ? 24 : 8; },
      reset() {
        H.gen = 0; H.state = 'run'; H.hist = []; H.total = 0; H.lost = [0, 0]; H.age.fill(-1); H.now = []; H.neutrons = [];
        for (let i = 0, n = H.start(); i < n; i++) { const c = [-6.5, (rnd() - .5) * 1.5, (rnd() - .5) * 1.5], t = pick(n === 1 ? [-1, 0, 0] : [0, 0, 0], n < 3 ? .5 : 9); H.neutrons.push({ from: c, to: pos[t], kind: 0, t }); }
      },
      // Nơtron tới đích: các hạt nhân bị bắn trúng phân hạch, sinh lứa nơtron mới
      next() {
        if (H.state !== 'run') return; H.age.forEach((a, i) => { if (a >= 0) H.age[i] = a + 1 >= REST ? -1 : a + 1; });
        H.now = H.neutrons.filter(n => n.kind === 0).map(n => n.t); H.neutrons = []; for (const i of H.now) H.age[i] = 0;
        if (!H.now.length) { H.state = 'off'; return; }
        H.gen++; H.hist.push(H.now.length); H.total += H.now.length;
        const out = H.now.flatMap(i => Array(rnd() < .43 ? 3 : 2).fill(i)), want = Math.min(out.length, Math.floor(H.k * H.now.length + rnd())), room = H.age.filter(a => a < 0).length;
        if (want > room) { H.state = 'over'; return; }
        for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
        const taken = new Set(); out.forEach((i, n) => {
          const from = pos[i];
          if (n < want) { const t = pick(from, 1.3, taken); taken.add(t); H.neutrons.push({ from, to: pos[t], kind: 0, t }); }
          else if (rnd() < H.ins * .9) { const r = rods.slice().sort((a, b) => Math.hypot(a[0] - from[0], a[1] - from[2]) - Math.hypot(b[0] - from[0], b[1] - from[2]))[0]; H.lost[0]++; H.neutrons.push({ from, to: [r[0], 2.2 - rnd() * 4.2 * H.ins, r[1]], kind: 1 }); }
          else { const a = rnd() * 6.283, s = rnd() < .5 ? -1 : 1; H.lost[1]++; H.neutrons.push({ from, to: Math.abs(from[0]) > 2 ? [Math.sign(from[0]) * 5.2, from[1] + Math.sin(a), from[2] + Math.cos(a)] : [from[0] + Math.sin(a), from[1] + Math.cos(a) * .6, s * 3], kind: 2 }); }
        });
      }
    };
    function pick(p, spread, taken = new Set(H.neutrons.map(n => n.t))) { let b = -1, best = 1e9; pos.forEach((q, i) => { if (H.age[i] >= 0 || taken.has(i)) return; const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) + rnd() * spread; if (d < best) { best = d; b = i; } }); return b; }
    H.reset(); return H;
  }
  window.Physics = { reactor, chain, uPerDay, coalPerDay };
})();
