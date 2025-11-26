export type EasingFn = (t: number) => number;

export const linear: EasingFn = t => t;

export const quadIn: EasingFn = t => t * t;
export const quadOut: EasingFn = t => t * (2 - t);
export const quadInOut: EasingFn = t => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

export const cubicIn: EasingFn = t => t * t * t;
export const cubicOut: EasingFn = t => --t * t * t + 1;
export const cubicInOut: EasingFn = t => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1);

export const quartIn: EasingFn = t => t * t * t * t;
export const quartOut: EasingFn = t => 1 - --t * t * t * t;
export const quartInOut: EasingFn = t => (t < 0.5 ? 8 * t * t * t * t : 1 - 8 * --t * t * t * t);

export const quintIn: EasingFn = t => t * t * t * t * t;
export const quintOut: EasingFn = t => 1 + --t * t * t * t * t;
export const quintInOut: EasingFn = t => (t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * --t * t * t * t * t);

export const sineIn: EasingFn = t => 1 - Math.cos((t * Math.PI) / 2);
export const sineOut: EasingFn = t => Math.sin((t * Math.PI) / 2);
export const sineInOut: EasingFn = t => -(Math.cos(Math.PI * t) - 1) / 2;

export const expoIn: EasingFn = t => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1)));
export const expoOut: EasingFn = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const expoInOut: EasingFn = t => (t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);

export const circIn: EasingFn = t => 1 - Math.sqrt(1 - t * t);
export const circOut: EasingFn = t => Math.sqrt(1 - --t * t);
export const circInOut: EasingFn = t => (t < 0.5 ? (1 - Math.sqrt(1 - 4 * t * t)) / 2 : (Math.sqrt(1 - (2 * t - 2) * (2 * t - 2)) + 1) / 2);

export const backIn: EasingFn = t => {
  const s = 1.70158;
  return t * t * ((s + 1) * t - s);
};
export const backOut: EasingFn = t => {
  const s = 1.70158;
  return --t * t * ((s + 1) * t + s) + 1;
};
export const backInOut: EasingFn = t => {
  const s = 1.70158 * 1.525;
  return (t *= 2) < 1 ? 0.5 * (t * t * ((s + 1) * t - s)) : 0.5 * ((t -= 2) * t * ((s + 1) * t + s) + 2);
};

export const elasticIn: EasingFn = t => (t === 0 || t === 1 ? t : -Math.pow(2, 10 * (t - 1)) * Math.sin(((t - 1.1) * 5 * Math.PI)));
export const elasticOut: EasingFn = t => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t - 0.1) * 5 * Math.PI) + 1);
export const elasticInOut: EasingFn = t => {
  if (t === 0 || t === 1) return t;
  t *= 2;
  if (t < 1) return -0.5 * Math.pow(2, 10 * (t - 1)) * Math.sin(((t - 1.1) * 5 * Math.PI));
  return Math.pow(2, -10 * (t - 1)) * Math.sin(((t - 1.1) * 5 * Math.PI)) * 0.5 + 1;
};

export const bounceOut: EasingFn = t => {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  else if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  else if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  else return n1 * (t -= 2.625 / d1) * t + 0.984375;
};
export const bounceIn: EasingFn = t => 1 - bounceOut(1 - t);
export const bounceInOut: EasingFn = t => (t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2);

export const easing = {
  linear,
  quadIn,
  quadOut,
  quadInOut,
  cubicIn,
  cubicOut,
  cubicInOut,
  quartIn,
  quartOut,
  quartInOut,
  quintIn,
  quintOut,
  quintInOut,
  sineIn,
  sineOut,
  sineInOut,
  expoIn,
  expoOut,
  expoInOut,
  circIn,
  circOut,
  circInOut,
  backIn,
  backOut,
  backInOut,
  elasticIn,
  elasticOut,
  elasticInOut,
  bounceIn,
  bounceOut,
  bounceInOut
};