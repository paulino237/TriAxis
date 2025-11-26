import type { EasingFn } from '../animations/easing';
import { ScrollAnimator } from './animator';
import type { ObjectHandle } from '../index';

export function scrollParallax(animator: ScrollAnimator, handle: ObjectHandle, axis: 'x' | 'y' | 'z', factor: number, range: [number, number] = [0, 1]) {
  return animator.parallax(handle, axis, factor, range);
}

export function scrollReveal(animator: ScrollAnimator, handle: ObjectHandle, offsetY = 1, range: [number, number] = [0, 1], easing?: EasingFn) {
  return animator.reveal(handle, offsetY, range, easing);
}

export function cameraSections(scene: any, animator: ScrollAnimator, sections: Array<{ range: [number, number]; dolly?: [number, number, number]; zoom?: number; lookAt?: [number, number, number]; easing?: EasingFn }>) {
  animator.onProgress(p => {
    for (const s of sections) {
      const [rs, re] = s.range;
      const rp = Math.min(1, Math.max(0, (p - rs) / Math.max(1e-6, re - rs)));
      const k = s.easing ? s.easing(rp) : rp;
      if (s.dolly) scene.dollyTo([s.dolly[0], s.dolly[1], s.dolly[2]], 0);
      if (s.zoom !== undefined) scene.zoomTo(s.zoom, 0);
      if (s.lookAt) scene.lookAtTo([s.lookAt[0], s.lookAt[1], s.lookAt[2]], 0);
    }
  });
}

export function cameraRail(scene: any, animator: ScrollAnimator, points: Array<[number, number, number]>, range: [number, number] = [0, 1], easing?: EasingFn) {
  if (points.length < 2) return;
  animator.onProgress(p => {
    const [rs, re] = range;
    const rp = Math.min(1, Math.max(0, (p - rs) / Math.max(1e-6, re - rs)));
    const k = easing ? easing(rp) : rp;
    const segs = points.length - 1;
    const t = k * segs;
    const i = Math.min(segs - 1, Math.max(0, Math.floor(t)));
    const f = t - i;
    const a = points[i];
    const b = points[i + 1];
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    const z = a[2] + (b[2] - a[2]) * f;
    scene.dollyTo([x, y, z], 0);
  });
}

export function imageDepth(animator: ScrollAnimator, handle: ObjectHandle, depth: number, range: [number, number] = [0, 1], easing?: EasingFn) {
  return animator.map(handle, { from: { z: 0 }, to: { z: depth }, range, easing });
}