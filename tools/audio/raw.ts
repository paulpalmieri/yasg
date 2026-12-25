// Fetches raw foley from ElevenLabs: one object, one action, several takes per recording. Never finished effects.
// Skips files that exist. The key is read from the environment only; in a cloud session it is a network secret that is added to the request outside the machine. usage: node tools/audio/raw.ts [name...]
import fs from 'node:fs';
const KEY = process.env.ELEVENLABS_API_KEY; if (!KEY && process.env.CLAUDE_CODE_REMOTE !== 'true') { console.error('ELEVENLABS_API_KEY is not set'); process.exit(1); }
const mic = 'Raw foley recording, close microphone, dead quiet room, no reverb, no music, no processing.';
const note = 'Professional orchestral sample library recording, one single sustained note, constant pitch, no melody, no chord changes, no percussion, dry studio, high quality.', hit = 'Professional percussion sample library recording, single isolated hits, no rhythm, no other instruments, high quality studio.';
const play = 'Studio recording of real players, steady tempo from the first beat to the last, no fade in, no fade out.';
/** Seconds, what is recorded, and whether its end runs into its start. Everything you hear in the game is made from these recordings: nothing is synthesized. */
const RAW: Record<string, [number, string, boolean?]> = {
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
  n_taiko: [8, `${hit} An enormous taiko drum hit with heavy wooden sticks, five separate single hits, two seconds apart, each ringing out.`],
  n_bassdrum: [8, `${hit} A huge orchestral bass drum struck with a soft felt mallet, five separate single hits, each ringing out.`],
  n_tom: [6, `${hit} Low floor toms and frame drums played by an ensemble in unison, six separate single hits with pauses.`],
  rope: [4, `${mic} A thick hemp rope and old wooden beam creaking slowly under a great weight.`],
  // Pass 92: what used to be made in code is recorded too, and drums and voices are played as whole phrases, not put together from single hits.
  bell: [9, 'One single toll of an enormous old bronze church bell with a crack in it, heard from close by inside the bell tower. A hard iron strike, then a very low, dark, uneasy hum that rings out for a long time. Struck only once.'],
  blade: [5, `${mic} A long steel sword swung fast and hard through empty air, one swing at a time with a pause after each. Sharp rush of air, no impact, no metal ring.`],
  cane: [4, `${mic} A thin bamboo cane whipped very fast through the air close to the microphone: six separate, short, bright, hissing swishes with pauses. Only cut air, nothing is hit.`],
  gust: [5, `${mic} A big heavy blanket swept past the microphone, one slow deep whoosh of air at a time with a pause after each. No flapping, no voice.`],
  coals: [8, `${mic} A small wood fire burning low, coals ticking and snapping quietly, close by. Steady, no wind, no voices.`, true],
  spark: [5, `${mic} Electric arcs snapping between two iron rods, one short dry vicious crackle at a time with a pause after each. No hum.`],
  crack: [6, 'Lightning strikes a tree a few steps away, one violent dry crack at a time with a pause after each, every one short, with a hard low thud under it. No rain, no wind, no long rumble, no music.'],
  iron: [5, `${mic} An enormous rusty iron door slowly forced open, the metal groaning and juddering very low under its own weight. No squeal, no ringing.`],
  drag: [5, `${mic} A giant iron club dragged over rough flagstones, scraping, catching and jumping, faster and faster.`],
  clay: [4, `${mic} A big dry clay urn smashed on a stone floor, one urn at a time with a pause after each. Dull shards, no glass, no ringing.`],
  whip: [4, `${mic} A long leather bullwhip cracked outdoors, one loud crack at a time with a pause after each.`],
  hoof: [4, `${mic} Two heavy draught horses gallop past at full speed on cobblestones, iron shoes striking stone, close by. No neighing, no carriage.`],
  horse: [4, `${mic} A big horse blows hard through its nose, one angry snort at a time with a pause after each. No neighing, no hooves.`],
  hollow: [5, 'A ghost in a stone crypt sucks air in: one long, hoarse, hollow inhale, loud and close, rising from a low rasp to a cold rush, then it stops dead. A real human throat, no words, no music. Then the same again.'],
  /* the echo of the whole game: every sound is played into this room */ room: [4, 'One single very loud hard hand clap in the middle of an empty stone crypt with a high vault, then only its echo: a few hard slaps from the near walls and a dark tail dying away over two seconds. One clap, nothing else.'],
  mutter: [5, 'An old priest mutters a short dark word of two syllables in no known language, hoarse and low, close to the microphone, one word at a time with a pause after each. Dead quiet room, no echo, no music.'],
  page: [4, `${mic} One thick old parchment page of a very large book turned over by hand, one page at a time with a pause after each.`],
  pulse: [4, 'A human heart beating slowly, heard through a stethoscope: two soft deep thuds, a pause, two soft deep thuds. Nothing else.'],
  glass: [4, `${mic} A tall old church window smashed with a hammer, one window at a time, thick glass breaking low and falling on stone.`],
  // Places. Long, quiet, and nothing in them that you would notice coming round again.
  // What your blade does. These five carry the whole fight, so they are the hardest and driest recordings we have.
  cleave: [5, `${mic} A heavy butcher's cleaver chopped with full force through a rack of pork ribs on a thick wooden block: six separate chops with pauses. Very hard and fast, sharp crack of bone, wet crunch, deep wooden thump.`],
  clash: [5, `${mic} A heavy steel sword struck with full force into a leather covered steel shoulder plate: six separate hits with pauses. Hard, sharp, biting, short. Damped, no ringing, no hum.`],
  gore: [5, `${mic} A big axe sunk with full force into a hanging side of beef: five separate hits with pauses. Heavy wet thud, meat tearing, a rib snapping.`],
  smash: [5, `${mic} A sledgehammer smashes a dry old skeleton and a clay pot on a flagstone floor: four separate hits with pauses. Violent sharp burst, bones and shards flying and scattering on stone.`],
  maul: [5, `${mic} An enormous sledgehammer slammed onto a thick stone slab: four separate hits with pauses. Massive low impact, the stone cracks, short burst of rubble. No ringing.`],
  a_fire: [24, 'A small camp fire at night in a stone courtyard, close by. Wood burning low, soft irregular snaps and ticks, embers settling, a log shifting now and then. Calm and warm. No wind, no voices, no insects, no music.', true],
  a_night: [30, 'Night air in an abandoned graveyard on a hill. Slow, low wind moving through bare branches and broken stone arches, rising and falling, cold and wide and lonely. No whistling, no rain, no birds, no insects, no voices, no music.', true],
// Pass 96: a shrine that opens, and what a soul weighs
  shutter: [5, `${mic} Two small heavy oak shutters bound with iron on an old stone shrine: the iron latch snaps back, then both shutters swing open fast and knock against stone. Three separate times with pauses. No squeak, no ringing.`],
  risen: [5, `${mic} A heavy stone block is pushed up out of the ground, short rough grinding of stone on stone with grit falling, then it locks into place with one deep solid thud. Two separate times with a pause.`],
  // Pass 99: you grow. One moment, recorded for it. The hit is at once, the arrival about a second later
  grand1: [5, 'Level up in a dark medieval fantasy action game, epic and triumphant, cinematic orchestral hit: one colossal war drum strike at once, a fast powerful surge of full orchestra strings and low brass, then a huge heroic major chord lands with a second giant drum hit and rings out in a cathedral. Grand, warm, powerful. No bells, no chimes, no synthesizer, no voice.'],
  grand2: [5, 'A hero is filled with ancient holy strength: immediate massive deep impact, a roaring rush of fire and air climbing fast for one second, then an enormous triumphant orchestral chord bursts open with thundering timpani, wide and glorious, slowly fading in a stone hall. No bells, no chimes, no sparkle, no synthesizer.'],
  grand3: [5, 'Short victorious orchestral stinger, real players in a large hall: timpani and bass drum strike together, violins and horns leap upward in three fast heroic notes, and end on one long broad major chord with a deep drum underneath. Noble, bold, medieval. No bells, no chimes, no electronic sounds.'],
  bead: [5, `${mic} Small dry bone beads dropped one at a time into a leather pouch that already holds beads, ten soft separate clicks, very quiet and close. Dry, no ringing.`],
    a_crypt: [30, 'The deep hollow air of an enormous stone crypt under a church. A very low distant rumble, faint drips far away, stone and dust settling, the feeling of something huge breathing in the dark. No voices, no music, no wind whistling.', true],
  f_raven: [6, 'One raven croaks twice, far away across an empty valley at night, echoing off stone. Nothing else.'],
  f_wolf: [8, 'One wolf howls once, very far away at night, thin and lonely, echoing between hills. Nothing else.'],
  f_gate: [6, 'Far away in a graveyard, an old iron gate swings slowly in the wind and creaks once. Distant, echoing. Nothing else.'],
  f_wood: [6, 'Far away inside a ruined church, one old roof beam groans and settles. Distant, long echo. Nothing else.'],
  f_stone: [6, 'Far away in a crypt, a heavy stone lid is pushed aside and falls. Distant, deep, long echo. Nothing else.'],
  f_moan: [6, 'Very far away in the dark, one long hollow human moan, hardly there, swallowed by the wind and the echo of a crypt. No words. Nothing else.'],
};
const dir = 'tools/audio/raw/'; fs.mkdirSync(dir, { recursive: true }); const H: Record<string, string> = { 'content-type': 'application/json', ...(KEY ? { 'xi-api-key': KEY } : {}) };
const used = async () => { const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: H }); const d: any = await r.json(); return [d.character_count, d.character_limit]; };
const want = process.argv.slice(2), todo = Object.entries(RAW).filter(([n]) => (!want.length || want.includes(n)) && !fs.existsSync(dir + n + '.mp3')); const [a] = await used(); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = todo.shift()); ) { const [n, [d, text, loop]] = j; for (let i = 0; ; i++) { const r = await fetch('https://api.elevenlabs.io/v1/sound-generation', { method: 'POST', headers: H, body: JSON.stringify({ text, duration_seconds: d, prompt_influence: .6, model_id: 'eleven_text_to_sound_v3', ...(loop ? { loop: true } : {}) }) }); if (r.ok) { fs.writeFileSync(dir + n + '.mp3', Buffer.from(await r.arrayBuffer())); console.log('ok', n, d + 's'); break; } if (r.status === 429 && i < 5) { await new Promise(q => setTimeout(q, 3000 * (i + 1))); continue; } bad++; console.log('FAILED', n, r.status, (await r.text()).slice(0, 200).replaceAll(KEY, '***')); break; } } }));
const [b, lim] = await used(); console.log(`credits used ${b - a}, left ${lim - b}${bad ? `, ${bad} failed` : ''}`);
