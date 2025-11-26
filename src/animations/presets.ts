import type { ObjectHandle } from '../index';
import { easing, EasingFn } from './easing';

export function pulse(handle: ObjectHandle, scale = 1.2, duration = 600, opts?: { easingIn?: EasingFn; easingOut?: EasingFn }) {
  const ein = opts?.easingIn ?? easing.sineOut;
  const eout = opts?.easingOut ?? easing.sineIn;
  return handle.scaleTo(scale, duration / 2, ein).then(() => handle.scaleTo(1, duration / 2, eout));
}

export function shake(handle: ObjectHandle, amplitude = 0.2, cycles = 4, duration = 500, opts?: { easing?: EasingFn }) {
  const steps = cycles * 2;
  const seq: Promise<void>[] = [];
  for (let i = 0; i < steps; i++) {
    const dir = i % 2 === 0 ? amplitude : -amplitude;
    seq.push(handle.moveTo({ x: dir, duration: duration / steps, easing: opts?.easing ?? easing.backOut }));
  }
  return seq.reduce((p, s) => p.then(() => s), Promise.resolve()).then(() => handle.moveTo({ x: 0, duration: 80, easing: easing.sineInOut }));
}

export function float(handle: ObjectHandle, amplitude = 0.3, duration = 2000, opts?: { axis?: 'x' | 'y' | 'z'; frequency?: number }) {
  const axis = opts?.axis ?? 'y';
  const freq = opts?.frequency ?? (1 / (duration / 1000));
  return handle.oscillate(axis, amplitude, freq, duration);
}

export function fadeIn(handle: ObjectHandle, duration = 600, opts?: { easing?: EasingFn; from?: number }) {
  if (opts?.from !== undefined) handle.fadeTo(opts.from, 0);
  return handle.fadeTo(1, duration, opts?.easing ?? easing.quadOut);
}

export function fadeOut(handle: ObjectHandle, duration = 600, opts?: { easing?: EasingFn }) {
  return handle.fadeTo(0, duration, opts?.easing ?? easing.quadIn);
}

export function spin(handle: ObjectHandle, turns = 1, duration = 1000, opts?: { axis?: 'x' | 'y' | 'z'; easing?: EasingFn }) {
  const axis = opts?.axis ?? 'y';
  const props: any = { duration, easing: opts?.easing ?? easing.cubicInOut };
  if (axis === 'x') props.rotX = Math.PI * 2 * turns; else if (axis === 'z') props.rotZ = Math.PI * 2 * turns; else props.rotY = Math.PI * 2 * turns;
  return handle.rotateTo(props);
}

export function hover(handle: ObjectHandle, height = 0.5, duration = 1500, opts?: { axis?: 'x' | 'y' | 'z'; frequency?: number }) {
  return float(handle, height, duration, opts);
}

export function bounce(handle: ObjectHandle, height = 1, duration = 800, opts?: { easingUp?: EasingFn; easingDown?: EasingFn }) {
  return handle.moveTo({ y: height, duration: duration / 2, easing: opts?.easingUp ?? easing.quadOut })
    .then(() => handle.moveTo({ y: 0, duration: duration / 2, easing: opts?.easingDown ?? easing.bounceOut }));
}

export function colorFlash(handle: ObjectHandle, color = '#ffffff', duration = 400, opts?: { easingIn?: EasingFn; easingOut?: EasingFn; backColor?: string }) {
  const back = opts?.backColor ?? '#ffffff';
  const ein = opts?.easingIn ?? easing.sineOut;
  const eout = opts?.easingOut ?? easing.sineIn;
  return handle.colorTo(color, duration / 2, ein).then(() => handle.colorTo(back, duration / 2, eout));
}

export function popIn(handle: ObjectHandle, duration = 500, opts?: { overshoot?: number; easingIn?: EasingFn; easingSettle?: EasingFn }) {
  const overshoot = opts?.overshoot ?? 1.1;
  const ein = opts?.easingIn ?? easing.backOut;
  const esettle = opts?.easingSettle ?? easing.sineIn;
  return handle.scaleTo(0.01, 0, easing.linear).then(() => handle.scaleTo(overshoot, duration * 0.6, ein)).then(() => handle.scaleTo(1, duration * 0.4, esettle));
}

export function popOut(handle: ObjectHandle, duration = 500, opts?: { overshoot?: number; easingUp?: EasingFn; easingFade?: EasingFn }) {
  const overshoot = opts?.overshoot ?? 1.1;
  const eup = opts?.easingUp ?? easing.sineOut;
  const efade = opts?.easingFade ?? easing.quadIn;
  return handle.scaleTo(overshoot, duration * 0.3, eup).then(() => handle.fadeTo(0, duration * 0.7, efade));
}