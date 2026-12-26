// Orders the recordings for the basic mix from ElevenLabs. One thing per recording, said plainly. Skips what is already here.
// The key is read from the environment only. It stops by itself before the credits given on the command line are used up.
// usage: node tools/audio/basics-raw.ts <most credits> [name...]
import fs from 'node:fs';

const KEY = process.env.ELEVENLABS_API_KEY;
const [cap, ...want] = process.argv.slice(2);
if (!KEY || !(Number(cap) > 0)) { console.error(KEY ? 'usage: basics-raw.ts <most credits> [name...]' : 'ELEVENLABS_API_KEY is not set'); process.exit(1); }

const dry = 'Dry close recording, no echo, no music, no voice.';
/** Two new characters for each sound, next to the one from the first version: sharp (light, bright, quick) and heavy (low, thick, solid). Then what the user asked for after listening. */
const SOUNDS: Record<string, [seconds: number, brief: string]> = {
  swing_sharp: [4.5, `A knight swings a slim steel longsword very fast through empty air: five single swings with a pause after each. Every one is a short bright cutting swish. Nothing is hit, no metal ring. ${dry}`],
  swing_heavy: [5, `A huge two-handed greatsword swung hard through empty air: five single swings with a pause after each. Every one is a thick low rush of air with real weight behind it, short. Nothing is hit, no metal ring. ${dry}`],
  hit_sharp: [4.5, `A sharp sword cuts through dry bone in one blow: six single hits with a pause after each. Very short: a hard crisp crack at the first instant, then nothing. No metal ring. ${dry}`],
  hit_heavy: [5, `A heavy greatsword chops deep into a body in leather armour: six single hits with a pause after each. Short punchy thud with a crunch in it, low and solid. No metal ring. ${dry}`],
  slam_sharp: [5, `Raw foley recording: a steel sword blade struck hard once against a stone slab, then two seconds of silence, then struck once again. Three separate short strikes. Each one is a violent hard crack at the first instant with a few stone chips, over in a third of a second. No ringing, no rumble. ${dry}`],
  slam_heavy: [6, `An enormous war hammer slams into a stone floor: four single blows with a long pause after each. A massive deep punch felt in the chest, the stone breaks, a short fall of rubble. No ringing. ${dry}`],
  dash_sharp: [4.5, `A heavy wool cloak snaps as a man lunges forward: six single lunges with a pause after each. A quick tight flap of cloth and air, very short. No footsteps. ${dry}`],
  dash_heavy: [4.5, `Raw foley recording: a heavy leather coat swung past the microphone once, very fast, then a second of silence, then once again. Five separate short swishes, each a low dark gust of air over in a third of a second. No footsteps, no flapping. ${dry}`],
  step_sharp: [5, `A knight in light armour walks on a gritty stone floor: eight single footsteps, slow, with a pause after each. Leather sole, fine grit, a faint rustle of chain mail. Close to the feet. ${dry}`],
  step_heavy: [5, `A knight in plate boots walks on flagstones: eight single footsteps, slow, with a pause after each. A deep solid footfall, a dull knock of iron and leather, no squeak. Close to the feet. ${dry}`],
  /* a dash through shadow: soft, dark, close to the ground, and gone. Nothing snaps and nothing lands */
  shadow_breath: [4.5, `Raw foley recording: a ghost rushes past the listener's ear once, very fast, then a second of silence, then once again. Five separate short rushes. Each is a dark hollow breath of air, soft at the start, gone in a third of a second. No words, no footsteps, no whistle. ${dry}`],
  shadow_smoke: [4.5, `Raw foley recording: a thick cloud of smoke is sucked away in an instant, then a second of silence, then once again. Five separate short sounds. Each is a soft dark puff that is pulled inwards and vanishes, over in a third of a second. No fire, no hiss, no click. ${dry}`],
  shadow_velvet: [4.5, `Raw foley recording: a very heavy velvet curtain swept once through the air close to the floor, then a second of silence, then once again. Five separate short sweeps. Each is muffled, dark and smooth, over in a third of a second. No snap, no flapping, no footsteps. ${dry}`],
  shadow_pull: [4.5, `Raw recording: air is sucked into a deep dark void and cut off, then a second of silence, then once again. Five separate short sounds. Each swells quickly from nothing, low and hollow, and stops dead with a soft thump of pressure. Under half a second each. ${dry}`],
  shadow_deep: [4.5, `Raw foley recording: one huge soft beat of a giant raven's wing, low and dark, then a second of silence, then once again. Five separate wing beats. Each is a deep push of air felt in the chest, with a little feather in it, over in a third of a second. No caw. ${dry}`],
  shadow_whisper: [4.5, `Raw recording: many faint whispers rush past in one instant like wind, no words, then a second of silence, then once again. Five separate short rushes. Each is a dark, breathy, unearthly swish that fades into nothing, under half a second. No speech, no scream. Dry close recording, no echo, no music.`],
  shadow_sand: [4.5, `Raw foley recording: a handful of fine black sand is thrown along a stone floor in one fast sweep, then a second of silence, then once again. Five separate short sweeps. Each is a soft dark grainy rush, low along the ground, over in a third of a second. ${dry}`],
  /* the third strike: weight first. No ringing steel */
  heavy_earth: [5, `Raw foley recording: a huge blunt weight dropped once on packed earth, then two seconds of silence, then once again. Three separate blows. Each is a very deep solid thud felt in the chest at the first instant, with a little dirt falling after it, over in half a second. No crack, no metal. ${dry}`],
  heavy_door: [5, `Raw foley recording: a massive oak church door slammed shut once, then two seconds of silence, then once again. Three separate slams. Each is a deep hard wooden boom at the first instant, over in half a second. No creak, no latch. ${dry}`],
  heavy_shield: [5, `Raw foley recording: a greatsword cleaves through a thick wooden shield and into the body behind it, once, then two seconds of silence, then once again. Three separate blows. Each is a brutal low chop with wood splitting, all at the first instant, over in half a second. No ringing, no scream. ${dry}`],
  heavy_drum: [5, `One single blow on an enormous low war drum with a soft heavy mallet, then two seconds of silence, then one blow again. Three separate blows. Each is a deep round boom with a hard front, choked by hand after half a second. ${dry}`],
  heavy_block: [5, `Raw foley recording: a heavy stone block falls flat on a stone floor once, then two seconds of silence, then once again. Three separate falls. Each is a dense low slam at the first instant with a short breath of dust and grit, over in half a second. No ringing, no rumble. ${dry}`],
  heavy_armour: [5, `Raw foley recording: a war hammer crushes a breastplate with a man inside, once, then two seconds of silence, then once again. Three separate blows. Each is a low, dull, crumpling crunch of thick iron with a deep thud under it, over in half a second. No ringing, no scream. ${dry}`],
  /* the night round you, and what happens in it */
  amb_dead: [18, `Field recording deep under an old graveyard at night: very far below, many sleeping dead stir and breathe, a low murmur without any words, earth shifting now and then. Dark, slow, barely there, one unbroken bed of sound at the same loudness from the first second to the last. No voice close by, no scream, no music, no tones.`],
  amb_leaves: [18, `Field recording in an abandoned graveyard at night: dry leaves and ash blown softly over gravestones in slow cold gusts, a thin wind in dead branches. Quiet, wide and lonely, one unbroken bed of sound at the same loudness from the first second to the last. No birds, no insects, no footsteps, no music.`],
  far_spade: [6, `Very far away across a graveyard at night, somebody digs a grave: three slow strokes of a spade into hard earth, each followed by earth falling. Distant, echoing off stone walls. Nothing else.`],
  far_monks: [7, `Very far away in the night a funeral procession of old monks passes, a low murmured chant in unison, half swallowed by wind and distance, fading in and fading out. No bells, no instruments. Nothing else.`],
  place_horn: [5, `One long low blast of a huge old war horn made of bone, blown once, far across a dark valley. Rough, breathy, ominous, with a long natural echo. No music, no melody, no drums, no bells.`],
  place_open: [5, `The ground of a graveyard breaks open: one deep crack in the earth, then stone grinds upwards for a second with grit falling, then a heavy stop. One single event that starts at once. No voice, no music, no bells.`],
  ready_flame: [4, `Raw recording: a great fire suddenly catches with one deep soft whoomp and a rising roar, then burns low and steady for a second. One single event that starts at once. No crackling wood, no music, no chime, no voice.`],
  ready_blade: [4, `Raw foley recording: a huge heavy sword is slowly lifted off a stone floor, one low rough scrape of thick iron that ends with leather gloves gripping tight. One single event that starts at once. No bright ringing, no music, no chime, no voice. ${dry}`],
  /* thirty sounds for anything (user request: "Keep your prompt to elevenlabs very simple", "varied in all things"). One thing, a few words, one event */
  sword_draw: [1.5, 'Sword pulled out of its sheath'],
  axe_throw: [1.5, 'Throwing axe spinning past'],
  whoosh_dark: [1, 'Fast dark whoosh'],
  whoosh_slow: [1.5, 'Slow heavy whoosh'],
  candle_out: [1, 'Candle blown out'],
  punch: [1, 'Hard punch to the body'],
  skull: [1, 'Skull crushed'],
  arrow_wood: [1, 'Arrow hits wood'],
  mud: [1, 'Boot stepping in thick mud'],
  impact: [2.5, 'Huge deep impact'],
  rocks: [2.5, 'Rocks tumbling down'],
  armour_fall: [2, 'Suit of armour falls on stone'],
  gate_slam: [2, 'Heavy iron gate slams shut'],
  fire_burst: [2, 'Big burst of fire'],
  match: [1.5, 'Match being lit'],
  quench: [2, 'Hot iron plunged into water'],
  ice_lake: [2.5, 'Ice cracking on a frozen lake'],
  splash: [1.5, 'Heavy splash in deep water'],
  drop: [1.5, 'Single water drop in a cave'],
  magic: [1.5, 'Dark magic burst'],
  coins: [1, 'Small bag of coins dropped'],
  lock: [1.5, 'Key turning in an old lock'],
  growl: [2, 'Deep growl of a huge beast'],
  roar: [2, 'Monster roar'],
  crows: [2.5, 'Crows taking off'],
  bats: [1.5, 'Bats flying past'],
  owl: [2.5, 'Owl hooting far away at night'],
  snake: [1, 'Snake hiss'],
  wail: [3, 'Ghost woman wailing far away'],
  warcry: [2, 'Army of men shouting once'],
};
const never = 'No choir, no organ, no bells, no chimes, no synthesizer, no cello.';
/** One key (D minor over a D that never moves) and one clock (64 beats a minute, or twice that), so that any layer fits any other. Eight bars are exactly 30 seconds; a ninth is recorded so that the end can ring into the start. */
const MUSIC: Record<string, string> = {
  pad: `Dark ambient bed for a ruined church at night. One unbroken open fifth, D and A, held from the first second to the last by hurdy-gurdy drone strings, soft low wooden flutes and very quietly bowed double basses. It breathes: slow swells that rise and sink, the grain of bow and breath, a wide stone room. No melody, no chord changes, no third in the chord, no rhythm, no percussion. ${never} At full level from the first second, no intro, no fade, no ending.`,
  tune_lute: `A lone lute in a ruined stone church at night. D minor, 4/4, strict tempo, 64 BPM, nine bars. One simple, sad melody that a listener could hum after hearing it once: four bars that ask, four bars that answer. Few notes, single plucked notes and no chords, long silences between the phrases, all of it at home on D. It begins on the very first beat, and in the last bar the final note rings out into silence. Only the lute, nothing else: no drone, no drums. ${never}`,
  tune_flute: `Solo low wooden flute, warm, breathy and close, playing without a break from the first second. D natural minor (D, E, F natural, G, A, B flat, C), 4/4, strict tempo, 64 BPM, nine bars. It starts at once on the very first beat with a simple, sad folk melody that a listener could hum after hearing it once. Four phrases of two bars each: the first asks, the second answers it lower, the third climbs to the highest note, the fourth comes home to D. Only one short breath between two phrases. Recorded in a stone church. Only the flute, nothing else: no drone, no drums, no accompaniment. ${never}`,
  strings: `Violas and double basses alone, D minor, 4/4, strict tempo, 128 BPM, eighteen bars. Quiet menace: short bowed eighth notes repeated on a low D without a pause, a soft accent on the first beat, now and then the violas touch F, G or A and fall back to D. Steady, tight, dry, close. No melody, no chord changes, no slowing down. No drums, no percussion. ${never} At full level from the very first beat, no intro, no fade, no ending.`,
};
const BARS = 9, BAR = 4 * 60 / 64;

const dir = 'tools/audio/raw/basics/';
fs.mkdirSync(dir, { recursive: true });
const headers = { 'xi-api-key': KEY, 'content-type': 'application/json' };
const used = async () => (await (await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers })).json()).character_count as number;
const post = async (path: string, body: object) => {
  for (let i = 0; ; i++) {
    const r = await fetch('https://api.elevenlabs.io/v1/' + path, { method: 'POST', headers, body: JSON.stringify(body) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 429 && i < 5) { await new Promise(q => setTimeout(q, 3000 * (i + 1))); continue; }
    throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  }
};

const start = await used();
/** What an order is expected to cost, from past bills. */
const guess = (name: string) => name in MUSIC ? BARS * BAR * 15 : SOUNDS[name][0] * 12;
const list: string[] = []; let planned = 0, failed = 0;
for (const name of [...Object.keys(SOUNDS), ...Object.keys(MUSIC)]) {
  if (want.length && !want.includes(name) || fs.existsSync(dir + name + '.mp3')) continue;
  if (planned + guess(name) > Number(cap)) { console.log('stopped before', name, '(credit limit)'); break; }
  planned += guess(name); list.push(name);
}
const order = async (name: string) => {
  try {
    const sound = SOUNDS[name];
    fs.writeFileSync(dir + name + '.mp3', sound
      ? await post('sound-generation?output_format=mp3_44100_192', { text: sound[1], duration_seconds: sound[0], prompt_influence: .6, model_id: 'eleven_text_to_sound_v3' })
      : await post('music?output_format=mp3_44100_192', { prompt: MUSIC[name], music_length_ms: Math.round(BARS * BAR * 1000), force_instrumental: true, model_id: 'music_v2_5' }));
    console.log('ok', name);
  } catch (e) { failed++; console.log('FAILED', name, String((e as Error).message).replaceAll(KEY, '***')); }
};
/* three at a time, so that a long list does not take minutes */
await Promise.all([0, 1, 2].map(async () => { while (list.length) await order(list.shift()!); }));
await new Promise(r => setTimeout(r, 4000));
console.log(`credits used ${await used() - start}${failed ? `, ${failed} failed` : ''}`);
