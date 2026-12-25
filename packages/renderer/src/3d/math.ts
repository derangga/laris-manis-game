// glTF's axes: x to the right, y up, z toward the viewer. Angles are in radians.
export type Vec3 = readonly [number, number, number];
export type Vec4 = readonly [number, number, number, number];
// x, y, z, w.
export type Quat = Vec4;
// Four columns, as WebGL reads them.
export type Mat4 = readonly [Vec4, Vec4, Vec4, Vec4];

export const NO_MOVE: Vec3 = [0, 0, 0];
export const NO_TURN: Quat = [0, 0, 0, 1];
export const NO_SCALE: Vec3 = [1, 1, 1];

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const mixVec3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

export function apply([a, b, c, d]: Mat4, [x, y, z, w]: Vec4): Vec4 {
  return [
    a[0] * x + b[0] * y + c[0] * z + d[0] * w,
    a[1] * x + b[1] * y + c[1] * z + d[1] * w,
    a[2] * x + b[2] * y + c[2] * z + d[2] * w,
    a[3] * x + b[3] * y + c[3] * z + d[3] * w,
  ];
}

// `b` happens first.
export const multiply = (a: Mat4, b: Mat4): Mat4 => [
  apply(a, b[0]),
  apply(a, b[1]),
  apply(a, b[2]),
  apply(a, b[3]),
];

// Scales, then turns, then moves.
export function compose(move: Vec3, [x, y, z, w]: Quat, scale: Vec3): Mat4 {
  return [
    [
      (1 - 2 * (y * y + z * z)) * scale[0],
      2 * (x * y + z * w) * scale[0],
      2 * (x * z - y * w) * scale[0],
      0,
    ],
    [
      2 * (x * y - z * w) * scale[1],
      (1 - 2 * (x * x + z * z)) * scale[1],
      2 * (y * z + x * w) * scale[1],
      0,
    ],
    [
      2 * (x * z + y * w) * scale[2],
      2 * (y * z - x * w) * scale[2],
      (1 - 2 * (x * x + y * y)) * scale[2],
      0,
    ],
    [move[0], move[1], move[2], 1],
  ];
}

export function turnAround([x, y, z]: Vec3, angle: number): Quat {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
}

// `b` happens first.
export function multiplyTurns(a: Quat, b: Quat): Quat {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

// Turns at a steady speed, the short way around.
export function mixTurns(a: Quat, b: Quat, t: number): Quat {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const angle = Math.acos(Math.min(1, Math.abs(dot)));
  // Too close to divide by the sine.
  const close = angle < 1e-4;
  const from = close ? 1 - t : Math.sin((1 - t) * angle) / Math.sin(angle);
  const to = (close ? t : Math.sin(t * angle) / Math.sin(angle)) * (dot < 0 ? -1 : 1);
  return [
    a[0] * from + b[0] * to,
    a[1] * from + b[1] * to,
    a[2] * from + b[2] * to,
    a[3] * from + b[3] * to,
  ];
}
