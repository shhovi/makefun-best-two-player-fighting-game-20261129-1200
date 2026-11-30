// Input keyboard dua pemain + AI sederhana untuk mode 1 pemain.
const held = new Set();
const pressed = new Set();

const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' };
const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' };

export function attachInput(onAnyKey) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    if (onAnyKey) onAnyKey(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

function intentFor(keys) {
  const intent = {
    left: held.has(keys.left),
    right: held.has(keys.right),
    block: held.has(keys.block),
    jump: pressed.has(keys.jump),
    punch: pressed.has(keys.punch),
    kick: pressed.has(keys.kick),
    special: pressed.has(keys.special),
  };
  return intent;
}

export function readIntents() {
  const intents = { p1: intentFor(P1_KEYS), p2: intentFor(P2_KEYS) };
  pressed.clear();
  return intents;
}

export function emptyIntent() {
  return { left: false, right: false, block: false, jump: false, punch: false, kick: false, special: false };
}

// AI: mendekat, lalu sesekali memukul, menendang, atau memblokir.
export class SimpleAI {
  constructor() {
    this.cooldown = 0;
    this.plan = 'approach';
    this.planTime = 0;
  }

  intent(me, opponent, dt, rng) {
    this.cooldown -= dt;
    this.planTime -= dt;
    const intent = { left: false, right: false, block: false, jump: false, punch: false, kick: false, special: false };
    const dist = Math.abs(opponent.x - me.x);
    const toward = opponent.x > me.x ? 'right' : 'left';

    if (this.planTime <= 0) {
      const roll = rng();
      if (dist > 190) this.plan = 'approach';
      else if (roll < 0.42) this.plan = 'punch';
      else if (roll < 0.66) this.plan = 'kick';
      else if (roll < 0.8 && me.meter >= 50) this.plan = 'special';
      else if (roll < 0.92) this.plan = 'block';
      else this.plan = 'retreat';
      this.planTime = 0.35 + rng() * 0.5;
    }

    if (this.plan === 'approach') intent[toward] = true;
    else if (this.plan === 'retreat') intent[toward === 'right' ? 'left' : 'right'] = true;
    else if (this.plan === 'block') intent.block = true;
    else if (this.cooldown <= 0 && dist < 240) {
      intent[this.plan] = true;
      this.cooldown = 0.55;
      this.plan = 'approach';
      this.planTime = 0.3;
    } else {
      intent[toward] = true;
    }
    if (opponent.moveName && dist < 170 && rng() < 0.03) intent.block = true;
    return intent;
  }
}
