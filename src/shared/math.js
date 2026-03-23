export const EPSILON = 1e-6;

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function add(a, b) {
  return {
    x: (a?.x ?? 0) + (b?.x ?? 0),
    y: (a?.y ?? 0) + (b?.y ?? 0),
    z: (a?.z ?? 0) + (b?.z ?? 0)
  };
}

export function subtract(a, b) {
  return {
    x: (a?.x ?? 0) - (b?.x ?? 0),
    y: (a?.y ?? 0) - (b?.y ?? 0),
    z: (a?.z ?? 0) - (b?.z ?? 0)
  };
}

export function scale(vector, scalar) {
  return {
    x: (vector?.x ?? 0) * scalar,
    y: (vector?.y ?? 0) * scalar,
    z: (vector?.z ?? 0) * scalar
  };
}

export function dot(a, b) {
  return (a?.x ?? 0) * (b?.x ?? 0) + (a?.y ?? 0) * (b?.y ?? 0) + (a?.z ?? 0) * (b?.z ?? 0);
}

export function magnitude(vector) {
  return Math.sqrt(dot(vector, vector));
}

export function distance(a, b) {
  return magnitude(subtract(a, b));
}

export function normalize(vector) {
  const length = magnitude(vector);

  if (length < EPSILON) {
    return { x: 0, y: 0, z: 0 };
  }

  return scale(vector, 1 / length);
}

export function centroid(points) {
  if (!points.length) {
    return { x: 0, y: 0, z: 0 };
  }

  return scale(points.reduce((sum, point) => add(sum, point), { x: 0, y: 0, z: 0 }), 1 / points.length);
}

export function midpoint(a, b) {
  return scale(add(a, b), 0.5);
}

export function nowMs() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }

  return Date.now();
}

export function computeVelocity(current, previous, deltaMs) {
  if (!current || !previous || deltaMs <= 0) {
    return { x: 0, y: 0, z: 0 };
  }

  return scale(subtract(current, previous), 1000 / deltaMs);
}

export function smoothStep(edge0, edge1, value) {
  const t = clamp((value - edge0) / Math.max(edge1 - edge0, EPSILON), 0, 1);
  return t * t * (3 - 2 * t);
}

export function projectScalar(value, min, max) {
  return clamp((value - min) / Math.max(max - min, EPSILON), 0, 1);
}

export function clonePoint(point) {
  if (!point) {
    return null;
  }

  return { x: point.x ?? 0, y: point.y ?? 0, z: point.z ?? 0 };
}

export function isFinitePoint(point) {
  return Boolean(point) && Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z);
}
