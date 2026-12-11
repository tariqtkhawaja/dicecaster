import * as T from 'three';
import { facesFor, projectFace } from './diceGeometry';

const tile = 256;

// Pack every face into one atlas so a die takes one draw call.
export function makeModel(sides: number, percentile?: 'tens' | 'units') {
  const faces = facesFor(sides).map(projectFace);
  const grid = Math.ceil(Math.sqrt(sides));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = grid * tile;
  const ctx = canvas.getContext('2d')!;
  const vertices: number[] = [],
    uvs: number[] = [];
  faces.forEach(({ points, center }, i) => {
    const ox = ((i % grid) + 0.5) * tile,
      oy = (Math.floor(i / grid) + 0.5) * tile;
    const scale = 121 / Math.max(...points.map((p) => Math.hypot(p.x, p.y)));
    ctx.save();
    ctx.translate(ox, oy);
    const gradient = ctx.createLinearGradient(-75, -120, 64, 113);
    const colors =
      percentile === 'units'
        ? ['#cf94fc', '#7628b8', '#32106a', '#9857df']
        : ['#81dcff', '#3768ed', '#151973', '#5389ff'];
    colors.forEach((color, j) =>
      gradient.addColorStop([0, 0.32, 0.77, 1][j]!, color),
    );
    ctx.fillStyle = gradient;
    ctx.fillRect(-128, -128, tile, tile);
    for (let j = 0; j < 700; j++) {
      ctx.fillStyle = j % 7 ? '#ffffff15' : '#ffe6a899';
      ctx.fillRect(
        Math.random() * 256 - 128,
        Math.random() * 256 - 128,
        Math.random() * 2,
        1.4,
      );
    }
    for (const [inset, width, color] of [
      [1, 8, '#ffe5a5'],
      [0.95, 2, '#10134d'],
      [0.85, 1.6, '#ffdf91'],
    ] as const) {
      ctx.beginPath();
      for (const p of points)
        ctx.lineTo(p.x * scale * inset, -p.y * scale * inset);
      ctx.closePath();
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    for (const p of points) {
      ctx.save();
      ctx.rotate(Math.atan2(-p.y, p.x));
      ctx.translate(Math.hypot(p.x, p.y) * scale * 0.72, 0);
      ctx.fillStyle = '#ffe5a5';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(0, 3);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, -3);
      ctx.fill();
      ctx.restore();
    }
    const label =
      percentile === 'tens' ? String(i) + '0' : String(percentile ? i : i + 1);
    const size =
      points.length === 3
        ? label.length > 1
          ? 57
          : 76
        : points.length === 5
          ? 89
          : sides === 6
            ? 104
            : label.length > 1
              ? 53
              : 68;
    ctx.font = 'bold ' + size + 'px Georgia, serif';
    ctx.fillStyle = '#fff1c0';
    ctx.shadowColor = '#080a35';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, size * 0.33, points.length === 3 ? 60 : 92);
    if (label === '6' || label === '9') ctx.fillRect(-12, size * 0.4, 24, 3);
    ctx.restore();

    function push(p: { vertex: T.Vector3; x: number; y: number }) {
      vertices.push(...p.vertex.toArray());
      uvs.push(
        (ox + p.x * scale) / canvas.width,
        1 - (oy - p.y * scale) / canvas.height,
      );
    }
    for (let j = 0; j < points.length; j++) {
      const a = points[j]!,
        b = points[(j + 1) % points.length]!;
      push({ vertex: center, x: 0, y: 0 });
      push(a);
      push(b);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshStandardMaterial({
    map,
    roughness: 0.39,
    metalness: 0.12,
  });
  return {
    geometry,
    material,
    faces,
    dispose() {
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
