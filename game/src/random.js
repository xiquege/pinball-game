// Neon Harbor Pinball — a tiny seeded RNG so a ?seed=N run plays the
// same attract-mode drift every time. The game itself is skill, not
// chance, so this only feeds sparkles, particles and the title demo.
export function createRandom(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one of `items` with the seeded RNG. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
