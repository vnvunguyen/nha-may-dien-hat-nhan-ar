/* AR: (1) camera + thẻ ArUco số 1 (dùng chung với các bài AR khác), (2) WebXR đặt lên mặt bàn. */
(function () {
  const ID = 1, SIZE = 800, FOCAL = .85;                       // FOCAL: tiêu cự ≈ 0,85 × cạnh dài khung hình
  const cam = { on: false, seen: -1e9, video: null, stream: null, frame: 0 };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let det = null;

  // Tư thế thẻ từ 4 góc ảnh (px, gốc trên trái): vị trí tính theo cạnh thẻ, trục y hướng ra khỏi mặt thẻ
  function pose(c, w, h, f) {
    const U = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]], A = [];
    c.forEach((p, i) => {
      const x = (p.x - w / 2) / f, y = -(p.y - h / 2) / f, [u, v] = U[i];
      A.push([u, v, 1, 0, 0, 0, -x * u, -x * v, x], [0, 0, 0, u, v, 1, -y * u, -y * v, y]);
    });
    for (let i = 0; i < 8; i++) {                              // khử Gauss–Jordan
      let k = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[k][i])) k = r;
      [A[i], A[k]] = [A[k], A[i]]; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (let r = 0; r < 8; r++) if (r !== i) { const m = A[r][i] / A[i][i]; for (let j = i; j < 9; j++) A[r][j] -= m * A[i][j]; }
    }
    const H = A.map((r, i) => r[8] / r[i]);
    const r1 = new THREE.Vector3(H[0], H[3], -H[6]), r2 = new THREE.Vector3(H[1], H[4], -H[7]), t = new THREE.Vector3(H[2], H[5], -1);
    t.multiplyScalar(2 / (r1.length() + r2.length()));
    r1.normalize(); const up = r1.clone().cross(r2).normalize(), z = r1.clone().cross(up).normalize();
    return { pos: t, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r1, up, z)) };
  }

  async function startCam(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Trình duyệt chỉ cho dùng camera khi trang mở qua https hoặc localhost.');
    cam.video = video;
    try { cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
    catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Camera đang bị chặn. Hãy cho phép camera ở thanh địa chỉ rồi thử lại.' : e.name === 'NotFoundError' ? 'Không tìm thấy camera trên thiết bị này.' : 'Không mở được camera. Có thể ứng dụng khác đang dùng nó.'); }
    video.srcObject = cam.stream; await video.play(); cam.on = true; cam.seen = -1e9;
    det = det || new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12', maxHammingDistance: 5 });
  }
  function stopCam() { cam.on = false; if (cam.stream) cam.stream.getTracks().forEach(t => t.stop()); if (cam.video) cam.video.srcObject = null; }
  function track(now) {
    const v = cam.video; if (!cam.on || v.readyState < 2 || !v.videoWidth || cam.frame++ % 2) return null;
    const k = SIZE / Math.max(v.videoWidth, v.videoHeight), w = cv.width = Math.round(v.videoWidth * k), h = cv.height = Math.round(v.videoHeight * k);
    cx.drawImage(v, 0, 0, w, h);
    const m = det.detect(cx.getImageData(0, 0, w, h)).find(m => m.id === ID); if (!m) return null;
    const p = pose(m.corners, w, h, FOCAL * SIZE); if (p) cam.seen = now; return p;
  }
  // Góc nhìn dọc của camera ảo để khớp video hiển thị kiểu "cover"
  function fovY(W, H) {
    const v = cam.video; if (!v || !v.videoWidth) return 50;
    const s = Math.max(W / v.videoWidth, H / v.videoHeight);
    return 2 * Math.atan(H / 2 / (FOCAL * Math.max(v.videoWidth, v.videoHeight) * s)) * 180 / Math.PI;
  }

  const xrOK = () => navigator.xr ? navigator.xr.isSessionSupported('immersive-ar').catch(() => false) : Promise.resolve(false);
  async function startXR(renderer, scene, onEnd) {
    const ses = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: document.body } });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.1, .12, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    ring.matrixAutoUpdate = false; ring.visible = false; scene.add(ring);
    ses.addEventListener('end', () => { scene.remove(ring); onEnd(); });
    try {
      renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(ses);
      const src = await ses.requestHitTestSource({ space: await ses.requestReferenceSpace('viewer') });
      return {
        ses, end: () => ses.end(), overlay: !!ses.domOverlayState, spot: () => ring.visible ? new THREE.Vector3().setFromMatrixPosition(ring.matrix) : null,
        frame(f, placed) {
          const hit = f.getHitTestResults(src)[0], p = hit && hit.getPose(renderer.xr.getReferenceSpace());
          ring.visible = !!p && !placed; if (p) ring.matrix.fromArray(p.transform.matrix); return !!p;
        }
      };
    } catch (e) { ses.end(); throw e; }
  }
  window.ARKit = { pose, startCam, stopCam, track, fovY, cam, xrOK, startXR, FOCAL };
})();
