import { shotRadius } from './enemies';
import type { World } from './sim';

/** One enemy shot from a boss; Heat Storm makes it faster. */
export function shoot(w: World, x: number, y: number, a: number, speed: number): void {
  const v = speed * w.stats.enemyShotSpeed;
  w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: shotRadius(w.campaign) });
}

/** `count` shots spread evenly over `arc` radians around the direction `base`. */
export function fan(w: World, x: number, y: number, base: number, count: number, arc: number, speed: number): void {
  for (let i = 0; i < count; i++) shoot(w, x, y, count > 1 ? base + (i / (count - 1) - 0.5) * arc : base, speed);
}
