// 로우폴리 3D 책장(12/15 UX 회의 012·사용자 "둘 섞기"): 배경은 실제 방 사진 한 장(assets/scene/shelf.jpg),
// 그 선반 위에 코드로 만든 각진 책만 3D로 세운다. 규칙: 플랫 셰이딩, 면 적게, 창가 쪽(오른쪽 위) 햇빛 1개 + 크림 주변광,
// 가만히 있다가 손가락으로 건드릴 때만 움직이고(꺼내서 돌려 보기), 멈추면 그리기도 멈춘다. WebGL이 없으면 null → 예전 CSS 책장.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = [0x1F4D3B, 0x3A3732, 0x6E5F49];
const CREAM = '#F3EEE0';
// 사진(750×1334) 속 선반: 벽에 닿은 줄 조금 앞. y = PL.y - PL.k * (x - PL.x)  (사진 px)
const IMG_W = 750, PL = { x: 150, y: 958, k: .155 }, AREA = [150, 530];
const ZOOM = 1.25, IX0 = 40;   // 사진을 1.25배로 키워 왼쪽 40px부터 보인다(왼쪽 컵·오른쪽 책은 가장자리에 걸치게)
const HV = [1, .93, 1.04, .96, .9, 1.01];

async function fontReady() { try { await Promise.race([document.fonts.load('700 15px Hahmlet'), new Promise((r) => setTimeout(r, 1200))]); } catch { /* 글꼴 못 받아도 기본 글꼴로 */ } }

function canvasTex(THREE, w, h, draw) {
  const R = 3, c = document.createElement('canvas'); c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const g = c.getContext('2d'); g.scale(R, R); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function mountShelf3D(stage, { books, sample, month, onOpen, onNew }) {
  let THREE;
  try {
    THREE = await import('three');
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('webgl');
  } catch { return null; }
  await fontReady();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = 's3d__cv'; cv.setAttribute('aria-hidden', 'true');
  const hits = document.createElement('div'); hits.className = 's3d__hits';
  stage.append(cv, hits);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xF6EBD8, 1.7));
  const sun = new THREE.DirectionalLight(0xFFE7C2, 2.1); sun.position.set(5, 4, 6); scene.add(sun);   // 사진의 창은 오른쪽
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 5000);
  let W = 0, H = 0, items = [], raf = 0, last = 0, alive = true;

  const lambert = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const groundMat = new THREE.MeshBasicMaterial({ color: 0x2A1E10, transparent: true, opacity: .22, depthWrite: false });

  function makeBook(b, i, t, h, k) {
    const d = h * .62, sd = t * .3, c = Math.max(1.6, 2.2 * k), col = COLORS[i % 3];
    const pivot = new THREE.Group(), inner = new THREE.Group(); inner.position.z = d / 2; pivot.add(inner);
    // 책등: 앞으로 각진 6각 단면을 위로 민 기둥(면 3개가 앞을 본다)
    const sh = new THREE.Shape([[-t / 2, sd], [-t / 2, sd * .35], [-t * .3, 0], [t * .3, 0], [t / 2, sd * .35], [t / 2, sd]].map(([x, y]) => new THREE.Vector2(x, y)));
    const spine = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), lambert(col));
    spine.rotation.x = -Math.PI / 2; inner.add(spine);
    // 표지 두 장 + 종이 덩어리(위에서 보면 크림색 종이가 보인다)
    const bd = d - sd;
    for (const sx of [-1, 1]) { const cov = new THREE.Mesh(new THREE.BoxGeometry(c, h, bd), lambert(col)); cov.position.set(sx * (t / 2 - c / 2), h / 2, -sd - bd / 2); inner.add(cov); }
    const pages = new THREE.Mesh(new THREE.BoxGeometry(t - 2 * c, h - 5 * k, bd - 3 * k), lambert(0xEFE7D6)); pages.position.set(0, h / 2, -sd - bd / 2 - 1.5 * k); inner.add(pages);
    // 책등 글씨(세로) — 가운데 앞면에 붙인 얇은 판
    const lw = t * .6 - 2, lh = h - 14 * k;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(THREE, lw, lh, (g, w, hh) => {
      g.fillStyle = 'rgba(243,238,224,.55)'; g.fillRect(2, 8 * k, w - 4, 2); g.fillStyle = 'rgba(243,238,224,.3)'; g.fillRect(2, 13 * k, w - 4, 1.5);
      const fs = Math.min(15 * k, w * .66), step = fs * 1.12, chars = [...b.name.trim()], room = Math.floor((hh - 24 * k - 34 * k) / step);
      const shown = chars.length > room ? [...chars.slice(0, Math.max(1, room - 1)), '…'] : chars;
      g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `700 ${fs}px Hahmlet, serif`;
      shown.forEach((ch, n) => g.fillText(ch, w / 2, 24 * k + n * step));
      g.font = `500 ${Math.min(9.5 * k, w * .42)}px Hahmlet, serif`; g.fillStyle = 'rgba(243,238,224,.82)';
      g.fillText(`${b.cells}칸`, w / 2, hh - 22 * k); g.fillText(`${i + 1}권`, w / 2, hh - 10 * k);
    }) }));
    label.position.set(0, h / 2 - 2 * k, .4); inner.add(label);
    // 앞표지(오른쪽 면): 돌려 보면 보이는 이름 띠
    const cw = bd * .72, ch = h * .42;
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(THREE, cw, ch, (g, w, hh) => {
      g.fillStyle = '#F3EEE0'; g.fillRect(0, 0, w, hh);
      g.fillStyle = '#23211E'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `500 ${7 * k}px Hahmlet, serif`; g.fillText('교환일기문고', w / 2, 10 * k);
      let fz = 13 * k; do { g.font = `700 ${fz}px Hahmlet, serif`; fz -= .5; } while (g.measureText(b.name).width > w - 10 * k && fz > 7); g.fillText(b.name, w / 2, hh / 2 + 2 * k);
      g.font = `500 ${7 * k}px Hahmlet, serif`; g.fillText('정가 0원', w / 2, hh - 9 * k);
    }) }));
    cover.rotation.y = Math.PI / 2; cover.position.set(t / 2 + .5, h * .6, -sd - bd / 2); inner.add(cover);
    // 책갈피 리본: 종이 사이에서 위로 삐죽, 숫자 = 온 책갈피 수
    if (b.pending) {
      const rw = 11 * k, rh = 34 * k;
      const rib = new THREE.Mesh(new THREE.PlaneGeometry(rw, rh), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(THREE, rw, rh, (g, w, hh) => {
        g.fillStyle = '#B8372F'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, 5 * k); g.lineTo(w, 0); g.lineTo(w, hh); g.lineTo(0, hh); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${8.5 * k}px Hahmlet, serif`; g.fillText(String(Math.min(b.pending, 99)), w / 2, 14 * k);
      }) }));
      rib.position.set(t * .16, h + rh / 2 - 9 * k, -sd - 2); rib.rotation.z = -.07; inner.add(rib);
    }
    // 그림자: 선반 위 접지 그림자 + 벽에 왼쪽으로 기운 옅은 그림자(햇빛이 오른쪽 위)
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(t + 8 * k, d * .9), groundMat); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, .3, -d / 2);
    // 벽 그림자: 흐린 평행사변형 한 장(오른쪽 위 햇빛이라 위가 왼쪽으로 기운다)
    const wk = h * .2, pad = 14 * k, sw = t + wk + pad * 2, shh = h + pad;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(sw, shh), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(THREE, sw, shh, (g, w, hh) => {
      g.filter = `blur(${5 * k}px)`; const gr = g.createLinearGradient(0, hh, 0, 0); gr.addColorStop(0, 'rgba(58,42,20,.26)'); gr.addColorStop(1, 'rgba(58,42,20,0)'); g.fillStyle = gr;
      const x0 = pad + wk, by = hh - 2; g.beginPath(); g.moveTo(x0, by); g.lineTo(x0 + t, by); g.lineTo(x0 + t - wk, pad); g.lineTo(x0 - wk, pad); g.closePath(); g.fill();
    }) }));
    wall.position.set(-wk / 2, shh / 2 - 2, -d - 3);
    const fixed = new THREE.Group(); fixed.add(gnd, wall);
    return { pivot, fixed, d, h, t };
  }

  function makeSlot(t, h) {
    const d = h * .62, geo = new THREE.BoxGeometry(t, h, d);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: 0x8C826F, dashSize: 5, gapSize: 4, transparent: true, opacity: .8 }));
    lines.computeLineDistances(); lines.position.set(0, h / 2, -d / 2);
    const g = new THREE.Group(); g.add(lines); return g;
  }

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    const k = W / 375, S = ZOOM * W / IMG_W, ox = -IX0 * S;
    const plankAt = (ix) => PL.y - PL.k * (ix - PL.x);
    const oy = Math.round(H * .8 - plankAt((AREA[0] + AREA[1]) / 2) * S);
    stage.style.backgroundSize = `${Math.round(IMG_W * S)}px auto`;
    stage.style.backgroundPosition = `${Math.round(ox)}px ${oy}px`;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.set(0, 0, (H / 2) / Math.tan(THREE.MathUtils.degToRad(11))); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    for (const it of items) { scene.remove(it.pivot, it.fixed); }
    items = []; hits.replaceChildren();
    const n = books.length + (sample ? 0 : 1), gap = 9 * k;
    let a0 = AREA[0] * S + ox, a1 = AREA[1] * S + ox;
    let t = Math.min(44 * k, (a1 - a0) / n - gap);
    if (t < 28 * k) { t = 28 * k; const need = n * (t + gap); a0 = Math.max(8, (W - need) / 2); a1 = a0 + need; }
    const total = n * t + (n - 1) * gap; let x = a0 + ((a1 - a0) - total) / 2 + t / 2;
    const place = (obj, px) => { const py = plankAt((px - ox) / S) * S + oy; obj.position.x = px - W / 2; obj.position.y = H / 2 - py; return py; };
    books.forEach((b, i) => {
      const h = 186 * k * HV[i % HV.length], bk = makeBook(b, i, t, h, k);
      const py = place(bk.pivot, x); bk.fixed.position.copy(bk.pivot.position); bk.pivot.position.z = -bk.d / 2;
      scene.add(bk.fixed, bk.pivot);
      const it = { ...bk, b, base: bk.pivot.position.clone(), v: { ry: [0, 0], pz: [0, 0], ly: [0, 0] }, tg: { ry: 0, pz: 0, ly: 0 } };
      items.push(it);
      const btn = document.createElement('button');
      btn.className = 's3d__hit'; btn.setAttribute('aria-label', `${b.name} 다이어리 열기${b.pending ? ` · 책갈피 ${b.pending}장` : ''}`);
      Object.assign(btn.style, { left: `${x - t / 2}px`, top: `${py - h - 28 * k}px`, width: `${t}px`, height: `${h + 28 * k}px` });
      bindHand(btn, it); hits.append(btn);
      x += t + gap;
    });
    if (!sample) {
      const h = 160 * k, s = makeSlot(t, h), py = place(s, x); scene.add(s); items.push({ pivot: s, fixed: new THREE.Group(), slot: true, v: {}, tg: {} });
      const btn = document.createElement('button'); btn.className = 's3d__hit s3d__slot'; btn.setAttribute('aria-label', '새 다이어리 만들기');
      btn.innerHTML = '<b>+</b><span>새<br>다이어리</span>';
      Object.assign(btn.style, { left: `${x - t / 2}px`, top: `${py - h}px`, width: `${t}px`, height: `${h}px` });
      btn.addEventListener('click', onNew); hits.append(btn);
    }
    draw();
  }

  // 손맛 하나: 책을 옆으로 끌면 선반에서 앞으로 미끄러져 나오며 ±28도 돌아가 표지가 보이고, 놓으면 0.25초 탄성으로 제자리.
  // 짧게 누르면 앞으로 훅 당겨진 뒤(0.2초) 그 책의 요일 면으로.
  const MAXR = THREE.MathUtils.degToRad(28);
  function bindHand(btn, it) {
    let x0 = 0, drag = false, down = false, eat = false;
    btn.addEventListener('pointerdown', (e) => { down = true; drag = false; x0 = e.clientX; try { btn.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ } });
    btn.addEventListener('pointermove', (e) => {
      if (!down) { if (e.pointerType === 'mouse') { it.tg.ly = 6 * (W / 375); kick(); } return; }
      const dx = e.clientX - x0;
      if (!drag && Math.abs(dx) > 6) drag = true;
      if (drag) { it.tg.ry = Math.max(-MAXR, Math.min(MAXR, -dx * .011)); it.tg.pz = Math.min(1, Math.abs(dx) / 40) * .32 * it.d; kick(); }
    });
    const up = () => { if (!down) return; down = false; if (drag) { eat = true; it.tg.ry = 0; it.tg.pz = 0; kick(); } };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', () => { if (!down) { it.tg.ly = 0; kick(); } });
    btn.addEventListener('click', () => {
      if (eat) { eat = false; return; }
      if (reduced()) { onOpen(it.b); return; }
      it.tg.pz = .45 * it.d; it.tg.ry = -.14; it.tg.ly = 4 * (W / 375); kick();
      setTimeout(() => alive && onOpen(it.b), 200);
    });
  }

  function step(now) {
    raf = 0; if (!alive) return;
    const dt = Math.min(.034, (now - (last || now)) / 1000 || .016); last = now;
    let moving = false;
    for (const it of items) {
      if (it.slot) continue;
      for (const key of ['ry', 'pz', 'ly']) {
        const s = it.v[key], tgt = it.tg[key];
        if (reduced()) { s[0] = tgt; s[1] = 0; continue; }
        s[1] += ((tgt - s[0]) * 260 - s[1] * 22) * dt; s[0] += s[1] * dt;   // 살짝 튀는 스프링(약 0.25초)
        if (Math.abs(tgt - s[0]) > .001 || Math.abs(s[1]) > .01) moving = true; else { s[0] = tgt; s[1] = 0; }
      }
      it.pivot.rotation.y = it.v.ry[0];
      it.pivot.position.z = it.base.z + it.v.pz[0];
      it.pivot.position.y = it.base.y + it.v.ly[0];
    }
    renderer.render(scene, camera);
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(step); }
  function draw() { renderer.render(scene, camera); }

  const ro = new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) layout(); });
  ro.observe(stage); layout();

  return {
    update(next) { books = next; layout(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.dispose(); } }); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); hits.remove(); },
  };
}
