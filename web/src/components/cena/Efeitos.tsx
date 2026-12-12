"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useRef } from "react";
import { Vector3 } from "three";
import { estado } from "@/lib/cena/estado";

/**
 * O acabamento de foto: oclusão de ambiente nos cantos e encostos, desfoque de fundo só quando a câmera
 * chega perto de um doce (de longe tudo fica nítido), brilho só nas lâmpadas e tom ACES.
 */
export function Efeitos({ leve }: { leve: boolean }) {
  const dof = useRef<DepthOfFieldEffect>(null);
  const camera = useThree((s) => s.camera);
  const foco = useRef(new Vector3());
  useFrame(() => {
    const e = dof.current;
    if (!e) return;
    const d = camera.position.distanceTo(foco.current.set(estado.foco.x, estado.foco.y, estado.foco.z));
    const cm = e.cocMaterial as unknown as { worldFocusDistance: number; worldFocusRange: number };
    cm.worldFocusDistance = d;
    // perto de um doce (20–30 cm): o doce e a mesa em volta nítidos, só o fundo da barraca suaviza.
    // Longe: o efeito some de vez (ele mistura uma imagem em meia resolução, que borra tudo).
    const perto = Math.min(1, Math.max(0, (1.0 - d) / 0.5));
    cm.worldFocusRange = Math.max(0.12, d * 0.8);
    e.bokehScale = 2;
    e.blendMode.opacity.value = perto;
  });
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.35} distanceFalloff={0.6} intensity={leve ? 2 : 2.6} quality={leve ? "medium" : "high"} halfRes={leve} />
      <DepthOfField ref={dof} worldFocusDistance={2} worldFocusRange={1} bokehScale={2} />
      {/* só o que brilha de verdade (lâmpadas acesas) passa do limiar: o céu claro não vira névoa */}
      <Bloom luminanceThreshold={1.6} luminanceSmoothing={0.1} intensity={0.8} mipmapBlur />
      <Vignette offset={0.35} darkness={0.35} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
