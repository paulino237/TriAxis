import { TriAxis } from '../../src/index';

const scene = TriAxis.init('#canvas', { background: '#0d1117' });

scene.zoomTo(50, 500, TriAxis.easing.sineInOut);

;(async () => {
  const img1 = await scene.addImage('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80', { size: 4, position: [-3, 2.0, -3] });
  const img2 = await scene.addImage('https://images.unsplash.com/photo-1526318472351-c75fcf070305?w=1200&q=80', { size: 3.2, position: [0, 2.4, -2.5], backTint: '#0b1320' });
  const img3 = await scene.addImage('https://images.unsplash.com/photo-1504805572947-34fad45aed3e?w=1200&q=80', { size: 3.6, position: [3, 2.2, -3.2] });
  await TriAxis.animations.fadeIn(img1, 700);
  await TriAxis.animations.fadeIn(img2, 700);
  await TriAxis.animations.fadeIn(img3, 700);

  const scroll = TriAxis.scroll.animator(window, { smoothing: 0.25 });
  TriAxis.scroll.reveal(scroll, img2, 1.5, [0.05, 0.2], TriAxis.easing.sineInOut);
  TriAxis.scroll.parallax(scroll, img2, 'y', 3, [0.2, 0.9]);
  TriAxis.scroll.imageDepth(scroll, img2, -1.2, [0.3, 0.9], TriAxis.easing.sineInOut);

  TriAxis.scroll.cameraRail(scene, scroll, [[0, 2, 8], [2, 3, 6], [0, 4, 4]], [0.2, 0.8], TriAxis.easing.quadInOut);

  scroll.onProgress(p => {
    if (p > 0.85) {
      TriAxis.animations.colorFlash(img2, '#ffd54f', 400);
      TriAxis.animations.bounce(img2, 1, 800);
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
    if (act === 'pulse') { await setLabel('Pulse'); await TriAxis.animations.pulse(img2, 1.15, 700, { easingIn: ease }); }
    if (act === 'shake') { await setLabel('Shake'); await TriAxis.animations.shake(img2, 0.3, 5, 700, { easing: ease }); }
    if (act === 'hover') { await setLabel('Hover'); await TriAxis.animations.hover(img2, 0.5, 1800, { axis: 'y' }); }
    if (act === 'bounce') { await setLabel('Bounce'); await TriAxis.animations.bounce(img2, 1.2, 900, { easingDown: ease }); }
    if (act === 'spin') { await setLabel('Spin'); await TriAxis.animations.spin(img2, 1, 1200, { axis: 'y', easing: ease }); }
    if (act === 'fadeIn') { await setLabel('Fade In Images'); await TriAxis.animations.fadeIn(img1, 700, { easing: ease }); await TriAxis.animations.fadeIn(img2, 700, { easing: ease }); await TriAxis.animations.fadeIn(img3, 700, { easing: ease }); }
    if (act === 'tilt') { await setLabel('Tilt'); await TriAxis.animations.tilt(img2, 0.15, 700, { axis: 'z', easing: ease }); }
    if (act === 'flip') { await setLabel('Flip'); await TriAxis.animations.flip(img2, 900, { axis: 'y', easing: ease, holdMs: 300 }); }
    if (act === 'zoomPulse') { await setLabel('Zoom Pulse'); await TriAxis.animations.zoomPulse(img2, 1.15, 1, 800, { easingIn: ease }); }
    if (act === 'colorFlash') { await setLabel('Color Flash'); await TriAxis.animations.colorFlash(img2, '#ffd54f', 500, { easingIn: ease }); }
    if (act === 'popIn') { await setLabel('Pop In'); await TriAxis.animations.popIn(img2, 600, { overshoot: 1.1, easingIn: ease }); }
    if (act === 'popOut') { await setLabel('Pop Out'); await TriAxis.animations.popOut(img2, 600, { overshoot: 1.05, easingFade: ease }); }
    if (act === 'timeline') {
      await setLabel('Timeline')
      const tl = new TriAxis.animations.Timeline()
        .to(img2, { x: -1, duration: 500, easing: ease })
        .to(img2, { color: '#FF0066', duration: 300, easing: ease })
        .to(img2, { x: 0, duration: 500, easing: ease });
      await tl.play();
    }
    if (act === 'spring') { await setLabel('Spring'); await img2.springTo({ to: { y: 2.0 }, stiffness: 160, damping: 20, durationMax: 1500 }); }
    if (act === 'bezier') { await setLabel('Bezier'); await img2.followBezier([[ -1, 2.4, -2.5 ], [ -0.5, 3.0, -2.0 ], [ 0.5, 3.0, -3.0 ], [ 0, 2.4, -2.5 ]], 3000, ease); }
  });

  const demos: Array<() => Promise<void>> = [
    async () => { await setLabel('Pulse'); await TriAxis.animations.pulse(img2, 1.15, 700, { easingIn: TriAxis.easing.elasticOut }); },
    async () => { await setLabel('Bounce'); await TriAxis.animations.bounce(img2, 1.2, 900, { easingDown: TriAxis.easing.bounceOut }); },
    async () => { await setLabel('Color Flash'); await TriAxis.animations.colorFlash(img2, '#ffd54f', 500); },
    async () => { await setLabel('Spin'); await TriAxis.animations.spin(img2, 1, 1200, { axis: 'y', easing: TriAxis.easing.cubicInOut }); },
    async () => { await setLabel('Spring'); await img2.springTo({ to: { y: 2.0 }, stiffness: 160, damping: 20, durationMax: 1500 }); },
    async () => { await setLabel('Tilt'); await TriAxis.animations.tilt(img2, 0.15, 700, { axis: 'z' }); },
    async () => { await setLabel('Zoom Pulse'); await TriAxis.animations.zoomPulse(img2, 1.15, 1, 800); }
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

scene.on('tick', () => {});