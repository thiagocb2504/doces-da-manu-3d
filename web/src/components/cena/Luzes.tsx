"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { DirectionalLight, PointLight } from "three";
import { estado } from "@/lib/cena/estado";
import { SOL } from "./Fundo";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * O sol é o da foto do céu (mesma direção), baixo e dourado, com sombra macia.
 * A luz ambiente vem do próprio HDRI (Fundo). À noite, as lâmpadas da barraca esquentam a mesa.
 */
export function Luzes({ leve }: { leve: boolean }) {
  const sol = useRef<DirectionalLight>(null);
  const lampada = useRef<PointLight>(null);
  const lampada2 = useRef<PointLight>(null);
  const rebatedor = useRef<DirectionalLight>(null);

  useLayoutEffect(() => {
    const s = sol.current;
    if (!s) return;
    s.target.position.set(0, 0.6, 0.4);
    s.target.updateMatrixWorld();
    const c = s.shadow.camera;
    c.left = -3.6;
    c.right = 3.6;
    c.top = 3.6;
    c.bottom = -3.6;
    c.near = 1;
    c.far = 40;
    c.updateProjectionMatrix();
    s.shadow.bias = -0.00025;
    s.shadow.normalBias = 0.012;
    s.shadow.radius = 4;
  }, []);

  useFrame(({ clock, camera, gl }) => {
    const n = estado.noite;
    // de perto (mesa de doces), entra a luz de estúdio: rebatedor quente e forte, como em foto de comida
    const dx = camera.position.x - estado.foco.x;
    const dy = camera.position.y - estado.foco.y;
    const dz = camera.position.z - estado.foco.z;
    const perto = 1 - Math.min(1, Math.max(0, (Math.hypot(dx, dy, dz) - 0.4) / 1.2));
    const tremor = estado.reduzir ? 1 : 0.95 + Math.sin(clock.elapsedTime * 7.3) * 0.025 + Math.sin(clock.elapsedTime * 13.1) * 0.025;
    if (sol.current) sol.current.intensity = mix(7, 0, Math.min(1, n * 1.4));
    // à noite o sol apaga: a sombra dele para de ser redesenhada a cada quadro
    gl.shadowMap.autoUpdate = (sol.current?.intensity ?? 0) > 0.01;
    if (!gl.shadowMap.autoUpdate) gl.shadowMap.needsUpdate = false;
    if (rebatedor.current) rebatedor.current.intensity = mix(2.2, 0.25, n) + perto * 3.2;
    if (lampada.current) lampada.current.intensity = mix(0, 3.2, Math.max(0, n - 0.2) / 0.8) * tremor;
    if (lampada2.current) lampada2.current.intensity = mix(0, 1.6, Math.max(0, n - 0.2) / 0.8) * tremor;
  });

  // 2048 px cobrindo 7,2 m dá ~3,5 mm por pixel de sombra: 4096 custava quatro vezes mais sem diferença visível
  const tam = leve ? 1024 : 2048;
  return (
    <>
      <directionalLight
        ref={sol}
        position={[SOL.x * 18, SOL.y * 18 + 1.5, SOL.z * 18]}
        color="#ffc28a"
        intensity={7}
        castShadow
        shadow-mapSize-width={tam}
        shadow-mapSize-height={tam}
      />
      {/* rebatedor: luz macia do lado da câmera, como na foto de comida em contraluz */}
      <directionalLight ref={rebatedor} position={[1.5, 2.6, 6]} color="#ffe2bf" intensity={2.2} />
      <pointLight ref={lampada} position={[0, 2.05, 0.9]} color="#ffb060" distance={6} decay={2} intensity={0} />
      <pointLight ref={lampada2} position={[0, 1.6, 2.3]} color="#ff9a48" distance={5} decay={2} intensity={0} />
    </>
  );
}
