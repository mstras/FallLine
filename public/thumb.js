// One thumb does everything: drag sideways to steer, pull down to tuck, flick up or tap to jump.
// No DOM here, so the tests can run it. Distances are CSS pixels, times are milliseconds.
export const PULL = 46;
export class Thumb {
  constructor() { this.on = false; this.tuck = false; }
  down(x, y, t) { Object.assign(this, { on: true, tuck: false, x, y, ox: x, oy: y, sx: x, sy: y, t0: t, tap: true, armed: true, past: [{ x, y, t }] }); }
  // Returns true when this movement is a flick, meaning jump. reach is the drag for a full turn.
  move(x, y, t, reach) {
    if (!this.on) return false;
    this.x = x; this.y = y;
    if (Math.hypot(x - this.sx, y - this.sy) > 12) this.tap = false;
    this.ox = Math.max(x - reach, Math.min(x + reach, this.ox));
    this.oy = Math.max(y - PULL - 34, Math.min(y, this.oy)); // the centre follows, so tuck is always one short pull away
    this.past = this.past.filter(q => t - q.t < 130); this.past.push({ x, y, t });
    const low = this.past.reduce((a, b) => b.y > a.y ? b : a), up = low.y - y;
    if (up < 10) this.armed = true;
    const flick = this.armed && up > 32 && up > 1.4 * Math.abs(x - low.x);
    if (flick) { this.armed = false; this.oy = y; }
    const pull = y - this.oy;
    this.tuck = this.tuck ? pull > PULL - 22 : pull > PULL;
    return flick;
  }
  // Returns true when the touch was a quick tap, which also jumps.
  up(t) { const tap = this.on && this.tap && t - this.t0 < 230; this.on = this.tuck = false; return tap; }
}
