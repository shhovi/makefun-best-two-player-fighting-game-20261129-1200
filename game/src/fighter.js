import { FIGHTER, GRAVITY, JUMP_VELOCITY, METER_MAX, MOVES, START_HP, WALK_SPEED } from './config.js';

export const STATES = ['idle', 'walk', 'jump', 'punch', 'kick', 'special', 'block', 'hitstun', 'blockstun', 'ko'];

export class Fighter {
  constructor(name, x, facing, colors) {
    this.name = name;
    this.colors = colors;
    this.reset(x, facing);
    this.roundsWon = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = 0; // tinggi di atas lantai
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = START_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.moveName = null;
    this.hasHit = false;
    this.blocking = false;
    this.flash = 0;
  }

  get width() { return FIGHTER.width; }
  get height() { return FIGHTER.height; }
  get alive() { return this.hp > 0; }
  get busy() {
    return ['punch', 'kick', 'special', 'hitstun', 'blockstun', 'ko'].includes(this.state);
  }

  hurtbox(floorY) {
    return { x: this.x - this.width / 2, y: floorY - this.y - this.height, w: this.width, h: this.height };
  }

  hitbox(floorY) {
    if (!this.moveName) return null;
    const move = MOVES[this.moveName];
    const elapsed = this.stateTime;
    if (elapsed < move.startup || elapsed > move.startup + move.active) return null;
    const reach = move.range;
    const x = this.facing > 0 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - reach + 6;
    const yOff = this.moveName === 'kick' ? 62 : this.moveName === 'special' ? 84 : 112;
    return { x, y: floorY - this.y - yOff - 22, w: reach, h: 44 };
  }

  startMove(name) {
    const move = MOVES[name];
    if (name === 'special') {
      if (this.meter < move.meterCost) return false;
      this.meter -= move.meterCost;
    }
    this.state = name;
    this.moveName = name;
    this.stateTime = 0;
    this.hasHit = false;
    this.vx = 0;
    return true;
  }

  takeHit(move, wasBlocked) {
    if (wasBlocked) {
      this.hp = Math.max(0, this.hp - 1);
      this.state = 'blockstun';
      this.stateTime = 0;
      this.moveName = null;
      this.vx = -this.facing * move.pushback * 0.4;
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.state = this.hp <= 0 ? 'ko' : 'hitstun';
      this.stateTime = 0;
      this.moveName = null;
      this.vx = -this.facing * move.pushback;
      this.flash = 0.12;
    }
    this.meter = Math.min(METER_MAX, this.meter + 8);
    if (this.hp <= 0) this.state = 'ko';
  }

  update(dt, intent, opponent, arena, floorY) {
    this.stateTime += dt;
    if (this.flash > 0) this.flash -= dt;
    this.blocking = Boolean(intent && intent.block) && this.y === 0 && !this.busy;

    if (this.state === 'ko') {
      this.vx = 0;
      return;
    }

    if (this.busy && this.moveName) {
      const move = MOVES[this.moveName];
      const total = move.startup + move.active + move.recovery;
      if (this.stateTime >= total) {
        this.state = 'idle';
        this.moveName = null;
        this.stateTime = 0;
      }
    } else if (this.state === 'hitstun' && this.stateTime >= 0.24) {
      this.state = 'idle'; this.stateTime = 0;
    } else if (this.state === 'blockstun' && this.stateTime >= 0.14) {
      this.state = 'idle'; this.stateTime = 0;
    }

    if (!this.busy && intent) {
      if (intent.punch) this.startMove('punch');
      else if (intent.kick) this.startMove('kick');
      else if (intent.special) this.startMove('special');
      else if (intent.jump && this.y === 0) {
        this.vy = JUMP_VELOCITY;
        this.state = 'jump';
      }
    }

    if (!this.busy) {
      const dir = (intent && intent.right ? 1 : 0) - (intent && intent.left ? 1 : 0);
      if (this.y === 0 && this.blocking) {
        this.vx = 0;
        this.state = 'block';
      } else if (dir !== 0) {
        this.vx = dir * WALK_SPEED;
        if (this.y === 0) this.state = 'walk';
      } else {
        this.vx = 0;
        if (this.y === 0) this.state = this.blocking ? 'block' : 'idle';
      }
    } else if (this.y === 0 && this.state !== 'hitstun' && this.state !== 'blockstun') {
      this.vx *= 0.6;
    }

    // Gravitasi dan gerak vertikal.
    this.vy += GRAVITY * dt;
    this.y -= this.vy * dt;
    if (this.y <= 0) {
      this.y = 0;
      this.vy = 0;
      if (this.state === 'jump') this.state = 'idle';
    }
    this.x += this.vx * dt;
    this.x = Math.max(arena.left + this.width / 2, Math.min(arena.right - this.width / 2, this.x));

    // Pisah badan agar dua fighter tidak saling menembus.
    if (opponent && Math.abs(opponent.x - this.x) < this.width) {
      const push = (this.width - Math.abs(opponent.x - this.x)) / 2;
      this.x += this.x < opponent.x ? -push : push;
      this.x = Math.max(arena.left + this.width / 2, Math.min(arena.right - this.width / 2, this.x));
    }
    // Menghadap lawan saat bebas.
    if (opponent && !this.busy && this.y === 0) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }
}
