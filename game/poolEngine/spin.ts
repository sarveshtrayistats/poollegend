// Source: engine/spin.js. Exports removed, logic unchanged.
export const POOL_SPIN_SRC = String.raw`
function identity() {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

function rotate(m, ax, ay, az, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;

  const r00 = t * ax * ax + c;
  const r01 = t * ax * ay - s * az;
  const r02 = t * ax * az + s * ay;
  const r10 = t * ax * ay + s * az;
  const r11 = t * ay * ay + c;
  const r12 = t * ay * az - s * ax;
  const r20 = t * ax * az - s * ay;
  const r21 = t * ay * az + s * ax;
  const r22 = t * az * az + c;

  return [
    r00 * m[0] + r01 * m[3] + r02 * m[6],
    r00 * m[1] + r01 * m[4] + r02 * m[7],
    r00 * m[2] + r01 * m[5] + r02 * m[8],
    r10 * m[0] + r11 * m[3] + r12 * m[6],
    r10 * m[1] + r11 * m[4] + r12 * m[7],
    r10 * m[2] + r11 * m[5] + r12 * m[8],
    r20 * m[0] + r21 * m[3] + r22 * m[6],
    r20 * m[1] + r21 * m[4] + r22 * m[7],
    r20 * m[2] + r21 * m[5] + r22 * m[8],
  ];
}

function roll(rot, dx, dy, dist, radius) {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6 || dist < 1e-6) return rot;
  return rotate(rot, -dy / len, dx / len, 0, dist / radius);
}
`;