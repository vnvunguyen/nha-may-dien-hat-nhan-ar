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
  window.Physics = { reactor, uPerDay, coalPerDay };
})();
