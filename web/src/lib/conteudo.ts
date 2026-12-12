export type Doce = { id: string; nome: string; foto: string; alt: string; /** o que a foto mostra, numa linha */ linha: string };

export const SLOGAN = "Doces que aquecem o coração";

export const DOCES: Doce[] = [
  {
    id: "brigadeiro",
    nome: "Brigadeiro",
    linha: "Enrolado à mão, coberto de granulado, na forminha.",
    foto: "foto-13",
    alt: "Caixa cheia de brigadeiros com granulado de chocolate em forminhas",
  },
  {
    id: "beijinho",
    nome: "Beijinho",
    linha: "Docinho de coco, coberto de coco ralado.",
    foto: "foto-09",
    alt: "Beijinhos de coco ralado ao lado de brigadeiros em forminhas",
  },
  {
    id: "amendoim",
    nome: "Brigadeiro de amendoim",
    linha: "Coberto de amendoim picado, na forminha branca.",
    foto: "foto-14",
    alt: "Docinhos cobertos de amendoim picado em forminhas brancas",
  },
  {
    id: "morango-do-amor",
    nome: "Morango do amor",
    linha: "Morango coberto de calda vermelha e brilhante.",
    foto: "foto-16",
    alt: "Morangos do amor cobertos de calda vermelha e brilhante, embalados em celofane",
  },
  {
    id: "pote",
    nome: "Bolos no pote",
    linha: "Bolo de tapioca na caixinha, com a etiqueta da Manu.",
    foto: "foto-20",
    alt: "Bolo de tapioca na caixinha transparente com a etiqueta da Manu, sobre palha e girassol",
  },
  {
    id: "caixas",
    nome: "Caixas de doces",
    linha: "Vários doces numa caixa só, para presentear ou levar para a festa.",
    foto: "foto-18",
    alt: "Caixa com vários potes de doces da Manu, palha e girassóis",
  },
];

// Barraca intercalada com os doces típicos de festa (morango, maçã do amor, amendoim):
// variedade, e a faixa fica sempre mais larga que a tela para ter para onde andar.
export const FOTOS_FESTAS = ["foto-08", "foto-19", "foto-05", "foto-01", "foto-02", "foto-14", "foto-03"];

export const TITULOS_FESTAS: Record<string, string> = {
  "foto-08": "Cardápio de festa junina",
  "foto-19": "Doce de coco no pote",
  "foto-05": "Docinhos no coração",
  "foto-01": "A barraca no arraial",
  "foto-02": "Maçã do amor",
  "foto-14": "Docinho de amendoim",
  "foto-03": "Girassóis e doces",
};

export const ALT_FOTOS_FESTAS: Record<string, string> = {
  "foto-06": "Barraca da Manu ao pôr do sol, com girassóis e o banner Doces que aquecem o coração",
  "foto-08": "Prateleira da barraca com o cardápio de festa junina e potes de doces",
  "foto-01": "Barraca montada no gramado com maçãs do amor e espetinhos de morango",
  "foto-03": "Estante de madeira com girassóis, doces embalados e o cardápio da Manu",
  "foto-05": "Docinhos de chocolate numa cestinha em formato de coração",
  "foto-11": "Barraca da Manu com espetinhos de morango e maçãs do amor na frente",
  "foto-19": "Pote de doce de coco com a etiqueta da Manu, sobre palha",
  "foto-02": "Maçãs do amor e potes de doces com a etiqueta da Manu na barraca",
  "foto-14": "Docinhos de amendoim em forminhas brancas",
};

export const PASSOS: { titulo: string; texto: string }[] = [
  {
    titulo: "Escolha os doces",
    texto: "Veja os doces aqui no site e pense na quantidade e na ocasião.",
  },
  {
    titulo: "Chame no WhatsApp",
    texto: "Mande uma mensagem para a Manu. Ela tira suas dúvidas e passa o orçamento.",
  },
  {
    titulo: "Combine a entrega",
    texto: "Combinem a data e se você prefere entrega ou retirada. É só aguardar a doçura chegar.",
  },
];

export const HISTORIA: { provisoria: boolean; paragrafos: string[] } = {
  provisoria: true,
  paragrafos: [
    "A Manu faz cada doce à mão, com carinho e capricho em cada detalhe.",
    "Das barracas de festa junina ao quiosque no shopping, ela leva para Brasília doces que aquecem o coração.",
  ],
};

export const TEXTOS = {
  marca: "Manu Doces Gourmet",
  abertura: {
    chamada: "Doces gourmet feitos à mão em Brasília, para a sua festa ou para adoçar o dia.",
    fato: "Atendemos Brasília e região · entrega ou retirada",
    botao: "Encomendar pelo WhatsApp",
    rolar: "Role para chegar na barraca",
  },
  quemFaz: {
    titulo: "A Manu por trás de cada *doce*",
    altFoto: "A Manu sorrindo no balcão do quiosque de doces",
  },
  festas: {
    titulo: "Doces da barraca para a sua *festa*",
    barraca: "Nas festas juninas, a barraca da Manu é parada obrigatória: maçã do amor, espetinho de morango e docinhos para todo lado.",
    encomenda: "E dá para levar essa alegria para a sua festa também: ela faz doces por encomenda para aniversários, arraiais e eventos.",
    botao: "Encomendar para minha festa",
  },
  doces: {
    titulo: "Na mesa da *Manu*",
    texto: "Feitos à mão, um por um. Quer saber sabores e quantidades? É só chamar no WhatsApp.",
    dica: "Arraste o doce para girar. Toque para ele pular.",
    botao: "Quero este",
  },
  comoEncomendar: {
    titulo: "Como *encomendar*",
    regiao: "Atendemos Brasília e região.",
  },
  final: {
    titulo: "Bateu *vontade*?",
    texto: "A Manu responde rapidinho. Conte o que você precisa e deixe o resto com ela.",
    botao: "Encomendar pelo WhatsApp",
    instagram: "Seguir no Instagram",
  },
  flutuante: "Chamar a Manu no WhatsApp",
} as const;

/**
 * Polaroids da seção "Quem faz" (a última fica por cima). `x`, `y`: canto da polaroid em fração da
 * mesa; `giro`: inclinação em graus. Só a foto da Manu tem "Manu" no texto alternativo.
 */
export const POLAROIDS: { foto: string; alt: string; legenda: string; x: number; y: number; giro: number }[] = [
  {
    foto: "foto-06",
    alt: "Barraca de doces ao pôr do sol, com girassóis e o banner Doces que aquecem o coração",
    legenda: "a barraca no pôr do sol",
    x: 0.36,
    y: 0.02,
    giro: 7,
  },
  {
    foto: "foto-04",
    alt: "Caixinhas de doces com a etiqueta da marca, prontas para a entrega",
    legenda: "caixinhas prontas",
    x: 0.0,
    y: 0.34,
    giro: -9,
  },
  {
    foto: "foto-17",
    alt: "Caixinha com brigadeiro, beijinho e amendoim sobre palha e girassol",
    legenda: "feito com carinho",
    x: 0.38,
    y: 0.44,
    giro: 6,
  },
  { foto: "foto-15", alt: TEXTOS.quemFaz.altFoto, legenda: "a Manu no quiosque", x: 0.12, y: 0.12, giro: -3 },
];
