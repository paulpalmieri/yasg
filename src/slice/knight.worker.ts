// Paints the knight beside the game, so that a slow computer never waits for him.
import { paint, type Ask } from '../../tools/bake/slice/knight.ts';
onmessage = (e: MessageEvent<{ key: string; ask: Ask }>) => { const p = paint(e.data.ask); (postMessage as (m: unknown, t: Transferable[]) => void)({ key: e.data.key, p }, [p.col.buffer as ArrayBuffer, p.nrm.buffer as ArrayBuffer, p.shade.buffer as ArrayBuffer]); };
