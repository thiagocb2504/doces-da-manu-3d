import type { CSSProperties } from "react";
import { siInstagram } from "simple-icons";
import { BotaoWhatsApp } from "@/components/BotaoWhatsApp";
import { INSTAGRAM_URL } from "@/lib/contato";
import { SLOGAN, TEXTOS } from "@/lib/conteudo";
import { caminho } from "@/lib/caminho";

const PALAVRAS = SLOGAN.split(" ");
const LINKS = [
  { href: "#doces", texto: "Doces" },
  { href: "#quem-faz", texto: "A Manu" },
  { href: "#festas", texto: "Festas" },
  { href: "#como-encomendar", texto: "Como encomendar" },
];

/**
 * Primeira tela: a barraca em 3D ocupa tudo (Cena, atrás) e o slogan fica sobre o céu.
 * A entrada é CSS puro, para o texto aparecer no primeiro desenho, antes do 3D.
 */
export function Abertura() {
  return (
    <section id="abertura" data-parada="abertura" data-segura="0.15" className="relative flex min-h-svh flex-col">
      <header className="wrap flex items-center justify-between gap-6 py-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- export estático */}
        <img
          src={caminho("/img/logo-manu-320.webp")}
          alt="Manu Doces Gourmet"
          width={58}
          height={60}
          className="entrada h-14 w-auto drop-shadow-[0_6px_14px_rgb(14_20_66_/_0.5)]"
        />
        <nav aria-label="Seções" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="sobre-ceu rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-creme/90 transition-colors hover:bg-creme/12 hover:text-creme"
                >
                  {l.texto}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram da Manu"
          className="flex size-11 items-center justify-center rounded-full text-creme transition-transform hover:-translate-y-0.5"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 drop-shadow" fill="currentColor">
            <path d={siInstagram.path} />
          </svg>
        </a>
      </header>

      <div className="wrap flex flex-1 flex-col pt-[6svh] pb-8 lg:justify-center lg:pt-0 lg:pb-24">
        <div className="veu max-w-[40rem] lg:max-w-[46%]">
          <h1 className="sobre-ceu entrada-titulo text-[3.3rem] leading-[0.9] sm:text-7xl lg:text-[5.6rem] xl:text-[6rem]">
            {PALAVRAS.slice(0, -1).join(" ")} <span className="destaque">{PALAVRAS[PALAVRAS.length - 1]}</span>
          </h1>
          <p className="sobre-ceu entrada mt-6 max-w-md text-lg text-creme sm:text-xl" style={{ "--atraso": "120ms" } as CSSProperties}>
            {TEXTOS.abertura.chamada}
          </p>
          <div className="entrada mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ "--atraso": "220ms" } as CSSProperties}>
            <BotaoWhatsApp variante="grande">{TEXTOS.abertura.botao}</BotaoWhatsApp>
          </div>
          <p className="sobre-ceu entrada mt-5 text-sm font-medium text-creme/90" style={{ "--atraso": "300ms" } as CSSProperties}>
            {TEXTOS.abertura.fato}
          </p>
        </div>
      </div>

      <a
        href="#quem-faz"
        className="sobre-ceu entrada mx-auto mb-6 flex flex-col items-center gap-1 text-sm font-medium text-creme/85 hover:text-creme"
        style={{ "--atraso": "700ms" } as CSSProperties}
      >
        {TEXTOS.abertura.rolar}
        <svg viewBox="0 0 24 24" aria-hidden="true" className="seta-rolar size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}
