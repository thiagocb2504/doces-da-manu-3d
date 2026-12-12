import type { CSSProperties } from "react";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Destaque } from "@/components/Destaque";
import { Imagem } from "@/components/Imagem";
import { MENSAGENS } from "@/lib/contato";
import { ALT_FOTOS_FESTAS, FOTOS_FESTAS, TEXTOS, TITULOS_FESTAS } from "@/lib/conteudo";

const GIROS = [-4, 3, -2, 5, -3, 2, -5];

/** Festas: a câmera olha para as bandeirinhas e as fotos da barraca ficam penduradas num varal. */
export function FestasEventos() {
  return (
    <section id="festas" data-parada="festas" data-segura="0.3" className="relative min-h-[150svh] py-[16svh]">
      <div className="wrap grid items-start gap-6 lg:grid-cols-12">
        <h2 className="veu titulo-secao sobre-ceu lg:col-span-7">
          <Destaque texto={TEXTOS.festas.titulo} />
        </h2>
        <div className="veu sobre-ceu max-w-sm text-lg lg:col-span-4 lg:col-start-9 lg:pt-3">
          <p>{TEXTOS.festas.barraca}</p>
          <p className="mt-4">{TEXTOS.festas.encomenda}</p>
          <BotaoWhatsApp variante="principal" mensagem={MENSAGENS.festa} className="mt-6">
            {TEXTOS.festas.botao}
          </BotaoWhatsApp>
        </div>
      </div>

      {/* varal: no computador as sete fotos cabem inteiras; no celular desliza de lado e cada foto para centralizada */}
      <div className="relative mt-[14svh]">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-3 h-10 w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
          <path d="M0 1 Q50 9 100 1" fill="none" stroke="#2a1a10" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul
          aria-label="Fotos da barraca nas festas"
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-[14vw] pt-6 pb-14 [scrollbar-width:none] lg:justify-center lg:gap-[1.1vw] lg:overflow-visible lg:px-[2.5vw]"
        >
          {FOTOS_FESTAS.map((foto, i) => (
            <li key={foto} className="shrink-0 snap-center lg:max-w-[15rem] lg:min-w-0 lg:flex-1" style={{ marginTop: `${Math.abs(3 - i) * 0.55}rem` }}>
              <figure className="polaroid relative w-[72vw] max-w-[18rem] lg:w-full" style={{ "--giro": `${GIROS[i % GIROS.length]}deg` } as CSSProperties}>
                <svg aria-hidden="true" viewBox="0 0 20 44" className="absolute -top-6 left-1/2 h-11 w-5 -translate-x-1/2 drop-shadow">
                  <rect x="2" y="0" width="16" height="44" rx="3" fill="#d9a466" />
                  <rect x="9" y="0" width="2" height="44" fill="#a8743f" />
                  <circle cx="10" cy="17" r="3" fill="#c9ccd6" />
                </svg>
                <div className="aspect-[4/5] overflow-hidden">
                  <Imagem nome={foto} alt={ALT_FOTOS_FESTAS[foto]} sizes="(min-width: 1024px) 14vw, 72vw" className="size-full object-cover" />
                </div>
                <figcaption className="absolute inset-x-2 bottom-2 truncate text-center font-mao text-[1.35rem] leading-tight lg:text-[clamp(0.95rem,1.15vw,1.3rem)]">{TITULOS_FESTAS[foto]}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
