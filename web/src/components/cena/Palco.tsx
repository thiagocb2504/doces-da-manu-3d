"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, Vector3 } from "three";
import { estado } from "@/lib/cena/estado";
import { poseNaRolagem } from "@/lib/cena/trilho";
import { Efeitos } from "./Efeitos";
import { Enfeites } from "./Enfeites";
import { Fundo } from "./Fundo";
import { Grama } from "./Grama";
import { Luzes } from "./Luzes";
import { DocesFoto } from "./DocesFoto";
import { BarracaModelo } from "./Modelos";


/** A câmera segue o trilho da rolagem, com um leve balanço e o mouse empurrando de leve. */
function Camera() {
  const { camera, size } = useThree();
  const pos = useRef(new Vector3(3.4, 1.85, 8.6));
  const alvo = useRef(new Vector3(0, 1.35, 0));
  const tela = useRef<[number, number]>([0, 0]);
  const destino = useRef(new Vector3());
  const destinoAlvo = useRef(new Vector3());
  const primeira = useRef(true);

  useFrame(({ clock }, dt) => {
    // câmera de inspeção para testes automatizados (window.__camInspecao = [x,y,z, ax,ay,az])
    const inspecao = (window as unknown as { __camInspecao?: number[] }).__camInspecao;
    if (inspecao) {
      camera.position.set(inspecao[0], inspecao[1], inspecao[2]);
      camera.lookAt(inspecao[3], inspecao[4], inspecao[5]);
      camera.clearViewOffset();
      estado.foco.x = inspecao[3];
      estado.foco.y = inspecao[4];
      estado.foco.z = inspecao[5];
      return;
    }
    const pose = poseNaRolagem(estado.paradas, estado.rolagem);
    if (!pose) return;
    const k = estado.reduzir || primeira.current ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 3.2);
    primeira.current = false;
    const d = destino.current.set(...pose.pos);
    if (!estado.reduzir) {
      // o quanto a câmera balança acompanha a distância: nos doces (20 cm) quase nada
      const dist = d.distanceTo(destinoAlvo.current.set(...pose.alvo));
      const perto = Math.min(1, dist / 6);
      const t = clock.elapsedTime;
      d.x += (estado.mouse.x * 0.28 + Math.sin(t * 0.23) * 0.07) * perto;
      d.y += (-estado.mouse.y * 0.12 + Math.sin(t * 0.31) * 0.035) * perto;
    }
    pos.current.lerp(d, k);
    alvo.current.lerp(destinoAlvo.current.set(...pose.alvo), k);
    tela.current[0] += (pose.tela[0] - tela.current[0]) * k;
    tela.current[1] += (pose.tela[1] - tela.current[1]) * k;
    estado.noite += (pose.noite - estado.noite) * k;
    estado.foco.x = alvo.current.x;
    estado.foco.y = alvo.current.y;
    estado.foco.z = alvo.current.z;
    camera.position.copy(pos.current);
    camera.lookAt(alvo.current);
    const { width: w, height: h } = size;
    camera.setViewOffset(w, h, -tela.current[0] * w, -tela.current[1] * h, w, h);
  });
  return null;
}

/** Com movimento reduzido o canvas só desenha sob pedido: a rolagem e o tamanho pedem um quadro. */
function Despertador() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!estado.reduzir) return;
    const pedir = () => invalidate();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    const id = window.setInterval(() => {
      if (estado.sujo) {
        estado.sujo = false;
        invalidate();
      }
    }, 120);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      window.clearInterval(id);
    };
  }, [invalidate]);
  return null;
}

/** Avisa a página quando a cena já carregou e desenhou o primeiro quadro (o canvas aparece sem piscar). */
function PrimeiroQuadro({ aoDesenhar }: { aoDesenhar: () => void }) {
  const feito = useRef(false);
  useFrame(() => {
    if (feito.current) return;
    feito.current = true;
    requestAnimationFrame(() => requestAnimationFrame(aoDesenhar));
  });
  return null;
}

/** Menor densidade de pixels que a cena aceita quando o aparelho engasga. */
const MINIMO = 0.75;

type Props = { leve: boolean; reduzir: boolean; aoFicarPronto: () => void; aoPerderContexto: () => void };

export function Palco({ leve, reduzir, aoFicarPronto, aoPerderContexto }: Props) {
  // nunca passa da densidade da própria tela (um número fixo no Canvas é usado como está: em monitor
  // comum, 2 desenhava quatro vezes os pixels). Celular: menos pixels e nenhum pós-processamento.
  const [maximo] = useState(() => Math.min(window.devicePixelRatio || 1, leve ? 1.25 : 1.5));
  const [dpr, setDpr] = useState(maximo);
  // aparelho que não aguenta nem com menos pixels: desliga o pós-processamento
  const [efeitos, setEfeitos] = useState(!leve);
  return (
    <Canvas
      dpr={dpr}
      flat={!leve}
      shadows="percentage"
      frameloop={reduzir ? "demand" : "always"}
      camera={{ fov: leve ? 40 : 34, near: 0.01, far: 300, position: [3.4, 1.85, 8.6] }}
      gl={{ antialias: leve, powerPreference: "high-performance", alpha: false, stencil: false, toneMapping: ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.setClearColor("#ff9961");
        // o celular derruba o 3D quando falta memória de vídeo: aí a página troca para a foto
        gl.domElement.addEventListener("webglcontextlost", aoPerderContexto, { once: true });
      }}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(MINIMO, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(maximo, d + 0.25))}
        flipflops={3}
        onFallback={() => {
          setDpr(MINIMO);
          setEfeitos(false);
        }}
      />
      <Camera />
      <Despertador />
      <Suspense fallback={null}>
        <Fundo leve={leve} />
        <Luzes leve={leve} />
        <Grama leve={leve} />
        <BarracaModelo leve={leve} />
        <DocesFoto />
        <Enfeites />
        {efeitos && <Efeitos />}
        <PrimeiroQuadro aoDesenhar={aoFicarPronto} />
      </Suspense>
    </Canvas>
  );
}
