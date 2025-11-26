import type { ObjectHandle } from '../index';
import type { EasingFn } from '../animations/easing';

type Range = [number, number];

type MapParams = {
  from?: Partial<{ x: number; y: number; z: number; rotX: number; rotY: number; rotZ: number; scale: number; opacity: number }>;
  to: Partial<{ x: number; y: number; z: number; rotX: number; rotY: number; rotZ: number; scale: number; opacity: number }>;
  range?: Range;
  easing?: EasingFn;
};

type Entry = { handle: ObjectHandle; from: Required<MapParams>['from']; to: Required<MapParams>['to']; range: Range; easing: EasingFn };

export class ScrollAnimator {
  private readonly source: Window | HTMLElement;
  private progressTarget = 0;
  private progress = 0;
  private raf?: number;
  private readonly alpha: number;
  private readonly entries: Entry[] = [];
  private maxScroll = 1;
  private readonly listeners: Array<(p: number) => void> = [];

  constructor(source?: Window | HTMLElement, options?: { smoothing?: number }) {
    this.source = source ?? window;
    this.alpha = Math.min(Math.max(options?.smoothing ?? 0.2, 0), 1);
    this.onResize();
    this.onScroll();
    this.bind();
  }

  onProgress(cb: (p: number) => void) {
    this.listeners.push(cb);
    return this;
  }

  map(handle: ObjectHandle, params: MapParams) {
    const from = params.from ?? {};
    const to = params.to;
    const range: Range = params.range ?? [0, 1];
    const easing: EasingFn = params.easing ?? (t => t);
    this.entries.push({ handle, from, to, range, easing });
    return this;
  }

  parallax(handle: ObjectHandle, axis: 'x' | 'y' | 'z', factor: number, range: Range = [0, 1]) {
    return this.map(handle, { to: { [axis]: factor }, from: { [axis]: 0 }, range, easing: t => t });
  }

  reveal(handle: ObjectHandle, offsetY = 1, range: Range = [0, 1], easingFn?: EasingFn) {
    return this.map(handle, { from: { opacity: 0, y: -offsetY }, to: { opacity: 1, y: 0 }, range, easing: easingFn ?? (t => t) });
  }

  private bind() {
    window.addEventListener('resize', this.onResize);
    (this.source === window ? window : this.source).addEventListener('scroll', this.onScroll, { passive: true });
    this.raf = requestAnimationFrame(this.tick);
  }

  private unbind() {
    window.removeEventListener('resize', this.onResize);
    (this.source === window ? window : this.source).removeEventListener('scroll', this.onScroll as EventListener);
    if (this.raf) cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.unbind();
  }

  private onResize = () => {
    if (this.source === window) {
      this.maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    } else {
      const el = this.source as HTMLElement;
      this.maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    }
  };

  private onScroll = () => {
    const y = this.source === window ? window.scrollY : (this.source as HTMLElement).scrollTop;
    this.progressTarget = Math.min(1, Math.max(0, y / this.maxScroll));
  };

  private tick = () => {
    this.progress += (this.progressTarget - this.progress) * this.alpha;
    const p = this.progress;
    for (const cb of this.listeners) cb(p);
    for (const e of this.entries) {
      const [rs, re] = e.range;
      const rp = Math.min(1, Math.max(0, (p - rs) / Math.max(1e-6, re - rs)));
      const k = e.easing(rp);
      const h = e.handle;
      const from = e.from;
      const to = e.to;
      const lerp = (a: number | undefined, b: number | undefined) => {
        if (a === undefined && b === undefined) return undefined;
        const aa = a ?? b ?? 0;
        const bb = b ?? a ?? 0;
        return aa + (bb - aa) * k;
      };
      const nx = lerp(from.x, to.x);
      const ny = lerp(from.y, to.y);
      const nz = lerp(from.z, to.z);
      const ns = lerp(from.scale, to.scale);
      const rx = lerp(from.rotX, to.rotX);
      const ry = lerp(from.rotY, to.rotY);
      const rz = lerp(from.rotZ, to.rotZ);
      const op = lerp(from.opacity, to.opacity);
      if (nx !== undefined || ny !== undefined || nz !== undefined) h.setPosition(nx ?? 0, ny ?? 0, nz ?? 0);
      if (ns !== undefined) h.setScale(ns);
      if (rx !== undefined) h.rotateTo({ rotX: rx, duration: 0 });
      if (ry !== undefined) h.rotateTo({ rotY: ry, duration: 0 });
      if (rz !== undefined) h.rotateTo({ rotZ: rz, duration: 0 });
      if (op !== undefined) h.fadeTo(op, 0);
    }
    this.raf = requestAnimationFrame(this.tick);
  };
}