import type { ObjectHandle } from '../index';
import type { EasingFn } from './easing';

type TweenProps = Partial<{
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  opacity: number;
  color: string;
}> & { duration: number; easing?: EasingFn };

type Action = () => Promise<void>;

export class Timeline {
  private readonly actions: Action[] = [];

  to(handle: ObjectHandle, props: TweenProps) {
    this.actions.push(() => handle.animateTo(props));
    return this;
  }

  wait(ms: number) {
    this.actions.push(() => new Promise<void>(resolve => setTimeout(resolve, ms)));
    return this;
  }

  parallel(items: Array<{ handle: ObjectHandle; props: TweenProps }>) {
    this.actions.push(() => Promise.all(items.map(i => i.handle.animateTo(i.props))).then(() => {}));
    return this;
  }

  play() {
    return this.actions.reduce((p, act) => p.then(() => act()), Promise.resolve());
  }
}