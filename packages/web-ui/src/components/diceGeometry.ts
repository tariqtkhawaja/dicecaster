import * as T from 'three';

type Face = { normal: T.Vector3; corners: T.Vector3[] };

function trapezohedron() {
  const step = Math.PI / 5;
  // The alternating ring heights put all four corners of each kite in one plane.
  const height = Math.tan(step / 2) ** 2;
  const ring = Array.from(
    { length: 10 },
    (_, i) =>
      new T.Vector3(
        0.84 * Math.cos(i * step),
        0.84 * Math.sin(i * step),
        i % 2 ? -height : height,
      ),
  );
  return ring.map((point, i) => {
    const tip = new T.Vector3(0, 0, i % 2 ? 1 : -1);
    const corners = [tip, ring[(i + 9) % 10]!, point, ring[(i + 1) % 10]!];
    const normal = new T.Triangle(tip, corners[1]!, point).getNormal(
      new T.Vector3(),
    );
    if (normal.dot(tip) < 0) normal.negate();
    return { normal, corners };
  });
}

export function facesFor(sides: number): Face[] {
  if (sides === 10) return trapezohedron();
  const shape =
    sides === 4
      ? new T.TetrahedronGeometry()
      : sides === 6
        ? new T.BoxGeometry(
            2 / Math.sqrt(3),
            2 / Math.sqrt(3),
            2 / Math.sqrt(3),
          ).toNonIndexed()
        : sides === 8
          ? new T.OctahedronGeometry()
          : sides === 12
            ? new T.DodecahedronGeometry()
            : new T.IcosahedronGeometry();
  const positions = shape.getAttribute('position');
  const faces: Face[] = [];
  for (let i = 0; i < positions.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) =>
      new T.Vector3().fromBufferAttribute(positions, i + j),
    ) as [T.Vector3, T.Vector3, T.Vector3];
    const normal = new T.Triangle(a, b, c).getNormal(new T.Vector3());
    let face = faces.find((f) => f.normal.dot(normal) > 0.99999);
    if (!face) {
      face = { normal, corners: [] };
      faces.push(face);
    }
    for (const p of [a, b, c])
      if (!face.corners.some((q) => q.distanceToSquared(p) < 1e-9))
        face.corners.push(p);
  }
  shape.dispose();
  return faces;
}

export function projectFace({ normal, corners }: Face) {
  const center = corners
    .reduce((sum, v) => sum.add(v), new T.Vector3())
    .divideScalar(corners.length);
  const up = corners[0]!.clone().sub(center).normalize();
  if (
    corners.length === 4 &&
    corners.every((v) => Math.abs(v.length() - 1) < 0.001)
  )
    up.applyAxisAngle(normal, Math.PI / 4);
  const right = up.clone().cross(normal);
  const points = corners
    .map((vertex) => {
      const v = vertex.clone().sub(center);
      return { vertex, x: v.dot(right), y: v.dot(up) };
    })
    .sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
  const rotation = new T.Quaternion()
    .setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, normal))
    .invert();
  return { points, rotation, center };
}

export function splitValues(sides: number, values: number[]) {
  return sides === 100
    ? values.flatMap((value) => [Math.floor(value / 10) % 10, value % 10])
    : values;
}
