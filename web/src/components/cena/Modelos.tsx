"use client";

import { useGLTF } from "@react-three/drei";
import { useLayoutEffect } from "react";
import { DoubleSide, RepeatWrapping, type Material, type Mesh, MeshPhysicalMaterial, type MeshStandardMaterial, type Object3D } from "three";
import { caminho } from "@/lib/caminho";

// a barraca feita no Blender (assets-3d/scripts) e compactada com meshopt + WebP
const url = (nome: string) => caminho(`/3d/${nome}.glb`);

/** Realces por material (nome dado no Blender), para a câmera do site. */
const REALCE: Record<string, { cor: number; aspereza?: number; verniz?: number }> = {};

function prepararMateriais(raiz: Object3D, { sombra = true }: { sombra?: boolean } = {}) {
  raiz.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as Material[];
    const plastico = mats.some((x) => x instanceof MeshPhysicalMaterial && (x.transmission > 0.5 || x.name.startsWith("plastico")));
    m.castShadow = sombra && !plastico;
    m.receiveShadow = true;
    for (const mat of mats) {
      const s = mat as MeshStandardMaterial;
      if (mat.name.startsWith("selo")) {
        // etiqueta da Manu: recorte pela borda ondulada, visível dos dois lados
        s.alphaTest = 0.5;
        s.transparent = false;
        s.side = DoubleSide;
        s.roughness = 0.4;
        m.renderOrder = 2;
      } else if (s.map && s.alphaTest === 0 && s.transparent && !plastico) {
        // pétalas e folhas: recorte pela transparência, sem ordenar camadas, visíveis dos dois lados
        s.alphaTest = 0.45;
        s.transparent = false;
        s.side = DoubleSide;
      }
      if (mat instanceof MeshPhysicalMaterial && mat.transmission > 0.5) {
        // plástico do pote: transparente com reflexo e verniz (a transmissão de verdade sai como cromo
        // com o pós-processamento); fica translúcido e mostra o doce dentro
        mat.transmission = 0;
        mat.metalness = 0;
        mat.transparent = true;
        // o pote tem quatro camadas de plástico (paredes e tampa): cada uma reflete só um pouquinho
        mat.opacity = 0.07;
        mat.roughness = 0.1;
        mat.clearcoat = 0.35;
        mat.clearcoatRoughness = 0.06;
        mat.envMapIntensity = 0.45;
        mat.specularIntensity = 0.5;
        mat.depthWrite = false;
        mat.side = DoubleSide;
      }
      if (!s.map && !s.vertexColors) s.side = DoubleSide;
      // ajuste fino de luz para a câmera do site (contraluz de fim de tarde)
      const realce = REALCE[mat.name];
      if (realce) {
        s.color.multiplyScalar(realce.cor);
        if (realce.aspereza !== undefined) s.roughness = realce.aspereza;
        if (realce.verniz !== undefined && mat instanceof MeshPhysicalMaterial) mat.clearcoat = realce.verniz;
      }
      if (mat instanceof MeshPhysicalMaterial && mat.sheen > 0.15) mat.sheen = 0.15;
      // a trama do tecido é fina: o mapa normal repete bem mais que a estampa
      if (s.normalMap && /chita|lona/.test(mat.name)) {
        s.normalMap.wrapS = s.normalMap.wrapT = RepeatWrapping;
        s.normalMap.repeat.set(14, 14);
        s.normalScale.setScalar(0.35);
        s.normalMap.needsUpdate = true;
      }
    }
  });
}

/** A barraca (lona, toalha de chita, estante, faixa, cardápio e girassóis). */
/** A barraca: no celular, a versão com texturas de 1024 px (a de 2048 passa da memória de vídeo). */
export function BarracaModelo({ leve }: { leve: boolean }) {
  const { scene } = useGLTF(url(leve ? "barraca-celular" : "barraca"), false, true);
  useLayoutEffect(() => prepararMateriais(scene), [scene]);
  return <primitive object={scene} />;
}
