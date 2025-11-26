import { Scene, PerspectiveCamera, WebGLRenderer, AmbientLight, DirectionalLight, BoxGeometry, MeshBasicMaterial, MeshPhongMaterial, Mesh, SphereGeometry, PlaneGeometry, Vector2, Raycaster, Color, Object3D, Clock, TextureLoader, Vector3, RepeatWrapping } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { easing, EasingFn } from './animations/easing';
import { Timeline } from './animations/timeline';
import { pulse, shake, float, fadeIn, fadeOut, spin, hover, bounce, colorFlash, popIn, popOut, tilt, zoomPulse, flip } from './animations/presets';
import { followPath } from './animations/path';
import { ScrollAnimator } from './scroll/animator';
import { scrollParallax, scrollReveal, cameraSections, cameraRail, imageDepth } from './scroll/presets';

type CameraKind = 'perspective' | 'orthographic';

type InitOptions = {
  background?: string;
  antialias?: boolean;
  camera?: {
    kind?: CameraKind;
    fov?: number;
    near?: number;
    far?: number;
    position?: [number, number, number];
  };
  lights?: {
    ambient?: { color?: string; intensity?: number };
    directional?: { color?: string; intensity?: number; position?: [number, number, number] };
  };
  controls?: { enable?: boolean };
};

type PrimitiveParams = {
  color?: string;
  size?: number;
  width?: number;
  height?: number;
  position?: [number, number, number];
  material?: 'basic' | 'phong';
  id?: string;
};

type TweenTarget = Partial<{
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  opacity: number;
  color: string;
}> & { duration?: number; easing?: EasingFn; delay?: number; repeat?: number; yoyo?: boolean; onStart?: () => void; onUpdate?: (progress: number) => void; onComplete?: () => void };

type SpringParams = {
  stiffness?: number;
  damping?: number;
  mass?: number;
  durationMax?: number;
  to: { x?: number; y?: number; z?: number };
};

type EventName = 'ready' | 'tick';

class ObjectHandle {
  private readonly obj: Object3D;
  private readonly scene: TriAxisScene;
  readonly id: string;

  constructor(obj: Object3D, scene: TriAxisScene, id: string) {
    this.obj = obj;
    this.scene = scene;
    this.id = id;
  }

  setPosition(x: number, y: number, z: number) {
    this.obj.position.set(x, y, z);
    return this;
  }

  setScale(s: number) {
    this.obj.scale.setScalar(s);
    return this;
  }

  rotateX(a: number) {
    this.obj.rotation.x += a;
    return this;
  }

  rotateY(a: number) {
    this.obj.rotation.y += a;
    return this;
  }

  rotateZ(a: number) {
    this.obj.rotation.z += a;
    return this;
  }

  on(event: 'click', handler: (ev: { id: string }) => void) {
    this.scene.registerClick(this.obj, this.id, handler);
    return this;
  }

  animateTo(target: TweenTarget) {
    return this.scene.tween(this.obj, target);
  }

  moveTo(target: Partial<{ x: number; y: number; z: number }> & { duration: number; easing?: EasingFn }) {
    return this.scene.tween(this.obj, target as TweenTarget);
  }

  rotateTo(target: Partial<{ rotX: number; rotY: number; rotZ: number }> & { duration: number; easing?: EasingFn }) {
    return this.scene.tween(this.obj, target as TweenTarget);
  }

  scaleTo(scale: number, duration: number, easingFn?: EasingFn) {
    return this.scene.tween(this.obj, { scale, duration, easing: easingFn });
  }

  fadeTo(opacity: number, duration: number, easingFn?: EasingFn) {
    return this.scene.tween(this.obj, { opacity, duration, easing: easingFn });
  }

  colorTo(color: string, duration: number, easingFn?: EasingFn) {
    return this.scene.tween(this.obj, { color, duration, easing: easingFn });
  }

  oscillate(axis: 'x' | 'y' | 'z', amplitude: number, frequency: number, duration: number) {
    return this.scene.oscillate(this.obj, { axis, amplitude, frequency, duration });
  }

  springTo(params: SpringParams) {
    return this.scene.spring(this.obj, params);
  }

  orbitAround(center: [number, number, number], params: { radius?: number; speed?: number; axis?: 'x' | 'y' | 'z'; duration: number }) {
    return this.scene.objectOrbitAround(this.obj, { center, radius: params.radius, speed: params.speed, axis: params.axis ?? 'y', duration: params.duration });
  }

  followBezier(points: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], duration: number, easingFn?: EasingFn) {
    return this.scene.followBezier(this.obj, points, duration, easingFn);
  }

  spriteSheet(params: { cols: number; rows: number; fps?: number; duration: number }) {
    return this.scene.spriteSheet(this.obj, params);
  }
  cancelAnimations() {
    this.scene.cancelTweens(this.obj);
    this.scene.cancelEffects(this.obj);
    return this;
  }
}

class TriAxisScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private camera: PerspectiveCamera;
  private controls?: OrbitControls;
  private readonly raycaster = new Raycaster();
  private readonly mouse = new Vector2();
  private readonly clickHandlers = new Map<Object3D, { id: string; handler: (ev: { id: string }) => void }>();
  private readonly readyCallbacks: Array<(s: TriAxisScene) => void> = [];
  private readonly tickCallbacks: Array<(dt: number) => void> = [];
  private readonly clock = new Clock();
  private readonly animations: Array<{
    obj: Object3D;
    start: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; opacity?: number; color?: Color };
    baseStart: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; opacity?: number; color?: Color };
    end: { x?: number; y?: number; z?: number; scale?: number; rotX?: number; rotY?: number; rotZ?: number; opacity?: number; color?: string };
    t: number;
    d: number;
    easing: EasingFn;
    delay: number;
    repeat: number;
    yoyo: boolean;
    started: boolean;
    onStart?: () => void;
    onUpdate?: (progress: number) => void;
    onComplete?: () => void;
    resolve: () => void;
  }> = [];
  private readonly effects: Array<{ update: (dt: number) => boolean; resolve: () => void; obj?: Object3D }> = [];
  private running = false;
  private readonly textureLoader = new TextureLoader();
  private animationsPaused = false;

  constructor(canvas: HTMLCanvasElement, options?: InitOptions) {
    this.canvas = canvas;
    const antialias = options?.antialias ?? true;
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(this.canvas.clientWidth || window.innerWidth, this.canvas.clientHeight || window.innerHeight);
    if (options?.background) this.renderer.setClearColor(new Color(options.background));

    this.scene = new Scene();

    const fov = options?.camera?.fov ?? 60;
    const near = options?.camera?.near ?? 0.1;
    const far = options?.camera?.far ?? 1000;
    this.camera = new PerspectiveCamera(fov, this.aspect(), near, far);
    const cpos = options?.camera?.position ?? [0, 2, 5];
    this.camera.position.set(cpos[0], cpos[1], cpos[2]);

    const amb = options?.lights?.ambient ?? {};
    const ambLight = new AmbientLight(amb.color ?? '#ffffff', amb.intensity ?? 0.6);
    this.scene.add(ambLight);
    const dir = options?.lights?.directional ?? {};
    const dirLight = new DirectionalLight(dir.color ?? '#ffffff', dir.intensity ?? 0.8);
    const dpos = dir.position ?? [3, 5, 2];
    dirLight.position.set(dpos[0], dpos[1], dpos[2]);
    this.scene.add(dirLight);

    if (options?.controls?.enable ?? true) {
      this.controls = new OrbitControls(this.camera, this.canvas);
    }

    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('click', this.onClick);

    this.running = true;
    this.clock.start();
    this.loop();
    this.readyCallbacks.forEach(cb => cb(this));
  }

  private aspect() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    return w / h;
  }

  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private onClick = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.mouse.set(x, y);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const objs = Array.from(this.clickHandlers.keys());
    const intersects = this.raycaster.intersectObjects(objs, true);
    if (intersects.length) {
      const it = intersects[0].object;
      const info = this.clickHandlers.get(it);
      if (info) info.handler({ id: info.id });
    }
  };

  private loop = () => {
    if (!this.running) return;
    const dt = this.clock.getDelta();
    this.tickCallbacks.forEach(cb => cb(dt));
    if (this.controls) this.controls.update();
    if (!this.animationsPaused) {
      this.stepAnimations(dt);
      this.stepEffects(dt);
    }
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.loop);
  };

  private stepAnimations(dt: number) {
    for (let i = this.animations.length - 1; i >= 0; i--) {
      const a = this.animations[i];
      a.t += dt;
      if (a.t < a.delay) continue;
      if (!a.started) { a.started = true; a.onStart && a.onStart(); }
      const tnorm = Math.min(1, (a.t - a.delay) / a.d);
      const k = a.easing(tnorm);
      const nx = a.end.x !== undefined ? a.start.x + (a.end.x - a.start.x) * k : a.start.x;
      const ny = a.end.y !== undefined ? a.start.y + (a.end.y - a.start.y) * k : a.start.y;
      const nz = a.end.z !== undefined ? a.start.z + (a.end.z - a.start.z) * k : a.start.z;
      const ns = a.end.scale !== undefined ? 1 + (a.end.scale - 1) * k : 1;
      const rx = a.end.rotX !== undefined ? a.start.rx + (a.end.rotX - a.start.rx) * k : a.start.rx;
      const ry = a.end.rotY !== undefined ? a.start.ry + (a.end.rotY - a.start.ry) * k : a.start.ry;
      const rz = a.end.rotZ !== undefined ? a.start.rz + (a.end.rotZ - a.start.rz) * k : a.start.rz;
      a.obj.position.set(nx, ny, nz);
      a.obj.scale.set(ns * a.start.sx, ns * a.start.sy, ns * a.start.sz);
      a.obj.rotation.set(rx, ry, rz);
      if (a.end.opacity !== undefined) {
        const materials = this.getMaterials(a.obj);
        for (const m of materials) {
          const so = a.start.opacity ?? (typeof (m as any).opacity === 'number' ? (m as any).opacity : 1);
          const no = so + ((a.end.opacity as number) - so) * k;
          (m as any).transparent = true;
          (m as any).opacity = no;
        }
      }
      if (a.end.color !== undefined) {
        const materials = this.getMaterials(a.obj);
        for (const m of materials) {
          if ((m as any).color) {
            const sc = a.start.color ?? (m as any).color.clone();
            const ec = new Color(a.end.color as string);
            const nc = sc.clone().lerp(ec, k);
            (m as any).color.set(nc);
          }
        }
      }
      a.onUpdate && a.onUpdate(tnorm);
      if (tnorm >= 1) {
        if (a.repeat > 0) {
          if (a.yoyo) {
            const cur = {
              x: a.obj.position.x,
              y: a.obj.position.y,
              z: a.obj.position.z,
              sx: a.obj.scale.x,
              sy: a.obj.scale.y,
              sz: a.obj.scale.z,
              rx: a.obj.rotation.x,
              ry: a.obj.rotation.y,
              rz: a.obj.rotation.z,
              opacity: a.start.opacity,
              color: a.start.color
            };
            a.start = cur;
            const prevEnd = a.end;
            a.end = { x: a.baseStart.x, y: a.baseStart.y, z: a.baseStart.z, scale: 1, rotX: a.baseStart.rx, rotY: a.baseStart.ry, rotZ: a.baseStart.rz };
            a.baseStart = cur;
          } else {
            a.start = a.baseStart;
          }
          a.t = 0;
          a.started = false;
          a.repeat -= 1;
          continue;
        }
        this.animations.splice(i, 1);
        a.onComplete && a.onComplete();
        a.resolve();
      }
    }
  }

  private stepEffects(dt: number) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const done = this.effects[i].update(dt);
      if (done) {
        const eff = this.effects.splice(i, 1)[0];
        eff.resolve();
      }
    }
  }

  on(event: EventName, handler: (scene: TriAxisScene) => void) {
    if (event === 'ready') this.readyCallbacks.push(handler);
    if (event === 'tick') this.tickCallbacks.push(() => handler(this));
    return this;
  }

  configureCamera(kind: CameraKind, opts: { fov?: number }) {
    if (kind === 'perspective') {
      if (opts.fov) this.camera.fov = opts.fov;
      this.camera.updateProjectionMatrix();
    }
    return this;
  }

  addCube(params: PrimitiveParams = {}) {
    const size = params.size ?? 1;
    const color = params.color ?? '#00aaff';
    const material = params.material === 'phong' ? new MeshPhongMaterial({ color }) : new MeshBasicMaterial({ color });
    const geom = new BoxGeometry(size, size, size);
    const mesh = new Mesh(geom, material);
    const pos = params.position ?? [0, 0, 0];
    mesh.position.set(pos[0], pos[1], pos[2]);
    const id = params.id ?? `cube-${cryptoRandom()}`;
    mesh.name = id;
    this.scene.add(mesh);
    return new ObjectHandle(mesh, this, id);
  }

  addSphere(params: PrimitiveParams = {}) {
    const size = params.size ?? 1;
    const color = params.color ?? '#ffaa00';
    const material = params.material === 'phong' ? new MeshPhongMaterial({ color }) : new MeshBasicMaterial({ color });
    const geom = new SphereGeometry(size, 32, 16);
    const mesh = new Mesh(geom, material);
    const pos = params.position ?? [0, 0, 0];
    mesh.position.set(pos[0], pos[1], pos[2]);
    const id = params.id ?? `sphere-${cryptoRandom()}`;
    mesh.name = id;
    this.scene.add(mesh);
    return new ObjectHandle(mesh, this, id);
  }

  addPlane(params: PrimitiveParams = {}) {
    const width = params.width ?? params.size ?? 1;
    const height = params.height ?? params.size ?? 1;
    const color = params.color ?? '#cccccc';
    const material = params.material === 'phong' ? new MeshPhongMaterial({ color, side: 2 }) : new MeshBasicMaterial({ color });
    const geom = new PlaneGeometry(width, height);
    const mesh = new Mesh(geom, material);
    const pos = params.position ?? [0, 0, 0];
    mesh.position.set(pos[0], pos[1], pos[2]);
    const id = params.id ?? `plane-${cryptoRandom()}`;
    mesh.name = id;
    this.scene.add(mesh);
    return new ObjectHandle(mesh, this, id);
  }

  loadModel(url: string) {
    const loader = new GLTFLoader();
    return new Promise<ObjectHandle>((resolve, reject) => {
      loader.load(url, gltf => {
        const root = gltf.scene;
        const id = `model-${cryptoRandom()}`;
        root.name = id;
        this.scene.add(root);
        resolve(new ObjectHandle(root, this, id));
      }, undefined, err => reject(err));
    });
  }

  getObject(id: string) {
    const obj = this.scene.getObjectByName(id) as Object3D | null;
    if (!obj) return null;
    return new ObjectHandle(obj, this, id);
  }

  registerClick(obj: Object3D, id: string, handler: (ev: { id: string }) => void) {
    this.clickHandlers.set(obj, { id, handler });
  }

  tween(obj: Object3D, target: TweenTarget) {
    const start = {
      x: obj.position.x,
      y: obj.position.y,
      z: obj.position.z,
      sx: obj.scale.x,
      sy: obj.scale.y,
      sz: obj.scale.z,
      rx: obj.rotation.x,
      ry: obj.rotation.y,
      rz: obj.rotation.z,
      opacity: ((obj as any).material && typeof (obj as any).material.opacity === 'number') ? (obj as any).material.opacity : undefined,
      color: ((obj as any).material && (obj as any).material.color) ? (obj as any).material.color.clone() : undefined
    };
    const ease = target.easing ?? defaults.tween.easing;
    const dur = (target.duration ?? defaults.tween.duration) / 1000;
    if (dur <= 0) {
      const nx = target.x ?? start.x;
      const ny = target.y ?? start.y;
      const nz = target.z ?? start.z;
      const ns = target.scale ?? 1;
      const rx = target.rotX ?? start.rx;
      const ry = target.rotY ?? start.ry;
      const rz = target.rotZ ?? start.rz;
      obj.position.set(nx, ny, nz);
      obj.scale.set(ns * start.sx, ns * start.sy, ns * start.sz);
      obj.rotation.set(rx, ry, rz);
      if (target.opacity !== undefined) {
        for (const m of this.getMaterials(obj)) {
          (m as any).transparent = true;
          (m as any).opacity = target.opacity as number;
        }
      }
      if (target.color !== undefined) {
        for (const m of this.getMaterials(obj)) {
          if ((m as any).color) (m as any).color.set(target.color as string);
        }
      }
      return Promise.resolve();
    }
    return new Promise<void>(resolve => {
      this.animations.push({ obj, start, baseStart: start, end: target, t: 0, d: dur, easing: ease, delay: (target.delay ?? 0) / 1000, repeat: target.repeat ?? 0, yoyo: target.yoyo ?? false, started: false, onStart: target.onStart, onUpdate: target.onUpdate, onComplete: target.onComplete, resolve });
    });
  }

  private getMaterials(obj: Object3D) {
    const mats: any[] = [];
    const visit = (o: any) => {
      if (o.material) mats.push(o.material);
      if (o.children) for (const c of o.children) visit(c);
    };
    visit(obj as any);
    return mats;
  }

  cancelTweens(obj?: Object3D) {
    if (!obj) { this.animations.length = 0; return; }
    for (let i = this.animations.length - 1; i >= 0; i--) if (this.animations[i].obj === obj) this.animations.splice(i, 1);
  }

  cancelEffects(obj?: Object3D) {
    if (!obj) { this.effects.length = 0; return; }
    for (let i = this.effects.length - 1; i >= 0; i--) if (this.effects[i].obj === obj) this.effects.splice(i, 1);
  }

  pauseAnimations() { this.animationsPaused = true; }
  resumeAnimations() { this.animationsPaused = false; }

  oscillate(obj: Object3D, params: { axis: 'x' | 'y' | 'z'; amplitude: number; frequency: number; duration: number }) {
    const axis = params.axis;
    const base = obj.position[axis];
    let time = 0;
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        time += dt;
        const v = base + params.amplitude * Math.sin(2 * Math.PI * params.frequency * time);
        obj.position[axis] = v;
        return time >= params.duration;
      };
      this.effects.push({ update, resolve });
    });
  }

  spring(obj: Object3D, params: SpringParams) {
    const k = params.stiffness ?? 120;
    const c = params.damping ?? 18;
    const m = params.mass ?? 1;
    const toX = params.to.x ?? obj.position.x;
    const toY = params.to.y ?? obj.position.y;
    const toZ = params.to.z ?? obj.position.z;
    let vx = 0, vy = 0, vz = 0;
    let t = 0;
    const dmax = (params.durationMax ?? 2000) / 1000;
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const ax = (-k * (obj.position.x - toX) - c * vx) / m;
        const ay = (-k * (obj.position.y - toY) - c * vy) / m;
        const az = (-k * (obj.position.z - toZ) - c * vz) / m;
        vx += ax * dt; vy += ay * dt; vz += az * dt;
        obj.position.x += vx * dt;
        obj.position.y += vy * dt;
        obj.position.z += vz * dt;
        const done = (Math.abs(obj.position.x - toX) < 1e-3 && Math.abs(vx) < 1e-3)
          && (Math.abs(obj.position.y - toY) < 1e-3 && Math.abs(vy) < 1e-3)
          && (Math.abs(obj.position.z - toZ) < 1e-3 && Math.abs(vz) < 1e-3);
        return done || t >= dmax;
      };
      this.effects.push({ update, resolve });
    });
  }

  zoomTo(fov: number, duration: number, easingFn?: EasingFn) {
    const start = this.camera.fov;
    let t = 0;
    const d = duration / 1000;
    const ez = easingFn ?? (v => v);
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const k = ez(Math.min(1, t / d));
        this.camera.fov = start + (fov - start) * k;
        this.camera.updateProjectionMatrix();
        return t >= d;
      };
      this.effects.push({ update, resolve });
    });
  }

  dollyTo(pos: [number, number, number], duration: number, easingFn?: EasingFn) {
    return this.tween(this.camera, { x: pos[0], y: pos[1], z: pos[2], duration, easing: easingFn });
  }

  lookAtTo(target: [number, number, number], duration: number, easingFn?: EasingFn) {
    const start = new Vector3();
    const end = new Vector3(target[0], target[1], target[2]);
    this.camera.getWorldDirection(start);
    let t = 0;
    const d = duration / 1000;
    const ez = easingFn ?? (v => v);
    const origin = this.camera.position.clone();
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const k = ez(Math.min(1, t / d));
        const dir = start.clone().lerp(end.clone().sub(origin).normalize(), k);
        const look = origin.clone().add(dir);
        this.camera.lookAt(look);
        return t >= d;
      };
      this.effects.push({ update, resolve });
    });
  }

  cameraOrbitAround(obj: Object3D, params: { radius?: number; speed?: number; duration: number }) {
    const center = obj.position.clone();
    const radius = params.radius ?? this.camera.position.distanceTo(center);
    const speed = params.speed ?? 0.5;
    let t = 0;
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const angle = t * speed * 2 * Math.PI;
        const x = center.x + radius * Math.cos(angle);
        const z = center.z + radius * Math.sin(angle);
        this.camera.position.set(x, this.camera.position.y, z);
        this.camera.lookAt(center);
        return t >= params.duration / 1000;
      };
      this.effects.push({ update, resolve, obj });
    });
  }

  objectOrbitAround(obj: Object3D, params: { center: [number, number, number]; radius?: number; speed?: number; axis?: 'x' | 'y' | 'z'; duration: number }) {
    const center = new Vector3(params.center[0], params.center[1], params.center[2]);
    const radius = params.radius ?? obj.position.distanceTo(center);
    const speed = params.speed ?? 0.5;
    const axis = params.axis ?? 'y';
    let t = 0;
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const angle = t * speed * 2 * Math.PI;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        let x = obj.position.x, y = obj.position.y, z = obj.position.z;
        if (axis === 'y') { x = center.x + radius * cos; z = center.z + radius * sin; y = center.y; }
        else if (axis === 'x') { y = center.y + radius * cos; z = center.z + radius * sin; x = center.x; }
        else { x = center.x + radius * cos; y = center.y + radius * sin; z = center.z; }
        obj.position.set(x, y, z);
        return t >= params.duration / 1000;
      };
      this.effects.push({ update, resolve, obj });
    });
  }

  followBezier(obj: Object3D, points: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], duration: number, easingFn?: EasingFn) {
    const p0 = new Vector3(points[0][0], points[0][1], points[0][2]);
    const p1 = new Vector3(points[1][0], points[1][1], points[1][2]);
    const p2 = new Vector3(points[2][0], points[2][1], points[2][2]);
    const p3 = new Vector3(points[3][0], points[3][1], points[3][2]);
    let t = 0;
    const d = duration / 1000;
    const ez = easingFn ?? (v => v);
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const k = ez(Math.min(1, t / d));
        const u = 1 - k;
        const uu = u * u, uuu = uu * u;
        const kk = k * k, kkk = kk * k;
        const pos = new Vector3(0, 0, 0);
        pos.add(p0.clone().multiplyScalar(uuu));
        pos.add(p1.clone().multiplyScalar(3 * uu * k));
        pos.add(p2.clone().multiplyScalar(3 * u * kk));
        pos.add(p3.clone().multiplyScalar(kkk));
        obj.position.copy(pos);
        return t >= d;
      };
      this.effects.push({ update, resolve });
    });
  }

  spriteSheet(obj: Object3D, params: { cols: number; rows: number; fps?: number; duration: number }) {
    const mat: any = (obj as any).material;
    if (!mat || !mat.map) return Promise.resolve();
    const map = mat.map;
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    map.repeat.set(1 / params.cols, 1 / params.rows);
    const fps = params.fps ?? 12;
    let t = 0;
    let frame = 0;
    const d = params.duration / 1000;
    return new Promise<void>(resolve => {
      const update = (dt: number) => {
        t += dt;
        const totalFrames = Math.floor(d * fps);
        const nextFrame = Math.min(totalFrames, Math.floor(t * fps));
        if (nextFrame !== frame) {
          frame = nextFrame;
          const col = frame % params.cols;
          const row = Math.floor(frame / params.cols) % params.rows;
          map.offset.set(col / params.cols, row / params.rows);
        }
        return t >= d;
      };
      this.effects.push({ update, resolve });
    });
  }

  addImage(url: string, params: { size?: number; position?: [number, number, number]; id?: string; doubleSide?: boolean; backTexture?: string; backTint?: string } = {}) {
    return new Promise<ObjectHandle>((resolve, reject) => {
      const loadTex = (u: string) => new Promise<any>((res, rej) => this.textureLoader.load(u, t => res(t), undefined, rej));
      loadTex(url).then(async tex => {
        const size = params.size ?? 1;
        const aspect = tex.image && tex.image.width ? tex.image.width / tex.image.height : 1;
        const geom = new PlaneGeometry(size * aspect, size);
        const pos = params.position ?? [0, 0, 0];
        const id = params.id ?? `image-${cryptoRandom()}`;

        if (params.backTexture || params.backTint) {
          const group = new Object3D();
          const frontMat = new MeshPhongMaterial({ map: tex, transparent: true, side: 0 });
          const front = new Mesh(geom, frontMat);
          front.name = id + '-front';
          front.position.set(0, 0, 0);
          group.add(front);

          let backMat: MeshPhongMaterial;
          if (params.backTexture) {
            const backTex = await loadTex(params.backTexture);
            backMat = new MeshPhongMaterial({ map: backTex, transparent: true, side: 0 });
          } else {
            backMat = new MeshPhongMaterial({ color: params.backTint ?? '#111111', transparent: true, side: 0 });
          }
          const back = new Mesh(geom, backMat);
          back.name = id + '-back';
          back.rotation.y = Math.PI;
          back.position.set(0, 0, 0);
          group.add(back);

          group.position.set(pos[0], pos[1], pos[2]);
          group.name = id;
          this.scene.add(group);
          resolve(new ObjectHandle(group, this, id));
        } else {
          const mat = new MeshPhongMaterial({ map: tex, transparent: true, side: (params.doubleSide ?? true) ? 2 : 0 });
          const mesh = new Mesh(geom, mat);
          mesh.position.set(pos[0], pos[1], pos[2]);
          mesh.name = id;
          this.scene.add(mesh);
          resolve(new ObjectHandle(mesh, this, id));
        }
      }).catch(err => reject(err));
    });
  }
}

function cryptoRandom() {
  return Math.random().toString(36).slice(2, 8);
}

const defaults = {
  tween: { duration: 1000, easing: easing.linear }
};

export const TriAxis = {
  init(target: string | HTMLCanvasElement, options?: InitOptions) {
    const canvas = typeof target === 'string' ? (document.querySelector(target) as HTMLCanvasElement | null) : target;
    if (!canvas) throw new Error('Canvas introuvable');
    return new TriAxisScene(canvas, options);
  },
  easing,
  scrollAnimator: (source?: Window | HTMLElement, options?: { smoothing?: number }) => new ScrollAnimator(source, options),
  animations: {
    pulse,
    shake,
    float,
    fadeIn,
    fadeOut,
    spin,
    hover,
    bounce,
    colorFlash,
    popIn,
    popOut,
    tilt,
    zoomPulse,
    flip,
    followPath,
    Timeline
  },
  scroll: {
    animator: (source?: Window | HTMLElement, options?: { smoothing?: number }) => new ScrollAnimator(source, options),
    parallax: scrollParallax,
    reveal: scrollReveal,
    cameraSections,
    cameraRail,
    imageDepth
  },
  configure(config: Partial<{ tween: Partial<{ duration: number; easing: EasingFn }> }>) {
    if (config.tween) {
      if (config.tween.duration !== undefined) defaults.tween.duration = config.tween.duration;
      if (config.tween.easing !== undefined) defaults.tween.easing = config.tween.easing;
    }
  }
};

export type { InitOptions, PrimitiveParams, ObjectHandle };
export { Timeline, pulse, shake, float, fadeIn, fadeOut, spin, hover, bounce, colorFlash, popIn, popOut, followPath };
export { ScrollAnimator, scrollParallax, scrollReveal, cameraSections, cameraRail };