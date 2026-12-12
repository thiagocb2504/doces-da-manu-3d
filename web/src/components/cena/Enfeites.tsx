"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type InstancedMesh,
  type MeshStandardMaterial,
  Object3D,
  Vector3,
} from "three";
import { estado } from "@/lib/cena/estado";
import { geometriaBandeirinha, pontoDoVaral } from "@/lib/cena/formas";

// a tenda do Blender: meia largura 1,55 m, altura 2,3 m, frente em z = 1,15
const LX = 1.55;
const ALT = 2.3;
const FRENTE = 1.15;

type Varal = { a: Vector3; b: Vector3; ceder: number; luz: boolean };

const MASTROS: [number, number, number][] = [
  [-4.8, 3.05, 4.4],
  [4.6, 3.15, 5.0],
  [0.3, 3.55, 10.2],
];

const VARAIS: Varal[] = [
  { a: new Vector3(-LX, ALT, FRENTE), b: new Vector3(...MASTROS[0]), ceder: 0.35, luz: true },
  { a: new Vector3(LX, ALT, FRENTE), b: new Vector3(...MASTROS[1]), ceder: 0.35, luz: true },
  { a: new Vector3(...MASTROS[0]), b: new Vector3(...MASTROS[1]), ceder: 0.7, luz: true },
  { a: new Vector3(...MASTROS[0]), b: new Vector3(...MASTROS[2]), ceder: 0.55, luz: false },
  { a: new Vector3(...MASTROS[1]), b: new Vector3(...MASTROS[2]), ceder: 0.55, luz: false },
  { a: new Vector3(-LX, ALT + 0.03, FRENTE + 0.03), b: new Vector3(LX, ALT + 0.03, FRENTE + 0.03), ceder: 0.12, luz: true },
];

const CORES = ["#ffc21a", "#cf1d24", "#2343b8", "#1f9a4a", "#f06a24", "#f48fb1", "#fff3e0"];

/** Bandeirinhas de papel de seda que balançam com o vento. */
function Bandeirinhas() {
  const geo = useMemo(() => geometriaBandeirinha(0.17, 0.22), []);
  const lista = useMemo(() => {
    const out: { p: Vector3; giro: number; fase: number; cor: string }[] = [];
    let k = 0;
    VARAIS.slice(0, 5).forEach((v) => {
      const n = Math.floor(v.a.distanceTo(v.b) / 0.24);
      const dir = new Vector3().subVectors(v.b, v.a);
      const giro = Math.atan2(-dir.z, dir.x);
      for (let i = 1; i < n; i++) {
        out.push({ p: pontoDoVaral(v.a, v.b, i / n, v.ceder), giro, fase: k * 0.7, cor: CORES[k % CORES.length] });
        k++;
      }
    });
    return out;
  }, []);
  const ref = useRef<InstancedMesh>(null);
  const o = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    const c = new Color();
    lista.forEach((b, i) => ref.current?.setColorAt(i, c.set(b.cor)));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [lista]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = estado.reduzir ? 0 : clock.elapsedTime;
    lista.forEach((b, i) => {
      o.position.copy(b.p);
      o.rotation.set(Math.sin(t * 1.5 + b.fase) * 0.3 + 0.08, b.giro, Math.sin(t * 2.1 + b.fase) * 0.05);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  const fios = useMemo(() => {
    const pts: number[] = [];
    const a = new Vector3();
    const b = new Vector3();
    VARAIS.forEach((v) => {
      for (let i = 0; i < 32; i++) {
        pontoDoVaral(v.a, v.b, i / 32, v.ceder, a);
        pontoDoVaral(v.a, v.b, (i + 1) / 32, v.ceder, b);
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, undefined, lista.length]} frustumCulled={false} castShadow>
        <meshStandardMaterial roughness={0.85} side={DoubleSide} transparent opacity={0.94} />
      </instancedMesh>
      <lineSegments geometry={fios}>
        <lineBasicMaterial color="#3a2a1c" />
      </lineSegments>
      {MASTROS.map((m) => (
        <mesh key={m.join()} position={[m[0], m[1] / 2, m[2]]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, m[1], 12]} />
          <meshStandardMaterial color="#7a5232" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** Lâmpadas de verdade no varal: de dia apagadas, à noite acesas (o brilho vem do pós-processamento). */
function Luzinhas() {
  const pontos = useMemo(() => {
    const out: Vector3[] = [];
    VARAIS.filter((v) => v.luz).forEach((v) => {
      const n = Math.floor(v.a.distanceTo(v.b) / 0.32);
      for (let i = 0; i <= n; i++) out.push(pontoDoVaral(v.a, v.b, i / n, v.ceder).add(new Vector3(0, -0.05, 0)));
    });
    return out;
  }, []);
  const ref = useRef<InstancedMesh>(null);
  const mat = useRef<MeshStandardMaterial>(null);
  useLayoutEffect(() => {
    const o = new Object3D();
    pontos.forEach((p, i) => {
      o.position.copy(p);
      o.scale.set(1, 1.35, 1);
      o.updateMatrix();
      ref.current?.setMatrixAt(i, o.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [pontos]);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    const n = estado.noite;
    const pisca = estado.reduzir ? 1 : 0.94 + Math.sin(clock.elapsedTime * 3.1) * 0.06;
    mat.current.emissiveIntensity = (0.15 + Math.max(0, n - 0.15) * 7) * pisca;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pontos.length]}>
      <sphereGeometry args={[0.02, 16, 12]} />
      <meshStandardMaterial ref={mat} color="#fff4dc" emissive="#ffb35a" emissiveIntensity={0.2} roughness={0.15} toneMapped={false} />
    </instancedMesh>
  );
}

export function Enfeites() {
  return (
    <>
      <Bandeirinhas />
      <Luzinhas />
    </>
  );
}
