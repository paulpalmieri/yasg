// Measures the painter of the Exorcist's silver and the game that draws it share. No game code in here: the baker reads it too.
/** Headings of a bolt and of a comet, and how much of the ground's depth the eye sees. */
export const TURNS = 24, FLAT = .62;
/** The mirror: how wide the glass is from its middle, where it begins and ends over the floor, and where its sides start to lean in. */
export const PANE = { half: 8, low: 7, spring: 25, top: 41, /** The top of the iron. */ all: 53 };
/** Half the width of the glass this many pixels over the floor: straight sides, then a pointed arch. */
export const paneAt = (h: number) => {
  const { half, low, spring, top } = PANE; if (h < low || h > top) return 0; if (h <= spring) return half;
  // two circles that meet over the middle
  const H = top - spring, R = (half * half + H * H) / (2 * half), q = h - spring; return Math.max(0, Math.sqrt(R * R - q * q) - (R - half));
};
/** Pictures of the glass while its light goes by, and how fast. */
export const SHEEN = { n: 12, fps: 9 };
/** Tones of silver from the ink round it to white. */
export const TONES = ['#14102c', '#2c2454', '#6a5fb4', '#a9a7e6', '#dfe2ff', '#ffffff'];
/** Which of the headings this is. */
export const heading = (a: number) => ((Math.round(a / (Math.PI * 2 / TURNS)) % TURNS) + TURNS) % TURNS;
