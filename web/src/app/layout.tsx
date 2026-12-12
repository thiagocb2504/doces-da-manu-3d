import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Caveat, Figtree } from "next/font/google";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { Provedores } from "@/components/Provedores";
import { DESCRICAO_SITE, SITE_URL, TITULO_SITE } from "@/lib/site";
import "./globals.css";
import { caminho } from "@/lib/caminho";

// Títulos: grotesca de cartaz, pesada e com personalidade (eixo de tamanho óptico para os gigantes).
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

// Letra de mão das plaquinhas (legendas das fotos e cardápio da barraca em 3D): sem pré-carregar.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: "600",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITULO_SITE,
  description: DESCRICAO_SITE,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: `${SITE_URL}/`,
    siteName: "Manu Doces Gourmet",
    title: TITULO_SITE,
    description: DESCRICAO_SITE,
    images: [{ url: `${SITE_URL}/og.jpg`, width: 1200, height: 630, alt: "Barraca da Manu Doces Gourmet com a logo" }],
  },
  twitter: { card: "summary_large_image", title: TITULO_SITE, description: DESCRICAO_SITE, images: [`${SITE_URL}/og.jpg`] },
  icons: { icon: caminho("/img/logo-manu.png"), apple: caminho("/img/logo-manu.png") },
  other: { "page-type": "product", "site-kind": "other" },
};

export const viewport: Viewport = { themeColor: "#1c2b75" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-type="product"
      className={`${bricolage.variable} ${figtree.variable} ${caveat.variable}`}
    >
      <body>
        {/* Sem JavaScript as animações não rodam: mostra tudo o que entraria animado */}
        <noscript>
          <style>{`[data-revela],[data-enter] *{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <DadosEstruturados />
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
