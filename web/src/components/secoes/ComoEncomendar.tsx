import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Destaque } from "@/components/Destaque";
import { PASSOS, TEXTOS } from "@/lib/conteudo";

/** Três passos, do lado oposto da barraca; a sequência importa, por isso os números. */
export function ComoEncomendar() {
  return (
    <section id="como-encomendar" data-parada="como-encomendar" data-segura="0.3" className="relative min-h-[140svh] py-[18svh]">
      <div className="wrap grid lg:grid-cols-12">
        <div className="veu lg:col-span-6 lg:col-start-7">
          <h2 className="titulo-secao sobre-ceu">
            <Destaque texto={TEXTOS.comoEncomendar.titulo} />
          </h2>
          <ol className="mt-12 space-y-10">
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo} className="grid grid-cols-[3.5rem_1fr] items-start gap-5">
                <span className="flex size-14 items-center justify-center rounded-full bg-girassol font-display text-2xl font-extrabold text-chocolate shadow-[0_14px_30px_-12px_rgb(14_20_66_/_0.8)]">
                  {i + 1}
                </span>
                <div className="sobre-ceu pt-1">
                  <h3 className="text-[1.75rem] leading-tight">{passo.titulo}</h3>
                  <p className="mt-1.5 max-w-sm text-lg text-creme/95">{passo.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="sobre-ceu mt-12 font-semibold">{TEXTOS.comoEncomendar.regiao}</p>
          <BotaoWhatsApp variante="principal" className="mt-5">
            {TEXTOS.abertura.botao}
          </BotaoWhatsApp>
        </div>
      </div>
    </section>
  );
}
