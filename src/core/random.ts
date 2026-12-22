type Random = () => number;

/** Like Math.random, but the same seed always gives the same numbers (mulberry32). */
const seeded = (seed: number): Random => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export { seeded };
export type { Random };
