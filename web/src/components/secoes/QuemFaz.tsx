import type { CSSProperties } from "react";
import { Destaque } from "@/components/Destaque";
import { Imagem } from "@/components/Imagem";
import { HISTORIA, POLAROIDS, TEXTOS } from "@/lib/conteudo";

const MANU = POLAROIDS.find((p) => p.foto === "foto-15")!;
const OUTRAS = POLAROIDS.filter((p) => p.foto !== "foto-15").slice(0, 2);

function Prendedor() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 44" className="absolute -top-6 left-1/2 h-11 w-5 -translate-x-1/2 drop-shadow">
      <rect x="2" y="0" width="16" height="44" rx="3" fill="#d9a466" />
      <rect x="9" y="0" width="2" height="44" fill="#a8743f" />
      <circle cx="10" cy="17" r="3" fill="#c9ccd6" />
    </svg>
  );
}

/** A Manu: a foto dela presa na lona da barraca, com duas fotos menores do trabalho. */
export function QuemFaz() {
  return (
    <section id="quem-faz" data-parada="quem-faz" data-segura="0.25" className="relative min-h-[150svh] py-[18svh]">
      <div className="wrap grid items-center gap-12 lg:grid-cols-12">
        <div className="veu lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <h2 className="titulo-secao sobre-ceu">
            <Destaque texto={TEXTOS.quemFaz.titulo} />
          </h2>
          <div className="sobre-ceu mt-7 max-w-md space-y-4 text-lg">
            {HISTORIA.paragrafos.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:max-w-none">
          <figure className="polaroid relative mx-auto w-[78%]" style={{ "--giro": "-3deg" } as CSSProperties}>
            <Prendedor />
            <div className="aspect-[9/14] overflow-hidden">
              <Imagem nome={MANU.foto} alt={MANU.alt} sizes="(min-width: 1024px) 30vw, 70vw" className="size-full object-cover object-[50%_62%]" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-2 text-center font-mao text-2xl">{MANU.legenda}</figcaption>
          </figure>
          {OUTRAS.map((p, i) => (
            <figure
              key={p.foto}
              className={`polaroid absolute w-[42%] pb-9 ${i === 0 ? "-top-6 -right-2" : "-bottom-10 -left-3"}`}
              style={{ "--giro": i === 0 ? "7deg" : "-8deg" } as CSSProperties}
            >
              <Prendedor />
              <div className="aspect-square overflow-hidden">
                <Imagem nome={p.foto} alt={p.alt} sizes="(min-width: 1024px) 16vw, 38vw" className="size-full object-cover" />
              </div>
              <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-mao text-lg">{p.legenda}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
