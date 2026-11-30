import { ARENA, COLORS, FLOOR_Y, METER_GAIN_ON_HIT, METER_MAX, MOVES, ROUND_END_SECONDS, ROUND_INTRO_SECONDS, ROUND_SECONDS, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighter.js';

function overlaps(a, b) {
  return a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class World {
  constructor() {
    this.p1 = new Fighter('MERAH', 360, 1, COLORS.p1);
    this.p2 = new Fighter('BIRU', 920, -1, COLORS.p2);
    this.round = 1;
    this.timer = ROUND_SECONDS;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.banner = '';
    this.bannerSmall = false;
    this.winner = null;
    this.roundWinner = null;
    this.sparks = [];
    this.events = [];
    this.time = 0;
  }

  startRound() {
    this.p1.reset(360, 1);
    this.p2.reset(920, -1);
    this.timer = ROUND_SECONDS;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.banner = `RONDE ${this.round}`;
    this.bannerSmall = false;
    this.roundWinner = null;
    this.sparks = [];
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  addSpark(x, y, color) {
    this.sparks.push({ x, y, color, life: 0.22, maxLife: 0.22 });
  }

  resolveHit(attacker, defender) {
    if (!attacker.moveName || attacker.hasHit) return;
    const hit = attacker.hitbox(FLOOR_Y);
    if (!hit) return;
    const hurt = defender.hurtbox(FLOOR_Y);
    if (!overlaps(hit, hurt)) return;
    attacker.hasHit = true;
    const move = MOVES[attacker.moveName];
    const blocked = defender.blocking && defender.y === 0;
    const sparkX = defender.x - defender.facing * 20;
    const sparkY = FLOOR_Y - defender.y - 110;
    this.addSpark(sparkX, sparkY, blocked ? '#9be7ff' : '#ffe66d');
    this.events.push({ type: blocked ? 'block' : attacker.moveName, x: sparkX, y: sparkY });
    defender.takeHit(move, blocked);
    attacker.meter = Math.min(METER_MAX, attacker.meter + METER_GAIN_ON_HIT);
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner) winner.roundsWon += 1;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (loser.hp <= 0) loser.state = 'ko';
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.banner = loser.hp <= 0 ? 'K.O.!' : 'WAKTU HABIS';
    if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
    }
  }

  update(dt, intents) {
    this.time += dt;
    this.phaseTime += dt;
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);

    if (this.phase === 'intro') {
      if (this.phaseTime >= ROUND_INTRO_SECONDS) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.banner = '';
      }
      return;
    }
    if (this.phase === 'roundEnd') {
      if (this.phaseTime > 0.9 && this.winner) {
        this.banner = `${this.winner.name} MENANG!`;
      }
      if (this.phaseTime >= ROUND_END_SECONDS) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseTime = 0;
          this.banner = `${this.winner.name} MENANG!`;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase !== 'fight') return;

    this.timer -= dt;
    this.p1.update(dt, intents.p1, this.p2, ARENA, FLOOR_Y);
    this.p2.update(dt, intents.p2, this.p1, ARENA, FLOOR_Y);
    this.resolveHit(this.p1, this.p2);
    this.resolveHit(this.p2, this.p1);

    if (this.p1.hp <= 0 || this.p2.hp <= 0) {
      this.endRound(this.p1.hp > 0 ? this.p1 : this.p2);
    } else if (this.timer <= 0) {
      this.timer = 0;
      if (this.p1.hp === this.p2.hp) {
        this.banner = 'SERI';
        this.phase = 'roundEnd';
        this.phaseTime = 0;
        this.roundWinner = null;
      } else {
        this.endRound(this.p1.hp > this.p2.hp ? this.p1 : this.p2);
      }
    }
  }

  // Mode shot deterministik untuk screenshot: keadaan beku yang jelas terbaca.
  applyShot(name) {
    this.startMatch();
    this.phase = 'fight';
    this.banner = '';
    if (name === 'start') {
      this.phase = 'intro';
      this.banner = 'RONDE 1';
      this.timer = ROUND_SECONDS;
    } else if (name === 'fight') {
      this.round = 2;
      this.p1.roundsWon = 1;
      this.timer = 63;
      this.p1.x = 560; this.p1.hp = 72; this.p1.meter = 45;
      this.p2.x = 700; this.p2.hp = 58; this.p2.meter = 30;
      this.p1.state = 'punch'; this.p1.moveName = 'punch'; this.p1.stateTime = 0.1;
      this.p2.state = 'hitstun'; this.p2.stateTime = 0.05; this.p2.flash = 0.12;
      this.addSpark(665, FLOOR_Y - 112, '#ffe66d');
    } else if (name === 'special') {
      this.round = 2;
      this.p1.roundsWon = 1; this.p2.roundsWon = 1;
      this.timer = 41;
      this.p1.x = 500; this.p1.hp = 64; this.p1.meter = 18;
      this.p2.x = 760; this.p2.hp = 34; this.p2.meter = 55;
      this.p1.state = 'special'; this.p1.moveName = 'special'; this.p1.stateTime = 0.2;
      this.p2.state = 'hitstun'; this.p2.stateTime = 0.04; this.p2.flash = 0.12;
      this.addSpark(725, FLOOR_Y - 100, '#4de3ff');
      this.addSpark(700, FLOOR_Y - 130, '#ffe66d');
    } else if (name === 'end') {
      this.round = 3;
      this.p1.roundsWon = 2; this.p2.roundsWon = 1;
      this.timer = 18;
      this.p1.x = 600; this.p1.hp = 46; this.p1.meter = 62;
      this.p2.x = 820; this.p2.hp = 0; this.p2.state = 'ko'; this.p2.stateTime = 0.5;
      this.phase = 'matchEnd';
      this.winner = this.p1;
      this.banner = 'MERAH MENANG!';
    }
  }
}
