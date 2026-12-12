export const WHATSAPP_NUMERO = "5561996349831";

export const INSTAGRAM_URL = "https://www.instagram.com/doceesdamanu_/";

export const MENSAGENS = {
  encomenda: "Olá, Manu! Vi seu site e quero fazer uma encomenda 🍫",
  festa: "Olá, Manu! Quero encomendar doces para uma festa 🎉",
} as const;

export function linkWhatsApp(mensagem: string = MENSAGENS.encomenda): string {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;
}

/** Mensagem já com o doce escolhido na mesa: "quero encomendar brigadeiro". */
export function mensagemDoce(nome: string): string {
  return `Olá, Manu! Vi seu site e quero encomendar ${nome.toLowerCase()} 🍫`;
}
