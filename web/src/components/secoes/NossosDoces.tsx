"use client";

import { motion } from "motion/react";
import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Destaque } from "@/components/Destaque";
import { Imagem } from "@/components/Imagem";
import { aoMudarDoce, cutucarDoce, estado } from "@/lib/cena/estado";
import { mensagemDoce } from "@/lib/contato";
import { DOCES, TEXTOS } from "@/lib/conteudo";
import { motionTokens } from "@/lib/movimento";

/** Quanto se rola (em svh) para passar de um doce ao próximo. */
const PASSO = 85;

/** Arrastar gira o doce da mesa; soltar com força deixa ele girando; um toque sem arrastar faz pular. */
function useGiro() {
  const toque = useRef<{ x: number; t: number; moveu: boolean; vel: number } | null>(null);
  return {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      toque.current = { x: e.clientX, t: performance.now(), moveu: false, vel: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const t = toque.current;
      if (!t) return;
      const dx = e.clientX - t.x;
      if (Math.abs(dx) > 3) t.moveu = true;
      const agora = performance.now();
      const giro = dx * 0.014;
      estado.doce.giro += giro;
      t.vel = giro / Math.max(0.008, (agora - t.t) / 1000);
      t.x = e.clientX;
      t.t = agora;
      estado.sujo = true;
    },
    onPointerUp() {
      const t = toque.current;
      toque.current = null;
      if (!t) return;
      if (!t.moveu) cutucarDoce();
      else estado.doce.giroVel = Math.max(-16, Math.min(16, t.vel * 0.6));
    },
    onPointerCancel() {
      toque.current = null;
    },
  };
}

export function NossosDoces() {
  const [ativo, setAtivo] = useState(0);
  useEffect(() => aoMudarDoce(setAtivo), []);
  const giro = useGiro();
  const doce = DOCES[ativo];

  const irPara = (i: number) => {
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector(`[data-parada="doce-${i}"]`)?.scrollIntoView({ behavior: reduzir ? "auto" : "smooth" });
  };

  return (
    <section id="doces" className="relative" style={{ height: `calc(${DOCES.length - 1} * ${PASSO}svh + 100svh)` }}>
      {/* marcadores do trilho: a câmera para em cada doce quando o marcador chega ao topo da tela */}
      {DOCES.map((d, i) => (
        <div key={d.id} aria-hidden="true" data-parada={`doce-${i}`} data-segura="0.5" className="absolute inset-x-0 h-px" style={{ top: `${i * PASSO}svh` }} />
      ))}

      <div className="sticky top-0 h-svh overflow-hidden">
        {/* onde o doce aparece: arrastar gira, tocar faz pular (só enfeite; o botão abaixo faz o mesmo pelo teclado) */}
        <div aria-hidden="true" className="area-giro absolute inset-x-0 top-[52%] bottom-0 lg:top-0 lg:left-[42%]" {...giro} />

        <div className="wrap pointer-events-none relative flex h-full flex-col pt-[4.5rem] lg:justify-center lg:pt-0">
          <div className="veu pointer-events-auto max-w-md lg:max-w-[38%]">
            <h2 className="sobre-ceu text-[1.9rem] leading-none sm:text-4xl">
              <Destaque texto={TEXTOS.doces.titulo} />
            </h2>
            <p className="sobre-ceu mt-3 hidden max-w-sm text-creme/90 sm:block">{TEXTOS.doces.texto}</p>

            <nav aria-label="Doces da mesa" className="-mx-5 mt-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
              <ul className="flex gap-2 sm:flex-wrap">
                {DOCES.map((d, i) => (
                  <li key={d.id} className="shrink-0">
                    <button type="button" className="ficha-doce" aria-current={i === ativo} onClick={() => irPara(i)}>
                      {d.nome}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <motion.div
              key={doce.id}
              initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
              className="mt-6 lg:mt-10"
              aria-live="polite"
            >
              <h3 className="sobre-ceu text-[2.9rem] leading-[0.92] sm:text-6xl lg:text-[4.5rem]">{doce.nome}</h3>
              <p className="sobre-ceu mt-3 max-w-sm text-lg">{doce.linha}</p>
              <div className="mt-6 flex items-center gap-4">
                <figure className="polaroid w-[5.5rem] shrink-0 p-1.5 pb-1.5 sm:w-28" style={{ "--giro": "-4deg" } as CSSProperties}>
                  <div className="aspect-square overflow-hidden">
                    <Imagem nome={doce.foto} alt={doce.alt} sizes="120px" className="size-full object-cover" />
                  </div>
                </figure>
                <div className="flex flex-col items-start gap-2.5">
                  <BotaoWhatsApp variante="principal" mensagem={mensagemDoce(doce.nome)}>
                    Quero {doce.nome.toLowerCase()}
                  </BotaoWhatsApp>
                  <button
                    type="button"
                    onClick={cutucarDoce}
                    className="sobre-ceu inline-flex items-center gap-1.5 text-sm font-medium text-creme/85 underline decoration-creme/40 underline-offset-4 hover:text-creme"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-3-6.7" />
                      <path d="M21 4v5h-5" />
                    </svg>
                    Fazer o doce pular
                  </button>
                </div>
              </div>
              <p className="sobre-ceu mt-4 hidden text-sm text-creme/75 lg:block">{TEXTOS.doces.dica}</p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
