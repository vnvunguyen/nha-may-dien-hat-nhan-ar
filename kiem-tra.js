/* Kiểm tra tự động, không cần trình duyệt: node kiem-tra.js */
const fail = []; const ok = (c, t) => { console.log((c ? 'ĐẠT   ' : 'LỖI   ') + t); if (!c) fail.push(t); };
global.window = global; global.self = global; global.document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() { } }), fillRect() { } }) }) };
console.warn = () => { };
const T = global.THREE = require('./lib/three.min.js'); require('./data.js'); require('./models.js'); require('./physics.js');

for (const k in DATA.models) {
  const M = Models[k](), d = DATA.models[k], ids = M.parts.map(p => p.id); let bad = 0, tri = 0;
  M.root.traverse(o => { if (!o.isMesh) return; const g = o.geometry; for (const v of g.attributes.position.array) if (!isFinite(v)) bad++; tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count || 1); });
  ok(!bad, `${k}: hình học hợp lệ (${ids.length} bộ phận, ${Math.round(tri / 1000)} nghìn tam giác)`);
  ok([...ids].sort() + '' === Object.keys(d.parts).sort() + '', `${k}: mọi bộ phận đều có lời giải thích`);
  ok(d.steps.every(s => ids.includes(s[0])), `${k}: các bước trỏ đúng bộ phận`);
  if (k === 'fuel') ok(M.count[0] === 264 && M.count[1] === 25, 'fuel: 264 thanh nhiên liệu, 24 ống dẫn và 1 ống đo');
  if (k === 'fission') {
    const c = new T.Color(), count = id => { const im = M.parts.find(p => p.id === id).obj.children[0]; let p = 0; for (let i = 0; i < im.count; i++) { im.getColorAt(i, c); if (c.r > c.b) p++; } return [p, im.count - p]; }, b = count('ba'), r = count('kr'), u = count('u2');
    ok(b + '' === '56,85' && r + '' === '36,56' && u + '' === '92,143', 'fission: đúng số prôtôn, nơtron của Ba-141, Kr-92, U-235');
    ok(b[0] + r[0] === u[0] && b[1] + r[1] + 3 === u[1] + 1, 'fission: bảo toàn điện tích và số khối');
  }
}
ok(DATA.barriers.every(b => DATA.models[b[0]].parts[b[1]]), 'An toàn: bốn lớp bảo vệ trỏ đúng bộ phận');
ok(DATA.quiz.every(q => q[1][q[2]] && new Set(q[1]).size === 4), 'Câu hỏi: đáp án hợp lệ, không trùng phương án');

const R = Physics.reactor(), go = (s, x) => { R.x = x; for (let i = 0; i < s * 20; i++) R.step(.05); };
go(200, 1); ok(Math.abs(R.heat - 1) < .01, 'Lò: rút hết thanh điều khiển thì đạt 100% công suất'); ok(Math.abs(R.k - 1) < .001, 'Lò: khi ổn định k = 1');
go(200, .6); ok(R.heat > .35 && R.heat < .65 && Math.abs(R.k - 1) < .001, 'Lò: hạ thanh thì ổn định ở công suất thấp hơn, k về 1');
go(200, 1); R.x = 0; R.step(.05); ok(R.k < 1, 'Dập lò: k < 1 ngay lập tức'); go(8, 0); ok(R.heat > .03 && R.heat < .1 && R.fis < .02, 'Dập lò: phân hạch gần tắt nhưng còn nhiệt dư vài phần trăm'); const h = R.heat; go(120, 0); ok(R.heat < h, 'Dập lò: nhiệt dư giảm dần');
go(400, 1); ok(Math.abs(R.heat - 1) < .02, 'Lò: khởi động lại được');
{
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, pos = []; for (let i = 0; i < 128; i++) pos.push([(i >> 4) * 1.1 - 3.85, (i >> 2 & 3) * .95 - 1.4, (i & 3) * 1.05 - 1.6]); const H = Physics.chain(pos, [[0, 0]], rnd), run = (k, n) => { H.k = k; H.reset(); for (let i = 0; i < n; i++) H.next(); return H; };
  run(1, 200); ok(H.state === 'run' && H.hist.length === 200 && H.hist.every(v => v === 8), 'Dây chuyền: k = 1 giữ 8 phân hạch suốt 200 thế hệ');
  run(2, 20); ok(H.hist.join() === '1,2,4,8,16,32,64' && H.state === 'over', 'Dây chuyền: k = 2 cho 1, 2, 4, 8, 16, 32, 64');
  let off = 0; for (let i = 0; i < 100; i++) { run(.8, 200); if (H.state === 'off') off++; } ok(off === 100, 'Dây chuyền: k = 0,8 luôn tắt');
  let a = 0, b = 0; for (const k of [.8, 1.5]) { a = b = 0; for (let i = 0; i < 400; i++) { run(k, 6); for (let j = 1; j < H.hist.length; j++) { a += H.hist[j]; b += H.hist[j - 1]; } } ok(Math.abs(a / b - k) < .03, `Dây chuyền: tỉ số trung bình đo được ${(a / b).toFixed(3)} với k = ${k}`); }
  run(1.5, 4); const t = H.neutrons.filter(n => n.kind === 0).map(n => n.t); ok(new Set(t).size === t.length && t.every(i => H.age[i] < 0), 'Dây chuyền: mỗi nơtron nhắm một hạt nhân còn nguyên, không trùng');
}
ok(Math.abs(Physics.uPerDay(3000) - 3.16) < .02, 'U-235 phân hạch mỗi ngày ở 3000 MW: ' + Physics.uPerDay(3000).toFixed(2) + ' kg'); ok(Math.abs(Physics.coalPerDay(3000) - 8640) < 5, 'Than tương đương: ' + Math.round(Physics.coalPerDay(3000)) + ' tấn');
console.log(fail.length ? `\n${fail.length} lỗi` : '\nTất cả đạt'); process.exit(fail.length ? 1 : 0);
