// All lengths are CSS pixels. A small Verlet chain lets the wire bend
// independently of the glass, so nudging the middle isn't a rigid rotation.
const links = 12;
const rest = 68;
const stretchLimit = 64;
const centerOffset = 20;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
type Point = { x: number; y: number };
export const anchor = 166;

export class Pendulum {
  private nodes = Array.from({ length: links + 1 }, (_, i) => ({
    x: anchor, y: rest * i / links, prevX: anchor, prevY: rest * i / links,
  }));
  private tip = this.nodes[links];
  private left = 34;
  private right = 298;
  private held: Point | null = null;
  private stretch = 0;
  private released = -Infinity;
  private tugStart: number | null = null;
  private switchAt: number | null = null;
  private quiet = 0;

  bounds(rect: DOMRect, viewport: number) {
    const inset = centerOffset + 15;
    this.left = Math.max(34, inset - rect.left);
    this.right = Math.min(298, viewport - rect.left - inset);
    if (this.right < this.left) this.left = this.right = anchor;
  }

  get end() { return { x: this.tip.x, y: this.tip.y }; }

  get pose() {
    const before = this.nodes[links - 1];
    const dx = this.tip.x - before.x, dy = this.tip.y - before.y;
    const angle = Math.atan2(-dx, dy);
    return {
      x: this.tip.x - centerOffset * Math.sin(angle),
      y: this.tip.y + centerOffset * Math.cos(angle),
      angle,
      line: this.nodes.map(p => p.x.toFixed(2) + "," + p.y.toFixed(2)).join(" "),
    };
  }

  get asleep() { return this.quiet > 10; }

  nudge(dx: number, pointer?: Point) {
    if (this.held || this.tugStart !== null) return false;
    let moved = false;
    for (let i = 1; i <= links; i++) {
      const node = this.nodes[i];
      if (pointer && (Math.abs(node.x - pointer.x) >= 14 || Math.abs(node.y - pointer.y) >= 16)) continue;
      node.prevX -= dx * i / links;
      moved = true;
    }
    if (moved) this.quiet = 0;
    return moved;
  }

  private limit(p: Point) {
    p.x = clamp(p.x, this.left, this.right);
    p.y = clamp(p.y, 3, 140);
  }

  pull(x: number, y: number) {
    const dx = x - anchor;
    const distance = Math.hypot(dx, y);
    const factor = distance <= rest ? 1
      : (rest + stretchLimit * (1 - Math.exp(-(distance - rest) / stretchLimit))) / distance;
    this.held = { x: anchor + dx * factor, y: y * factor };
    this.limit(this.held);
    this.quiet = 0;
    return Math.hypot(this.held.x - anchor, this.held.y) > rest + 26;
  }

  release(now: number, activate: boolean) {
    this.held = null;
    this.released = now;
    this.tugStart = null;
    if (activate) this.switchAt = now;
    this.quiet = 0;
  }

  tug(now: number) {
    if (this.tugStart === null && this.switchAt === null) {
      this.tugStart = now;
      this.quiet = 0;
    }
  }

  private integrate(delta: number, now: number) {
    const braking = !this.held && now - this.released < 500;
    const drag = braking ? .9 : .985;
    const cap = braking ? 3.2 : Infinity;
    for (let i = 1; i <= links; i++) {
      const n = this.nodes[i];
      const vx = clamp((n.x - n.prevX) * drag, -cap, cap);
      const vy = clamp((n.y - n.prevY) * drag, -cap, cap);
      n.prevX = n.x;
      n.prevY = n.y;
      n.x += vx;
      n.y += vy + 1400 * delta * delta;
    }
    if (this.tugStart !== null) {
      const progress = (now - this.tugStart) / 170;
      if (progress < 1) this.pull(anchor, 94 + 10 * Math.sin(progress * Math.PI / 2));
      else this.release(now, true);
    }
    if (this.held) {
      Object.assign(this.tip, this.held);
      this.stretch = Math.max(0, Math.hypot(this.tip.x - anchor, this.tip.y) - rest) / links;
    } else {
      this.stretch *= Math.exp(-delta / .12);
    }

    const length = rest / links + this.stretch;
    for (let pass = 0; pass < 8; pass++) {
      for (let i = 0; i < links; i++) {
        const a = this.nodes[i], b = this.nodes[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y;
        const ratio = 1 - length / (Math.hypot(dx, dy) || 1);
        // A perfectly vertical pull can carry one joint past its neighbor.
        // For a collinear pair, resolve toward the downward-facing solution;
        // a symmetric Verlet chain has no lateral force to unfold itself.
        const correctionY = Math.abs(dx) < .001 && dy <= 0 ? dy - length : dy * ratio;
        const moveA = i === 0 ? 0 : .5;
        const moveB = i === links - 1 && this.held ? 0 : 1 - moveA;
        a.x += dx * ratio * moveA;
        a.y += correctionY * moveA;
        b.x -= dx * ratio * moveB;
        b.y -= correctionY * moveB;
      }
      for (let i = 1; i <= links; i++) this.limit(this.nodes[i]);
    }
  }

  // Wait until the bulb has rebounded near rest before revealing the theme.
  step(elapsed: number, now: number) {
    const dt = clamp(elapsed, 0, 1 / 30) / 2;
    this.integrate(dt, now);
    this.integrate(dt, now);
    const near = Math.abs(this.tip.x - anchor);
    if (this.switchAt !== null && !this.held) {
      const delay = now - this.switchAt;
      if (delay > 220 || (delay > 50 && this.tip.y < 78 && near < 14)) {
        this.switchAt = null;
        return true;
      }
    }
    const speed = this.nodes.reduce((sum, n) => sum + Math.abs(n.x - n.prevX) + Math.abs(n.y - n.prevY), 0);
    // At 30 Hz the same gravity produces up to ~3 px of natural sag.
    const atRest = near < .5 && this.tip.y > 67.5 && this.tip.y < 72;
    this.quiet = !this.held && this.switchAt === null && this.tugStart === null &&
      this.stretch < .01 && atRest && speed < .02 ? this.quiet + 1 : 0;
    return false;
  }
}
