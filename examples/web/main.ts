import { TriAxis } from '../../src/index';

const scene = TriAxis.init('#canvas', { background: '#0d1117' });

const ground = scene.addPlane({ color: '#151515', width: 40, height: 40, position: [0, -1, 0], material: 'phong' });
ground.rotateX(-Math.PI / 2);

const cube = scene.addCube({ color: '#2E7', size: 2, position: [-2, 1, 0], material: 'phong' });
const sphere = scene.addSphere({ color: '#FF0066', size: 1.6, position: [2, 1.6, 0], material: 'phong' });

scene.zoomTo(50, 500, TriAxis.easing.sineInOut);
TriAxis.animations.pulse(cube, 1.2, 600);
TriAxis.animations.hover(sphere, 0.4, 1800);

;(async () => {
  const img = await scene.addImage('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80', { size: 4, position: [0, 2.2, -3] });
  await TriAxis.animations.fadeIn(img, 600);

  const scroll = TriAxis.scroll.animator(window, { smoothing: 0.25 });
  TriAxis.scroll.reveal(scroll, img, 1.5, [0.05, 0.2], TriAxis.easing.sineInOut);
  TriAxis.scroll.parallax(scroll, img, 'y', 3, [0.2, 0.9]);

  TriAxis.scroll.cameraRail(scene, scroll, [[0, 2, 8], [2, 3, 6], [0, 4, 4]], [0.2, 0.8], TriAxis.easing.quadInOut);

  scroll.onProgress(p => {
    if (p > 0.85) {
      TriAxis.animations.colorFlash(cube, '#ffd54f', 400);
      TriAxis.animations.bounce(sphere, 1, 800);
    }
  });
  const easeSelect = document.getElementById('easeSelect') as HTMLSelectElement;
  const controls = document.getElementById('controls') as HTMLElement;
  const getEase = () => (TriAxis.easing as any)[easeSelect.value] ?? TriAxis.easing.sineInOut;
  const label = document.getElementById('label') as HTMLElement;
  const nextDemo = document.getElementById('nextDemo') as HTMLButtonElement;
  async function setLabel(text: string) { label.textContent = text; }

  controls.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    const act = t.getAttribute('data-action');
    if (!act) return;
    const ease = getEase();
    if (act === 'pulse') { await setLabel('Pulse'); await TriAxis.animations.pulse(cube, 1.35, 700, { easingIn: ease }); }
    if (act === 'shake') { await setLabel('Shake'); await TriAxis.animations.shake(cube, 0.35, 5, 700, { easing: ease }); }
    if (act === 'hover') { await setLabel('Hover'); await TriAxis.animations.hover(sphere, 0.5, 1800, { axis: 'y' }); }
    if (act === 'bounce') { await setLabel('Bounce'); await TriAxis.animations.bounce(sphere, 1.4, 900, { easingDown: ease }); }
    if (act === 'spin') { await setLabel('Spin'); await TriAxis.animations.spin(cube, 1, 1200, { axis: 'y', easing: ease }); }
    if (act === 'fadeIn') { await setLabel('Fade In Image'); await TriAxis.animations.fadeIn(img, 700, { easing: ease }); }
    if (act === 'colorFlash') { await setLabel('Color Flash'); await TriAxis.animations.colorFlash(cube, '#ffd54f', 500, { easingIn: ease }); }
    if (act === 'popIn') { await setLabel('Pop In'); await TriAxis.animations.popIn(cube, 600, { overshoot: 1.2, easingIn: ease }); }
    if (act === 'popOut') { await setLabel('Pop Out'); await TriAxis.animations.popOut(cube, 600, { overshoot: 1.15, easingFade: ease }); }
    if (act === 'timeline') {
      await setLabel('Timeline')
      const tl = new TriAxis.animations.Timeline()
        .to(cube, { x: -1, duration: 500, easing: ease })
        .to(cube, { color: '#FF0066', duration: 300, easing: ease })
        .to(cube, { x: -2, duration: 500, easing: ease });
      await tl.play();
    }
    if (act === 'spring') { await setLabel('Spring'); await cube.springTo({ to: { y: 1.4 }, stiffness: 160, damping: 20, durationMax: 1500 }); }
    if (act === 'bezier') { await setLabel('Bezier'); await cube.followBezier([[ -2, 1, 0 ], [ -1, 2, 1 ], [ 1, 2, -1 ], [ 2, 1, 0 ]], 3000, ease); }
  });

  const demos: Array<() => Promise<void>> = [
    async () => { await setLabel('Pulse'); await TriAxis.animations.pulse(cube, 1.35, 700, { easingIn: TriAxis.easing.elasticOut }); },
    async () => { await setLabel('Bounce'); await TriAxis.animations.bounce(sphere, 1.4, 900, { easingDown: TriAxis.easing.bounceOut }); },
    async () => { await setLabel('Color Flash'); await TriAxis.animations.colorFlash(cube, '#ffd54f', 500); },
    async () => { await setLabel('Spin'); await TriAxis.animations.spin(cube, 1, 1200, { axis: 'y', easing: TriAxis.easing.cubicInOut }); },
    async () => { await setLabel('Spring'); await cube.springTo({ to: { y: 1.4 }, stiffness: 160, damping: 20, durationMax: 1500 }); },
    async () => { await setLabel('Bezier'); await cube.followBezier([[ -2, 1, 0 ], [ -1, 2, 1 ], [ 1, 2, -1 ], [ 2, 1, 0 ]], 3000, TriAxis.easing.sineInOut); }
  ];
  let demoIndex = 0;
  nextDemo.addEventListener('click', async () => {
    const fn = demos[demoIndex % demos.length];
    demoIndex++;
    await fn();
  });

  let last = performance.now();
  let frames = 0;
  let fps = 60;
  const fpsEl = document.getElementById('fps') as HTMLElement;
  function tick() {
    const now = performance.now();
    frames++;
    if (now - last >= 500) {
      fps = Math.round(frames * 1000 / (now - last));
      fpsEl.textContent = `FPS ${fps}`;
      last = now;
      frames = 0;
    }
    requestAnimationFrame(tick);
  }
  tick();
})();

// Demo controls tweaks
scene.on('tick', () => {});