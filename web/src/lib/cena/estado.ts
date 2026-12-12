// Estado compartilhado entre a página (HTML) e a cena 3D. Objeto mutável lido a cada quadro dentro do
// useFrame: a rolagem e o mouse não passam pelo React, então nada re-renderiza a 60 fps.
import type { Parada } from "./trilho";

export type Qualidade = "cheia" | "leve";

export const estado = {
  rolagem: 0,
  paradas: [] as Parada[],
  /** 0 = pôr do sol, 1 = noite (a câmera atualiza, o céu e as luzes leem) */
  noite: 0,
  /** ponto para onde a câmera olha (o desfoque de fundo foca nele) */
  foco: { x: 0, y: 1.3, z: 0 },
  /** -1..1, posição do ponteiro na tela */
  mouse: { x: 0, y: 0 },
  doce: {
    ativo: 0,
    /** giro extra que o arraste acumula (rad) */
    giro: 0,
    /** velocidade do giro depois de soltar (rad/s) */
    giroVel: 0,
    /** 1 logo depois de um toque: o doce pula e gira; decai sozinho */
    pulo: 0,
  },
  qualidade: "cheia" as Qualidade,
  reduzir: false,
  /** a cena pediu um quadro novo (movimento reduzido só desenha quando algo muda) */
  sujo: true,
};

type Ouvinte = (ativo: number) => void;
const ouvintes = new Set<Ouvinte>();

/** Troca o doce da mesa e avisa quem mostra o nome dele (o texto da página). */
export function definirDoceAtivo(i: number) {
  if (estado.doce.ativo === i) return;
  estado.doce.ativo = i;
  estado.sujo = true;
  ouvintes.forEach((fn) => fn(i));
}

export function aoMudarDoce(fn: Ouvinte): () => void {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

/** Toque no doce: pula e dá uma volta. */
export function cutucarDoce() {
  estado.doce.pulo = 1;
  estado.doce.giroVel += 9;
  estado.sujo = true;
}
