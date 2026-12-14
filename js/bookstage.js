// 책장 가운데 무대(12/15 사용자 "배경이 너무 현실적" → Gemini 014 '소프트 스튜디오'): 실사 배경 없이 무광 바탕 위에
// 로우폴리 양장 다이어리 한 권을 크게 세우고, 옆 다이어리는 0.72배로 양옆에 걸친다. 손맛 하나: 옆으로 밀면 책들이 무게감 있게 미끄러져 돌고,
// 놓으면 가까운 책이 정면으로 탄성 있게 선다. 가운데 책을 누르면 열리고, 옆 책을 누르면 그 책이 앞으로 온다. 멈추면 그리기도 멈춘다.
// WebGL이 없으면 null → 화면이 CSS 표지로 대신 그린다.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const COVERS = ['#1E563F', '#3B3833', '#8A6A4A', '#2F4A66', '#7A3B3B'];
const CREAM = '#F6F2E8';
const REST = .3;   // 앞에 선 책의 기본 각도(라디안)

function tex(THREE, w, h, draw) {
  const R = Math.min(3, Math.max(2, devicePixelRatio || 2)), c = document.createElement('canvas');
  c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const g = c.getContext('2d'); g.scale(R, R); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export async function mountBookStage(stage, { books, sample, month, onOpen, onNew, onFocus, start = 0 }) {
  let THREE;
  try {
    THREE = await import('three');
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('webgl');
  } catch { return null; }
  try { await Promise.race([document.fonts.load('700 20px Pretendard'), new Promise((r) => setTimeout(r, 1200))]); } catch { /* 기본 글꼴로 */ }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.className = 'bs__cv'; cv.setAttribute('aria-hidden', 'true');
  const label = document.createElement('div'); label.className = 'bs__slot'; label.innerHTML = '<b>+</b><span>새 다이어리</span>';
  const hits = document.createElement('div'); hits.className = 'bs__hits';
  stage.append(cv, label, hits);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xE9E3D8, 1.35));
  const key = new THREE.DirectionalLight(0xFFFFFF, 1.9); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xFFF3E0, .5); rim.position.set(4, 2, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 8000);
  const lam = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const shadowTex = tex(THREE, 128, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(28,26,24,.22)'); gr.addColorStop(1, 'rgba(28,26,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

  let W = 0, H = 0, BW = 0, BH = 0, BT = 0, items = [], cur = Math.max(0, Math.min(start, books.length - 1)), vel = 0, target = cur, raf = 0, last = 0, alive = true, tilt = 0;
  const count = () => books.length + (sample ? 0 : 1);

  function makeBook(b, i) {
    const col = COVERS[i % COVERS.length], c = BT * .14, g = new THREE.Group();
    // 표지 두 장(살짝 더 크다) + 책등 + 종이 덩어리. 플랫 셰이딩으로 면이 보인다.
    const coverGeo = new THREE.BoxGeometry(BW, BH, c);
    const front = new THREE.Mesh(coverGeo, lam(col)); front.position.z = BT / 2 - c / 2; g.add(front);
    const back = new THREE.Mesh(coverGeo, lam(col)); back.position.z = -BT / 2 + c / 2; g.add(back);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(BT / 2, BT / 2, BH, 6, 1, false, Math.PI, Math.PI), lam(col)); spine.position.x = -BW / 2; g.add(spine);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(BW - BT * .2, BH - BT * .26, BT - 2 * c), lam(0xF3EDE0)); pages.position.x = BT * .04; g.add(pages);
    // 앞표지 그림: 이름 라벨·사람 수·달 칸 수
    const face = new THREE.Mesh(new THREE.PlaneGeometry(BW * .98, BH * .98), new THREE.MeshBasicMaterial({ transparent: true, map: tex(THREE, 260, 260 * BH / BW, (x, w, h) => {
      x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(14, 0, 2, h);   // 제본 홈
      x.fillStyle = CREAM; rr(x, 34, h * .2, w - 62, h * .34, 14); x.fill();
      x.fillStyle = '#1C1A18'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let fz = 30; do { x.font = `700 ${fz}px Pretendard, sans-serif`; fz -= 1; } while (x.measureText(b.name).width > w - 92 && fz > 14);
      x.fillText(b.name, 34 + (w - 62) / 2, h * .2 + h * .34 * .44);
      x.font = '500 15px Pretendard, sans-serif'; x.fillStyle = '#78736C';
      x.fillText(`${month}월 · ${b.cells}칸`, 34 + (w - 62) / 2, h * .2 + h * .34 * .74);
      x.fillStyle = 'rgba(246,242,232,.72)'; x.font = '600 14px Pretendard, sans-serif';
      x.fillText(`${(b.members || []).length || ''}${(b.members || []).length ? '명이 같이 써요' : '같이 쓰는 다이어리'}`, w / 2 + 7, h * .86);
    }) }));
    face.position.z = BT / 2 + .6; g.add(face);
    // 책갈피 리본: 위로 삐죽, 온 책갈피 수
    if (b.pending) {
      const rw = BW * .09, rh = BH * .2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, 1.5), lam(0xB8372F)); rib.position.set(BW * .26, BH / 2 + rh * .32, BT * .2); g.add(rib);
      const num = new THREE.Mesh(new THREE.PlaneGeometry(rw, rw), new THREE.MeshBasicMaterial({ transparent: true, map: tex(THREE, 40, 40, (x, w, h) => { x.fillStyle = '#fff'; x.font = '700 24px Pretendard, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.min(99, b.pending)), w / 2, h / 2 + 1); }) }));
      num.position.set(BW * .26, BH / 2 + rh * .46, BT * .2 + 1); g.add(num);
    }
    return g;
  }
  function makeSlot() {
    const g = new THREE.Group(), geo = new THREE.BoxGeometry(BW, BH, BT);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: 0xACA69E, dashSize: 7, gapSize: 6 }));
    lines.computeLineDistances(); g.add(lines);
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: .35, depthWrite: false })); g.add(fill);
    return g;
  }

  function build() {
    for (const it of items) { scene.remove(it.g, it.sh); it.g.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) { if (m.map && m.map !== shadowTex) m.map.dispose(); m.dispose(); } }); }
    items = []; hits.replaceChildren();
    books.forEach((b, i) => items.push({ g: makeBook(b, i), b }));
    if (!sample) items.push({ g: makeSlot(), slot: true });
    for (const it of items) {
      it.sh = new THREE.Mesh(new THREE.PlaneGeometry(BW * 1.5, BT * 3.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      it.sh.rotation.x = -Math.PI / 2; scene.add(it.g, it.sh);
    }
    // 화면 읽기·키보드용 단추(보이지 않음)
    items.forEach((it, i) => {
      const btn = document.createElement('button'); btn.className = 'bs__hit';
      btn.setAttribute('aria-label', it.slot ? '새 다이어리 만들기' : `${it.b.name} 다이어리${it.b.pending ? ` · 책갈피 ${it.b.pending}장` : ''}`);
      btn.addEventListener('click', () => tap(i)); hits.append(btn);
    });
  }

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    const bw = Math.min(W * .6, (H - 110) * .84 / 1.36);   // 아래 제목 자리를 빼고 높이에 맞춘다
    BW = bw; BH = bw * 1.36; BT = bw * .2;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const d = (H / 2) / Math.tan(THREE.MathUtils.degToRad(13));
    camera.position.set(0, BH * .16, d); camera.lookAt(0, -BH * .02, 0); camera.updateProjectionMatrix();
    build(); place(); draw();
  }

  const spacing = () => BW * .98;
  function place() {
    const cy = Math.max(-H / 2 + 92 + BH / 2, 6);   // 제목 위 공간 가운데(책이 작으면 제목 쪽으로 붙인다)
    items.forEach((it, i) => {
      const r = i - cur, a = Math.min(1, Math.abs(r)), s = 1 - .28 * a;
      it.g.scale.setScalar(s);
      it.g.position.set(r * spacing() * (Math.abs(r) > 1 ? .92 : 1), cy + (BH * (1 - s)) / -2 + 0, -a * BT * 2.2);
      it.g.rotation.y = Math.max(-.62, Math.min(.62, -r * .42)) + REST * (1 - a) + (Math.abs(r) < .5 ? tilt : 0);   // 정면 책도 살짝 돌려 책등·종이 두께가 보이게
      it.g.rotation.x = -.04;
      it.sh.position.set(it.g.position.x, cy - BH * s / 2 + .5, it.g.position.z);
      it.sh.scale.setScalar(s); it.sh.material.opacity = 1 - .45 * a;
      it.g.visible = it.sh.visible = Math.abs(r) < 2.4;
      if (it.slot) {
        const p = it.g.position.clone(); p.project(camera);
        label.style.transform = `translate(${(p.x * .5 + .5) * W}px, ${(-p.y * .5 + .5) * H}px) translate(-50%, -50%) scale(${s})`;
        label.style.opacity = Math.abs(r) < 1.6 ? String(1 - Math.min(1, Math.abs(r)) * .3) : '0';
      }
    });
    if (sample || !items.some((x) => x.slot)) label.style.opacity = '0';
  }

  let lastIdx = -1;
  function step(now) {
    raf = 0; if (!alive) return;
    const dt = Math.min(.034, (now - (last || now)) / 1000 || .016); last = now;
    let moving = false;
    if (!dragging) {
      if (reduced()) { cur = target; vel = 0; }
      else { vel += ((target - cur) * 170 - vel * 22) * dt; cur += vel * dt; }
      if (Math.abs(target - cur) > .0008 || Math.abs(vel) > .002) moving = true; else { cur = target; vel = 0; }
      tilt += (0 - tilt) * Math.min(1, dt * 10); if (Math.abs(tilt) > .001) moving = true; else tilt = 0;
    }
    place(); renderer.render(scene, camera);
    const idx = Math.round(cur); if (idx !== lastIdx) { lastIdx = idx; onFocus?.(Math.max(0, Math.min(count() - 1, idx))); }
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(step); }
  function draw() { place(); renderer.render(scene, camera); }
  function goTo(i) { target = Math.max(0, Math.min(count() - 1, i)); kick(); }

  function tap(i) {
    const it = items[i]; if (!it) return;
    if (i !== Math.round(target)) return goTo(i);
    if (it.slot) return onNew();
    if (reduced()) return onOpen(it.b);
    tilt = -.22; kick(); setTimeout(() => alive && onOpen(it.b), 180);
  }

  // 손: 옆으로 밀기 = 책들이 따라 미끄러짐(책 한 권 폭 = 한 칸), 짧게 누르기 = 누른 자리의 책
  let dragging = false, x0 = 0, c0 = 0, lx = 0, lt = 0, sp = 0, down = false;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.bs__hit')) return; down = true; dragging = false; x0 = lx = e.clientX; lt = performance.now(); c0 = cur; sp = 0; try { stage.setPointerCapture(e.pointerId); } catch { /* 끝난 손가락 */ } });
  stage.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - x0; if (!dragging && Math.abs(dx) > 6) dragging = true;
    if (!dragging) return;
    const now = performance.now(); sp = (e.clientX - lx) / Math.max(8, now - lt); lx = e.clientX; lt = now;
    let c = c0 - dx / spacing(); const n = count() - 1;
    if (c < 0) c *= .35; if (c > n) c = n + (c - n) * .35;   // 끝에서는 고무줄
    cur = c; tilt = Math.max(-.3, Math.min(.3, -sp * .25)); kick();
  });
  const up = (e) => {
    if (!down) return; down = false;
    if (!dragging) {   // 누른 자리: 가운데 기준 몇 칸 옆인지
      const r = stage.getBoundingClientRect(), off = (e.clientX - r.left - W / 2) / spacing();
      const i = Math.round(target + (Math.abs(off) < .55 ? 0 : off)); if (i >= 0 && i < count()) tap(i); return;   // 움직이는 중이면 가는 자리 기준
    }
    dragging = false; target = Math.max(0, Math.min(count() - 1, Math.round(cur - sp * 1.6))); kick();
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', () => { down = false; dragging = false; target = Math.round(Math.max(0, Math.min(count() - 1, cur))); kick(); });
  stage.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') goTo(Math.round(target) + 1); if (e.key === 'ArrowLeft') goTo(Math.round(target) - 1); });

  const ro = new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) layout(); });
  ro.observe(stage); layout(); onFocus?.(Math.round(cur));

  return {
    go: goTo,
    update(next) { books = next; if (target > count() - 1) target = cur = count() - 1; build(); draw(); onFocus?.(Math.round(target)); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.dispose(); } }); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); label.remove(); hits.remove(); },
  };
}
