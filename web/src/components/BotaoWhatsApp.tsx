import type { ReactNode } from "react";
import { siWhatsapp } from "simple-icons";
import { linkWhatsApp } from "@/lib/contato";
import { TEXTOS } from "@/lib/conteudo";

type Props = {
  mensagem?: string;
  variante: "principal" | "grande" | "flutuante";
  children?: ReactNode;
  className?: string;
};

const ESTILO: Record<Props["variante"], string> = {
  principal: "botao-whats min-h-12 gap-2.5 px-6 text-base",
  grande: "botao-whats min-h-16 gap-3 px-9 text-lg",
  flutuante: "botao-whats size-12 justify-center sm:size-14",
};

export function IconeWhatsApp({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d={siWhatsapp.path} />
    </svg>
  );
}

export function BotaoWhatsApp({ mensagem, variante, children, className = "" }: Props) {
  const flutuante = variante === "flutuante";
  return (
    <a
      href={linkWhatsApp(mensagem)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={flutuante ? TEXTOS.flutuante : undefined}
      data-testid={flutuante ? "botao-flutuante" : undefined}
      className={`${ESTILO[variante]} ${className}`}
    >
      <IconeWhatsApp className={flutuante ? "size-6 sm:size-7" : variante === "grande" ? "size-6" : "size-5"} />
      {!flutuante && <span>{children}</span>}
    </a>
  );
}
