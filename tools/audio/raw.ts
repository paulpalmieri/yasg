// Fetches raw foley from ElevenLabs: one object, one action, several takes per recording. Never finished effects.
// Skips files that exist. The key is read from the environment only; in a cloud session it is a network secret that is added to the request outside the machine. usage: node tools/audio/raw.ts [name...]
import fs from 'node:fs';
const KEY = process.env.ELEVENLABS_API_KEY; if (!KEY && process.env.CLAUDE_CODE_REMOTE !== 'true') { console.error('ELEVENLABS_API_KEY is not set'); process.exit(1); }
const mic = 'Raw foley recording, close microphone, dead quiet room, no reverb, no music, no processing.';
const note = 'Professional orchestral sample library recording, one single sustained note, constant pitch, no melody, no chord changes, no percussion, dry studio, high quality.', hit = 'Professional percussion sample library recording, single isolated hits, no rhythm, no other instruments, high quality studio.';
const RAW: Record<string, [number, string]> = {
  bone: [5, `${mic} Dry chicken bones snapped by hand, one at a time, seven separate snaps with pauses.`],
  bonefall: [4, `${mic} A handful of dry bones dropped onto a flagstone, three separate drops with pauses.`],
  whoosh: [5, `${mic} A thick wooden pole swung hard through the air, six separate swings with pauses, no impact.`],
  cloth: [4, `${mic} A heavy wool cloak snapped and pulled quickly, five separate movements with pauses.`],
  boot: [4, `${mic} Leather boots on gritty stone, seven separate slow steps.`],
  chain: [4.5, `${mic} A heavy rusty iron chain dragged slowly across stone, then dropped.`],
  bow: [4, `${mic} An old wooden bow drawn slowly, wood and string creaking under strain, held, then one release.`],
  wet: [4, `${mic} A knife stabbed into a cabbage and wet leather, six separate stabs with pauses.`],
  ice: [4, `${mic} Thin sheet ice on a puddle cracked underfoot, six separate cracks with pauses.`],
  torch: [4, `${mic} An oil soaked rag torch lit, soft whump, then swung twice.`],
  slab: [5, `${mic} A heavy stone slab dragged a short way, then dropped onto stone.`],
  breath: [5, `${mic} A person breathing in sharply through the mouth, then out, five separate breaths, no voice.`],
  grunt: [3, `${mic} A man has the wind knocked out of him, three separate short breathy grunts with pauses.`],
  book: [3, `${mic} A thick old leather book closed firmly, then a wooden lid pressed shut, four separate soft thuds.`],
  hum: [4, `${mic} One man holding a very low throat hum on a single note, dark and steady.`],
  cloth2: [4, `${mic} Heavy canvas sheet flapped hard once, five separate flaps with pauses.`],
  breath2: [5, `${mic} Loud close breaths, a person gasping air in through an open mouth, five separate gasps with pauses, no voice.`],
  exhale: [4, `${mic} Loud close long breaths out through an open mouth, like fogging a window, three separate breaths, no voice.`],
  plate: [4, `${mic} A dented steel breastplate over leather hit with a wooden mallet, dull and damped, six separate hits with pauses.`],
  bone2: [4, `${mic} Thick dry branches and celery broken by hand, six separate crunchy breaks with pauses.`],
  earth: [4, `${mic} A hand digging and pushing up through gravel and dry soil, four separate movements with pauses.`],
  // Wrath only
  choir: [6, 'A huge church choir of men and women sings one sustained open "ah" chord at full voice, fortissimo. Sudden start, held steady for the whole recording. No melody, no words, no instruments, no percussion.'],
  monks: [5, 'Forty monks chant one long low "oh" note in unison at full chest voice, powerful and dark. Sudden start, held steady. No melody, no instruments.'],
  organ: [5, 'Enormous cathedral pipe organ, full organ with the lowest pedal pipes, one massive sustained power chord held steady. Sudden start. No melody.'],
  thunder: [5, 'Lightning strikes a few metres away: one violent sharp crack, then an enormous deep rolling boom. No rain, no wind, no music.'],
  // Single notes and single hits for the score. The music itself is written in score.ts; these are only its instruments.
  n_cello: [6, `${note} Solo cello, one long low D on the open string, slow heavy bow, rich and woody, no vibrato.`],
  n_cello2: [6, `${note} Solo cello, one long A in the middle of its range, expressive slow bow, gentle vibrato.`],
  n_bass: [6, `${note} A section of eight double basses, one long very low D in unison, dark and powerful.`],
  n_strings: [6, `${note} A full orchestral string section, one long D in unison in the middle register, warm and intense, slow bows.`],
  n_high: [6, `${note} Orchestral violins, one long quiet high A in unison, tense tremolo.`],
  n_short: [5, `${note} Orchestral cellos and basses, six separate very short hard staccato strokes on the same low D, with pauses between them.`],
  n_taiko: [8, `${hit} An enormous taiko drum hit with heavy wooden sticks, five separate single hits, two seconds apart, each ringing out.`],
  n_bassdrum: [8, `${hit} A huge orchestral bass drum struck with a soft felt mallet, five separate single hits, each ringing out.`],
  n_tom: [6, `${hit} Low floor toms and frame drums played by an ensemble in unison, six separate single hits with pauses.`],
  rope: [4, `${mic} A thick hemp rope and old wooden beam creaking slowly under a great weight.`],
};
const dir = 'tools/audio/raw/'; fs.mkdirSync(dir, { recursive: true }); const H: Record<string, string> = { 'content-type': 'application/json', ...(KEY ? { 'xi-api-key': KEY } : {}) };
const used = async () => { const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: H }); const d: any = await r.json(); return [d.character_count, d.character_limit]; };
const want = process.argv.slice(2), todo = Object.entries(RAW).filter(([n]) => (!want.length || want.includes(n)) && !fs.existsSync(dir + n + '.mp3')); const [a] = await used(); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = todo.shift()); ) { const [n, [d, text]] = j; for (let i = 0; ; i++) { const r = await fetch('https://api.elevenlabs.io/v1/sound-generation', { method: 'POST', headers: H, body: JSON.stringify({ text, duration_seconds: d, prompt_influence: .6 }) }); if (r.ok) { fs.writeFileSync(dir + n + '.mp3', Buffer.from(await r.arrayBuffer())); console.log('ok', n, d + 's'); break; } if (r.status === 429 && i < 5) { await new Promise(q => setTimeout(q, 3000 * (i + 1))); continue; } bad++; console.log('FAILED', n, r.status, (await r.text()).slice(0, 200).replaceAll(KEY, '***')); break; } } }));
const [b, lim] = await used(); console.log(`credits used ${b - a}, left ${lim - b}${bad ? `, ${bad} failed` : ''}`);
