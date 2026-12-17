// Light, sky and air for each time of day, then what each kind of weather does to it.
// The viewer stands northwest of Mount Hood looking southeast, so the sun rises behind the
// mountain, crosses on the right and sets behind the viewer.
// Colours are linear light, not sRGB. Directions: +x right, +y up, +z into the picture.

const dir = (az, el) => {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
};

const BASE = {
  uOver: 0,
  uOverA: [0, 0, 0],
  uOverB: [0, 0, 0],
  uStars: 0,
  uMoon: [0, 0, 0.03, 0],
  uGlowA: [0, 0, 0],
  uGlowB: [0, 0, 0],
  uFogSun: [0, 0, 0],
  uSnow: 0,
  saturation: 1,
  bloom: 0.1,
};

const TIMES = {
  // The sun comes up behind the mountain, as it does seen from Portland.
  sunrise: {
    uSun: dir(18.5, 6.5),
    uGlowDir: dir(16.6, 4.3),
    uSunCol: [6.4, 3.0, 1.15],
    uAmbUp: [0.36, 0.4, 0.6],
    uAmbDown: [0.12, 0.09, 0.1],
    uZen: [0.075, 0.165, 0.4],
    uMid: [0.4, 0.4, 0.5],
    uHor: [1.05, 0.56, 0.28],
    uGlowA: [1.5, 0.62, 0.16],
    uGlowB: [9.0, 5.6, 2.4],
    uFogCol: [0.34, 0.25, 0.27],
    uFogSun: [1.25, 0.55, 0.17],
    uFogBeta: [0.026, 0.031, 0.04],
    uMist: [0.95, 0.1, 0.065],
    uMistCol: [0.62, 0.42, 0.34],
    exposure: 0.74,
    bloom: 0.16,
    saturation: 1.06,
    clouds: { cover: 0.39, dense: 0.8, high: 0.8, gain: 0.6 },
  },
  day: {
    uSun: dir(82, 33),
    uGlowDir: dir(82, 33),
    uSunCol: [5.6, 4.9, 4.0],
    uAmbUp: [0.34, 0.5, 0.8],
    uAmbDown: [0.1, 0.11, 0.1],
    uZen: [0.085, 0.215, 0.53],
    uMid: [0.22, 0.42, 0.78],
    uHor: [0.6, 0.76, 0.94],
    uFogCol: [0.36, 0.52, 0.78],
    uFogBeta: [0.011, 0.018, 0.033],
    uMist: [0, 0, 0.1],
    uMistCol: [0.7, 0.8, 0.9],
    exposure: 0.78,
    saturation: 1.04,
    clouds: { cover: 0.43, dense: 1.1, high: 0.3 },
  },
  // Last light from behind the viewer: alpenglow on the snow.
  sunset: {
    uSun: dir(124, 7.5),
    uGlowDir: dir(124, 7.5),
    uSunCol: [8.2, 2.75, 1.0],
    uAmbUp: [0.46, 0.46, 0.74],
    uAmbDown: [0.2, 0.14, 0.17],
    uZen: [0.06, 0.115, 0.34],
    uMid: [0.34, 0.27, 0.47],
    uHor: [0.98, 0.47, 0.36],
    uFogCol: [0.36, 0.25, 0.4],
    uFogBeta: [0.019, 0.026, 0.037],
    uMist: [0.35, 0.1, 0.06],
    uMistCol: [0.44, 0.31, 0.44],
    exposure: 0.9,
    saturation: 1.08,
    clouds: { cover: 0.41, dense: 0.8, high: 0.9, gain: 0.72 },
  },
  night: {
    uSun: dir(78, 36),
    uGlowDir: dir(78, 36),
    uSunCol: [0.3, 0.4, 0.62],
    uAmbUp: [0.03, 0.045, 0.085],
    uAmbDown: [0.008, 0.011, 0.02],
    uZen: [0.0065, 0.012, 0.032],
    uMid: [0.014, 0.026, 0.062],
    uHor: [0.04, 0.062, 0.115],
    uFogCol: [0.03, 0.046, 0.088],
    uFogBeta: [0.03, 0.036, 0.046],
    uMist: [0.6, 0.12, 0.07],
    uMistCol: [0.05, 0.072, 0.125],
    uStars: 1,
    uMoon: [0.76, 0.6, 0.03, 0.95],
    moonTall: [0.64, 0.86],
    exposure: 1.5,
    saturation: 0.95,
    bloom: 0.12,
    clouds: { cover: 0.36, dense: 0.7, high: 0.3 },
  },
};

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (a, k) => a.map((v) => v * k);
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// What an overcast sky looks like at each hour.
const GLOOM = {
  sunrise: { air: [0.56, 0.46, 0.45], lit: [0.98, 0.66, 0.46] },
  day: { air: [0.56, 0.62, 0.68], lit: [0.86, 0.91, 0.96] },
  sunset: { air: [0.38, 0.31, 0.45], lit: [0.8, 0.46, 0.52] },
  night: { air: [0.03, 0.04, 0.062], lit: [0.062, 0.078, 0.11] },
};

function weather(time, kind) {
  const t = { ...BASE, ...TIMES[time] };
  if (kind === 'sunny') return t;
  const g = GLOOM[time];
  const snow = kind === 'snowy';
  const air = snow ? mix(g.air, g.lit, 0.35) : mul(g.air, 0.86);
  const grey = Array(3).fill(lum(air));
  const cool = mix(air, grey, 0.12);
  return {
    ...t,
    uSunCol: mul(t.uSunCol, time === 'night' ? 0.14 : 0.06),
    uAmbUp: mul(mix(air, g.lit, 0.4), snow ? 1.25 : 1.1),
    uAmbDown: mul(air, snow ? 0.34 : 0.25),
    uZen: mul(air, 0.7),
    uMid: mul(air, 0.85),
    uHor: cool,
    uGlowA: [0, 0, 0],
    uGlowB: [0, 0, 0],
    uFogCol: cool,
    uFogSun: [0, 0, 0],
    uFogBeta: snow ? [0.05, 0.052, 0.056] : [0.105, 0.108, 0.113],
    uMist: snow ? [0.55, 0.14, 0.09] : [1.9, 0.22, 0.12],
    uMistCol: mix(cool, g.lit, 0.25),
    uOver: 1,
    uOverA: mul(cool, snow ? 0.8 : 0.58),
    uOverB: mix(cool, g.lit, snow ? 0.7 : 0.55),
    uStars: 0,
    uMoon: [0, 0, 0.03, 0],
    uSnow: snow ? 1 : 0,
    exposure: t.exposure * (time === 'night' ? 1.25 : snow ? 0.9 : 0.84),
    saturation: time === 'day' ? 0.9 : 1.08,
    bloom: 0.12,
    clouds: snow ? { cover: 0.43, dense: 0.35, high: 0 } : { cover: 0.5, dense: 0.5, high: 0 },
  };
}

export const TIME_NAMES = ['sunrise', 'day', 'sunset', 'night'];
export const WEATHER_NAMES = ['sunny', 'rainy', 'snowy'];
export const light = weather;
