/**
 * The Mammatuswolke's special button (plan 24): one segment per pouch instead of one ring. A full pouch's segment is gold,
 * the one that fills is blue and grows, the rest is the empty track. A CSS background of the button.
 */
export function segments(charge: number, count: number, gap = 8): string {
  const span = 360 / count;
  const stops: string[] = [];
  const add = (color: string, from: number, to: number) => {
    if (to > from) stops.push(`${color} ${from.toFixed(1)}deg ${to.toFixed(1)}deg`);
  };
  for (let i = 0; i < count; i++) {
    const v = Math.max(0, Math.min(1, charge - i));
    const from = i * span + gap / 2;
    const to = (i + 1) * span - gap / 2;
    const at = from + (to - from) * v;
    add('transparent', i * span, from);
    add(v >= 1 ? 'var(--hud-active)' : 'var(--hud-pouch)', from, at);
    add('var(--hud-ring)', at, to);
    add('transparent', to, (i + 1) * span);
  }
  return `conic-gradient(${stops.join(', ')})`;
}
