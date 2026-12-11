import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { makeModel } from './diceModel';
import { splitValues } from './diceGeometry';

interface Props {
  sides: number;
  values: number[];
  rolling: boolean;
  onSettled: () => void;
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#00000beb');
  gradient.addColorStop(0.45, '#00000ba0');
  gradient.addColorStop(1, '#00000b00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}

function Table({ sides, values, rolling, onSettled }: Props) {
  const {
    invalidate,
    size: { width, height },
  } = useThree();
  const models = useMemo(
    () =>
      sides === 100
        ? [makeModel(10, 'tens'), makeModel(10, 'units')]
        : [makeModel(sides)],
    [sides],
  );
  const shadow = useMemo(shadowTexture, []);
  useEffect(() => () => models.forEach((m) => m.dispose()), [models]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  const group = useRef<T.Group>(null);
  const preview = !values.length;
  const dice = useMemo(
    () =>
      splitValues(sides, preview ? [sides] : values).map((value, i) => {
        const model = models[i % models.length]!;
        const target =
          model.faces[sides === 100 ? value : value - 1]!.rotation.clone();
        const seed = Math.random();
        const tilt = preview ? 0.43 : sides === 6 ? 0.21 : 0.09;
        target.premultiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(
              tilt,
              -tilt * 0.7,
              preview ? -0.16 : (seed - 0.5) * 0.46,
            ),
          ),
        );
        return {
          model,
          target,
          seed,
          axis: new T.Vector3(0.25 - seed, 0.95, 0.32).normalize(),
          spin: new T.Quaternion(),
        };
      }),
    [models, values, preview, sides],
  );
  const start = useRef<number | null>(null);
  useEffect(() => {
    start.current = null;
    invalidate();
  }, [dice, invalidate, rolling]);

  useFrame(() => {
    if (!group.current) return;
    const now = performance.now();
    start.current ??= now;
    const pairs = sides === 100 ? 2 : 1;
    const count = dice.length / pairs;
    const cols = Math.min(
      count,
      Math.max(1, Math.ceil(Math.sqrt((count * width) / (height * pairs)))),
    );
    const rows = Math.ceil(count / cols);
    const radius = Math.min(
      preview ? 128 : 105,
      width / (cols * pairs * 2.45),
      height / (rows * 2.55),
    );
    const spacing = radius * 2.22;
    let moving = false;
    dice.forEach(({ target, seed, axis, spin }, i) => {
      const index = Math.floor(i / pairs);
      const row = Math.floor(index / cols);
      const rowLength = Math.min(cols, count - row * cols);
      const col = ((index % cols) - rowLength / 2) * pairs + (i % pairs) + 0.5;
      const endX = col * spacing;
      const endY = ((rows - 1) / 2 - row) * spacing;
      // Keep a lane for each die in a row, with alternate rows entering
      // from opposite edges. The leading die rebounds at the rail.
      const lane = dice[row * cols * pairs]!.seed;
      const t = rolling
        ? T.MathUtils.clamp(
            (now - start.current! - lane * 120) / (1390 + lane * 260),
            0,
            1,
          )
        : 1;
      moving ||= t < 1;
      const extent = ((rowLength * pairs - 1) * spacing) / 2;
      const direction = row % 2 ? -1 : 1;
      const launch = -direction * (width / 2 + radius + extent);
      const rail = direction * (width / 2 - radius - extent);
      const bank = 0.49 + lane * 0.1;
      const before = t / bank;
      const offset =
        t < bank
          ? T.MathUtils.lerp(launch, rail, before * (1.25 - 0.25 * before))
          : rail * ((1 - t) / (1 - bank)) ** 2;
      const x = endX + offset;
      const y =
        endY + (seed - 0.5) * (height / rows - 2 * radius) * (1 - t) ** 2;
      // Successive parabolic flights shorten as energy dissipates.
      let lift = 0;
      for (const [from, to] of [
        [0, 0.42],
        [0.42, 0.69],
        [0.69, 0.86],
        [0.86, 0.96],
        [0.96, 1],
      ] as const) {
        if (t >= from && t < to) lift = 22 * (t - from) * (to - t);
      }
      const mesh = group.current!.children[2 * i]!;
      const shade = group.current!.children[2 * i + 1]!;
      const angle = offset / Math.max(radius, width / 22);
      spin.setFromAxisAngle(
        axis,
        angle - direction * (1 - t) ** 2 * Math.PI * (2 + seed),
      );
      mesh.quaternion.copy(spin).multiply(target);
      mesh.scale.setScalar(radius * (1 + lift * 0.19));
      mesh.position.set(x, y + lift * radius * 0.4, 200 + lift * 150 + i);
      shade.position.set(
        x + radius * (0.09 + lift * 0.35),
        y - radius * (0.18 + lift * 0.28),
        0,
      );
      shade.scale.setScalar(radius * (2.6 + lift));
      (shade as T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>).material.opacity =
        1 - lift * 0.6;
    });
    if (moving) invalidate();
    else if (rolling) onSettled();
  });
  return (
    <>
      <ambientLight intensity={1.12} />
      <directionalLight
        position={[-4, 6, 7]}
        intensity={2.45}
        color="#fff2db"
      />
      <directionalLight
        position={[5, -2, 2]}
        intensity={1.55}
        color="#92baff"
      />
      <group ref={group}>
        {dice.flatMap(({ model }, i) => [
          <mesh
            key={'die' + i}
            geometry={model.geometry}
            material={model.material}
            dispose={null}
          />,
          <mesh key={'shadow' + i}>
            <planeGeometry />
            <meshBasicMaterial map={shadow} transparent depthWrite={false} />
          </mesh>,
        ])}
      </group>
    </>
  );
}

export function DiceScene(props: Props) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 1000], near: 1, far: 1500 }}
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, toneMapping: T.NoToneMapping }}
    >
      <Table {...props} />
    </Canvas>
  );
}
