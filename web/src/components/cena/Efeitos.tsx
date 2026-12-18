"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { type BloomEffect, type DepthOfFieldEffect, type Effect, ToneMappingMode } from "postprocessing";
import { useRef } from "react";
import { Vector3 } from "three";
import { estado } from "@/lib/cena/estado";

/**
 * Faz o efeito pular o próprio cálculo enquanto não aparece (opacidade zero): o compositor chama
 * update() de todos os efeitos a cada quadro, mesmo os invisíveis.
 */
function pularQuandoInvisivel(e: Effect & { __pula?: boolean }) {
  if (e.__pula !== undefined) return;
  const original = e.update.bind(e);
  e.update = (...args) => {
    if (e.blendMode.opacity.value > 0) original(...args);
  };
  e.__pula = true;
}

/**
 * O acabamento de foto: oclusão de ambiente nos cantos e encostos, desfoque de fundo só quando a câmera
 * chega perto de um doce (de longe tudo fica nítido), brilho só nas lâmpadas e tom ACES.
 */
export function Efeitos() {
  const dof = useRef<DepthOfFieldEffect>(null);
  const bloom = useRef<BloomEffect>(null);
  const camera = useThree((s) => s.camera);
  const foco = useRef(new Vector3());
  useFrame(() => {
    const e = dof.current;
    if (e) {
      pularQuandoInvisivel(e);
      const d = camera.position.distanceTo(foco.current.set(estado.foco.x, estado.foco.y, estado.foco.z));
      const cm = e.cocMaterial as unknown as { worldFocusDistance: number; worldFocusRange: number };
      cm.worldFocusDistance = d;
      // perto de um doce (20–30 cm): o doce e a mesa em volta nítidos, só o fundo da barraca suaviza.
      // Longe: o efeito some de vez (ele mistura uma imagem em meia resolução, que borra tudo).
      const perto = Math.min(1, Math.max(0, (1.0 - d) / 0.5));
      cm.worldFocusRange = Math.max(0.12, d * 0.8);
      e.bokehScale = 2;
      e.blendMode.opacity.value = perto;
    }
    const b = bloom.current;
    if (b) {
      // de dia nada passa do limiar: o brilho só entra quando as lâmpadas acendem
      pularQuandoInvisivel(b);
      b.blendMode.opacity.value = Math.min(1, Math.max(0, (estado.noite - 0.15) / 0.15));
    }
  });
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.35} distanceFalloff={0.6} intensity={2.4} quality="medium" halfRes />
      <DepthOfField ref={dof} worldFocusDistance={2} worldFocusRange={1} bokehScale={2} />
      {/* só o que brilha de verdade (lâmpadas acesas) passa do limiar: o céu claro não vira névoa */}
      <Bloom ref={bloom} luminanceThreshold={1.6} luminanceSmoothing={0.1} intensity={0.8} mipmapBlur />
      <Vignette offset={0.35} darkness={0.35} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
