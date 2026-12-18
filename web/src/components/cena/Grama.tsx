"use client";

import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { CanvasTexture, CircleGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader } from "three";
import { caminho } from "@/lib/caminho";

const RAIO = 45;
const TAMANHO_TEXTURA = 1.6; // metros cobertos por uma repetição da foto da grama

function tela(desenhar: (g: CanvasRenderingContext2D) => void, L = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = L;
  desenhar(c.getContext("2d")!);
  return new CanvasTexture(c);
}

/** Borda que some aos poucos: o gramado termina antes do horizonte da foto do céu. */
function bordaMacia() {
  return tela((g) => {
    const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.62, "#fff");
    grad.addColorStop(1, "#000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
  });
}

/** Manchas grandes de claro e escuro: o gramado não parece um ladrilho repetido de longe. */
function manchas() {
  return tela((g) => {
    g.fillStyle = "#c8c8c8";
    g.fillRect(0, 0, 512, 512);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const raio = 12 + r() * 60;
      const claro = r() > 0.5;
      const grad = g.createRadialGradient(x, y, 0, x, y, raio);
      grad.addColorStop(0, claro ? "rgba(255,255,255,0.35)" : "rgba(60,60,60,0.35)");
      grad.addColorStop(1, "rgba(128,128,128,0)");
      g.fillStyle = grad;
      g.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    }
  });
}

/** Gramado com textura fotográfica (Poly Haven, CC0), que recebe as sombras da barraca e dos doces. */
export function Grama({ leve }: { leve: boolean }) {
  // 1024 px por ladrilho de 1,6 m dá 1,5 mm por pixel: a versão de 2048 (4 MB) não aparecia na tela
  const originais = useLoader(TextureLoader, [
    caminho("/3d/chao/grama-cor-celular.webp"),
    caminho("/3d/chao/grama-normal-celular.webp"),
    caminho("/3d/chao/grama-aspereza-celular.webp"),
  ]);
  const alfa = useMemo(() => bordaMacia(), []);
  const variacao = useMemo(() => {
    const t = manchas();
    t.channel = 1; // usa o UV do disco inteiro (sem repetir)
    return t;
  }, []);
  const geometria = useMemo(() => {
    const g = new CircleGeometry(RAIO, 128);
    g.setAttribute("uv1", g.getAttribute("uv").clone());
    return g;
  }, []);
  const [cor, normal, aspereza] = useMemo(() => {
    const n = (RAIO * 2) / TAMANHO_TEXTURA;
    return originais.map((o, i) => {
      const t = o.clone();
      t.wrapS = t.wrapT = RepeatWrapping;
      t.repeat.set(n, n);
      t.anisotropy = leve ? 4 : 16;
      if (i === 0) t.colorSpace = SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
  }, [originais, leve]);
  return (
    <mesh geometry={geometria} rotation-x={-Math.PI / 2} receiveShadow renderOrder={0}>
      <meshStandardMaterial
        map={cor}
        normalMap={normal}
        roughnessMap={aspereza}
        alphaMap={alfa}
        aoMap={variacao}
        aoMapIntensity={0.7}
        transparent
        depthWrite
        color="#b9b39a"
        envMapIntensity={0.8}
      />
    </mesh>
  );
}
