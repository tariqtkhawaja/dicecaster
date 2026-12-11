import { facesFor, projectFace, splitValues } from '../components/diceGeometry';
import { Vector3 } from 'three';

it.each([4, 6, 8, 10, 12, 20])(
  'D%i has one planar, camera-facing landing per value',
  (sides) => {
    const faces = facesFor(sides);
    expect(faces).toHaveLength(sides);
    for (const face of faces) {
      const { rotation, points, center } = projectFace(face);
      expect(face.normal.clone().applyQuaternion(rotation).z).toBeCloseTo(1);
      const depth = center.dot(face.normal);
      expect(depth).toBeGreaterThan(0);
      for (const { vertex } of points) {
        expect(vertex.dot(face.normal)).toBeCloseTo(depth);
        expect(vertex.clone().applyQuaternion(rotation).z).toBeCloseTo(depth);
      }
      expect(
        new Vector3(0, 1, 0)
          .applyQuaternion(rotation.clone().invert())
          .dot(face.normal),
      ).toBeCloseTo(0);
    }
  },
);
it('keeps percentile pairs together and maps 100 to double zero', () => {
  expect(splitValues(100, [1, 10, 99, 100])).toEqual([0, 1, 1, 0, 9, 9, 0, 0]);
});
