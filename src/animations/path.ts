import type { ObjectHandle } from '../index';
import type { EasingFn } from './easing';

export function followPath(handle: ObjectHandle, points: Array<[number, number, number]>, duration: number, easing?: EasingFn) {
  if (points.length === 0) return Promise.resolve();
  const step = duration / points.length;
  return points.reduce((p, pt) => p.then(() => handle.moveTo({ x: pt[0], y: pt[1], z: pt[2], duration: step, easing })), Promise.resolve());
}