// Trilho da câmera: cada seção da página marca uma "parada" (data-parada) e a câmera vai de uma pose
// para a outra conforme a rolagem. Funções puras: recebem números, devolvem números (testáveis sem WebGL).

export type Vec3 = [number, number, number];

/** Onde a câmera fica, para onde olha, quanto o assunto se desloca na tela e quanto já anoiteceu. */
export type Pose = {
  pos: Vec3;
  alvo: Vec3;
  /** deslocamento do enquadramento em fração da tela: +x empurra a barraca para a direita, +y para baixo */
  tela: [number, number];
  /** 0 = pôr do sol, 1 = noite de São João */
  noite: number;
};

export type Parada = {
  /** rolagem (px) em que a pose é atingida: quando o marcador encosta no topo da tela */
  y: number;
  pose: Pose;
  /** fração do trecho até a próxima parada em que a câmera fica parada antes de seguir */
  segura: number;
};

/** Mesa (toalha já caída sobre ela) e a fila de doces na frente, em metros e em escala real. */
export const MESA = { altura: 0.789, z: 0.6 } as const;
export const X_DOCES = [-0.9, -0.54, -0.18, 0.18, 0.54, 0.9] as const;

/** Distância da câmera e altura do ponto de foco de cada doce (um pote é maior que um brigadeiro). */
const ENQUADRO = [
  { dist: 0.2, foco: 0.022 },
  { dist: 0.2, foco: 0.022 },
  { dist: 0.2, foco: 0.022 },
  { dist: 0.23, foco: 0.024 },
  { dist: 0.3, foco: 0.03 },
  { dist: 0.3, foco: 0.028 },
] as const;

type Tela = "larga" | "estreita";

const POSES: Record<string, Record<Tela, Pose>> = {
  abertura: {
    larga: { pos: [3.4, 1.85, 8.6], alvo: [0, 1.35, 0], tela: [0.2, 0.02], noite: 0 },
    estreita: { pos: [1.6, 1.9, 10.5], alvo: [0, 1.55, 0], tela: [0, 0.2], noite: 0 },
  },
  "quem-faz": {
    larga: { pos: [-4.4, 1.55, 4.6], alvo: [0.2, 1.3, 0.2], tela: [-0.22, 0], noite: 0.12 },
    estreita: { pos: [-3.6, 1.6, 6.4], alvo: [0.2, 1.45, 0.2], tela: [0, 0.24], noite: 0.12 },
  },
  festas: {
    larga: { pos: [-2.4, 1.2, 7.6], alvo: [1.6, 3.3, 3.6], tela: [0, 0.1], noite: 0.5 },
    estreita: { pos: [-1.8, 1.2, 8.4], alvo: [1.4, 3.4, 3.6], tela: [0, 0.12], noite: 0.5 },
  },
  "como-encomendar": {
    larga: { pos: [4.6, 1.35, 3.4], alvo: [0, 1.05, 0.3], tela: [-0.22, 0], noite: 0.72 },
    estreita: { pos: [4.2, 1.5, 5.2], alvo: [0, 1.2, 0.3], tela: [0, 0.24], noite: 0.72 },
  },
  final: {
    larga: { pos: [-2.6, 1.45, 7.8], alvo: [0, 1.3, 0], tela: [0.2, 0.02], noite: 1 },
    estreita: { pos: [-1.6, 1.6, 10], alvo: [0, 1.5, 0], tela: [0, 0.22], noite: 1 },
  },
};

/** Pose de cada doce na mesa: câmera baixa e perto, o doce ao lado do texto. */
export function poseDoce(i: number, tela: Tela, total = X_DOCES.length): Pose {
  const k = Math.max(0, Math.min(X_DOCES.length - 1, i));
  const x = X_DOCES[k];
  const { dist, foco } = ENQUADRO[k];
  const noite = 0.22 + (0.18 * i) / Math.max(1, total - 1);
  const alvo: Vec3 = [x, MESA.altura + foco, MESA.z];
  return tela === "larga"
    ? { pos: [x + dist * 0.18, MESA.altura + foco + dist * 0.36, MESA.z + dist], alvo, tela: [0.2, 0.03], noite }
    : { pos: [x + dist * 0.12, MESA.altura + foco + dist * 0.42, MESA.z + dist * 1.25], alvo, tela: [0, 0.16], noite };
}

export function poseDe(nome: string, tela: Tela): Pose | null {
  const doce = /^doce-(\d+)$/.exec(nome);
  if (doce) return poseDoce(Number(doce[1]), tela);
  return POSES[nome]?.[tela] ?? null;
}

/** Suave nas duas pontas: a câmera sai devagar de uma parada e chega devagar na outra. */
export function suave(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
const misturaV = (a: Vec3, b: Vec3, t: number): Vec3 => [mistura(a[0], b[0], t), mistura(a[1], b[1], t), mistura(a[2], b[2], t)];

/** Pose para uma rolagem: entre duas paradas, segura um pouco e depois vai suave até a próxima. */
export function poseNaRolagem(paradas: Parada[], rolagem: number): Pose | null {
  if (paradas.length === 0) return null;
  if (rolagem <= paradas[0].y) return paradas[0].pose;
  for (let i = 0; i < paradas.length - 1; i++) {
    const a = paradas[i];
    const b = paradas[i + 1];
    if (rolagem < b.y) {
      const t = (rolagem - a.y) / Math.max(1, b.y - a.y);
      const k = suave((t - a.segura) / Math.max(0.0001, 1 - a.segura));
      return {
        pos: misturaV(a.pose.pos, b.pose.pos, k),
        alvo: misturaV(a.pose.alvo, b.pose.alvo, k),
        tela: [mistura(a.pose.tela[0], b.pose.tela[0], k), mistura(a.pose.tela[1], b.pose.tela[1], k)],
        noite: mistura(a.pose.noite, b.pose.noite, k),
      };
    }
  }
  return paradas[paradas.length - 1].pose;
}

/** Qual doce está na mesa agora (índice), dado o início do trecho dos doces e a altura de cada passo. */
export function doceNaRolagem(rolagem: number, inicio: number, passo: number, total: number): number {
  if (passo <= 0) return 0;
  const i = Math.round((rolagem - inicio) / passo);
  return Math.max(0, Math.min(total - 1, i));
}
