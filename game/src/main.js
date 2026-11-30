import { World } from './world.js';
import { render, syncHud } from './render.js';
import { attachInput, readIntents, SimpleAI } from './input.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
const els = {
  hpP1: document.getElementById('hp-p1'),
  hpP2: document.getElementById('hp-p2'),
  meterP1: document.getElementById('meter-p1'),
  meterP2: document.getElementById('meter-p2'),
  roundsP1: document.getElementById('rounds-p1'),
  roundsP2: document.getElementById('rounds-p2'),
  timer: document.getElementById('timer'),
  roundLabel: document.getElementById('round-label'),
  banner: document.getElementById('banner'),
};
const titleScreen = document.getElementById('title-screen');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

function makeRng(s) {
  let state = (s * 2654435761) >>> 0 || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

const world = new World();
const ai = new SimpleAI();
const rng = makeRng(seed);
let vsAi = false;
let started = false;
let lastPhase = '';

if (shot) {
  // Mode screenshot: keadaan deterministik, layar judul disembunyikan.
  document.body.classList.add('shot');
  titleScreen.classList.add('hidden');
  world.applyShot(shot);
  started = true;
} else {
  world.startMatch();
}

attachInput((code) => {
  if (shot) return;
  if (code === 'Digit1') vsAi = true;
  if (code === 'Digit2') vsAi = false;
  if (!started) {
    started = true;
    titleScreen.classList.add('hidden');
    world.startMatch();
    sfx.round();
  } else if (world.phase === 'matchEnd' && (code === 'Enter' || code === 'Space')) {
    world.startMatch();
    sfx.round();
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  if (started && !shot) {
    const intents = readIntents();
    if (vsAi) intents.p2 = ai.intent(world.p2, world.p1, dt, rng);
    world.update(dt, intents);
    for (const ev of world.events.splice(0)) {
      if (ev.type === 'punch') sfx.punch();
      else if (ev.type === 'kick') sfx.kick();
      else if (ev.type === 'special') sfx.special();
      else if (ev.type === 'block') sfx.block();
    }
    if (world.phase === 'roundEnd' && lastPhase !== 'roundEnd') {
      if (world.banner.startsWith('K.O.')) sfx.ko();
    }
    if (world.phase === 'intro' && lastPhase !== 'intro' && world.phaseTime < 0.05) sfx.round();
    lastPhase = world.phase;
    if (world.phase === 'matchEnd') {
      world.bannerSmall = false;
    }
  } else if (shot) {
    // Bekukan keadaan shot; hanya waktu animasi halus yang berjalan.
    world.time += dt;
  }

  render(ctx, world);
  syncHud(world, els);
  if (!shot && world.phase === 'matchEnd' && world.winner) {
    els.banner.textContent = `${world.winner.name} MENANG!`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
