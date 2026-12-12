import { siInstagram } from "simple-icons";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { Destaque } from "@/components/Destaque";
import { INSTAGRAM_URL } from "@/lib/contato";
import { TEXTOS } from "@/lib/conteudo";

/** Noite de São João: luzinhas e fogueira acesas no 3D, o convite final por cima. `ano` vem do build. */
export function Final({ ano }: { ano: number }) {
  return (
    <section id="final" data-parada="final" className="relative flex min-h-svh flex-col">
      <div className="wrap flex flex-1 flex-col justify-start pt-[14svh] lg:justify-center lg:pt-0">
        <div className="veu max-w-xl lg:max-w-[46%]">
          <h2 className="sobre-ceu text-[3.6rem] leading-[0.9] sm:text-7xl lg:text-[6rem]">
            <Destaque texto={TEXTOS.final.titulo} />
          </h2>
          <p className="sobre-ceu mt-7 max-w-md text-lg sm:text-xl">{TEXTOS.final.texto}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <BotaoWhatsApp variante="grande">{TEXTOS.final.botao}</BotaoWhatsApp>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="botao-contorno min-h-16 gap-2.5 px-8 text-lg">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="currentColor">
                <path d={siInstagram.path} />
              </svg>
              <span>{TEXTOS.final.instagram}</span>
            </a>
          </div>
        </div>
      </div>

      <footer className="wrap">
        <div className="sobre-ceu flex flex-col gap-2 border-t border-creme/20 py-6 text-sm text-creme/85 sm:flex-row sm:justify-between">
          <span>
            © {ano} {TEXTOS.marca}
          </span>
          <span>{TEXTOS.comoEncomendar.regiao}</span>
        </div>
      </footer>
    </section>
  );
}
