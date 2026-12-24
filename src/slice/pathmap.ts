// Where the gifts of a path stand on the stone, and the channels between them. The baker cuts the channels from this and the screen fills them from it.
import { WAYS } from '../sim/ways.ts';
/** Size of the stone. */
export const SW = 300, SH = 212;
/** Middle of each frame: the heart on the left, then a column for every row of gifts. What stands close together is one choice. */
export const SEATS: Record<string, [number, number]> = { h_line: [30, 106], h_roll: [92, 62], h_rest: [92, 150], h_shadow: [152, 84], h_slab: [152, 128], h_follow: [212, 24], h_calm: [212, 84], h_rite: [212, 128], h_day: [212, 188], h_block: [270, 84], h_twin: [270, 128] };
/** The upright channel behind each column: across, and from where to where. */
export const GUTTERS: [number, number, number][] = [0, 1, 2, 3].map(k => { const w = WAYS[0], on = (r: number) => (r ? w.gifts.filter(g => g.row === r).map(g => SEATS[g.id][1]) : [SEATS[w.heart.id][1]]), y = [...on(k), ...on(k + 1)]; return [[61, 122, 182, 241][k], Math.min(...y), Math.max(...y)]; });
/** Half a frame. */ export const HALF = 17;
/** The short channel into a frame and the one out of it: from, to, height. */
export const into = (id: string, row: number): [number, number, number] => [GUTTERS[row - 1][0], SEATS[id][0] - HALF, SEATS[id][1]];
export const outof = (id: string, row: number): [number, number, number] | null => (GUTTERS[row] ? [SEATS[id][0] + HALF, GUTTERS[row][0], SEATS[id][1]] : null);
