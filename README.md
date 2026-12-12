# 🐝 Manu Doces Gourmet · a barraca em 3D

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js_+_R3F-000000?style=flat-square&logo=threedotjs&logoColor=white)
![Blender](https://img.shields.io/badge/Blender_5-E87D0D?style=flat-square&logo=blender&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)

<a href="https://thiagocb2504.github.io/doces-da-manu-3d/"><img src="web/public/og.jpg" alt="Manu Doces Gourmet" /></a>

Site de divulgação de uma confeitaria de Brasília, refeito como uma experiência 3D: o visitante chega à barraca da Manu num campo ao pôr do sol e, rolando a página, a câmera passa pela Manu, pela mesa de doces e anoitece até a noite de São João. Cada doce pode ser girado e leva direto ao WhatsApp com o pedido escrito. Projeto de portfólio.

**Ver online:** https://thiagocb2504.github.io/doces-da-manu-3d/ · versão anterior (2D): [doces-da-manu](https://github.com/thiagocb2504/doces-da-manu)

## Destaques

- **Cena 3D fotorrealista com React Three Fiber:** barraca modelada por código no Blender (toalha de chita caída por simulação de tecido, girassóis com flósculos em espiral), céu HDRI da Poly Haven e gramado fotográfico, sombras macias, oclusão de ambiente, desfoque de fundo nos doces e tom ACES
- **Câmera guiada pela rolagem:** cada seção marca uma parada (`data-parada`) e um trilho interpola posição, enquadramento e a hora do dia; a mesma paisagem anoitece no shader ("noite americana"), com estrelas e Via Láctea
- **Doces com volume:** imagens dos doces com mapa de relevo, que giram com o arraste, pulam com o toque e balançam; a estante é uma vitrine com expositores giratórios desenhada por instâncias
- **Leve onde precisa:** modelos compactados com meshopt e texturas em WebP (`gltf-transform`), versão mais leve no celular e tudo parado para quem pede menos movimento
- **Next.js com exportação estática**, publicado no GitHub Pages a cada push na `main` por um workflow do GitHub Actions
- **Testes antes do deploy:** o workflow roda os testes unitários (Vitest + Testing Library) e só publica se passarem; os testes de ponta a ponta (Playwright) cobrem o site no navegador
- **Imagens otimizadas:** um script gera cada foto em AVIF e WebP em três tamanhos (400, 800 e 1200 px), e o navegador baixa só o que precisa
- **SEO:** dados estruturados (`Bakery` no schema.org), `sitemap.xml`, `robots.txt` e imagem de compartilhamento para redes sociais
- **Conteúdo separado do layout:** textos, doces e contatos ficam em `src/lib/`, então dá para atualizar o cardápio sem mexer nos componentes

## Estrutura

```
.
├── web/                    o site (Next.js)
│   ├── src/app/            layout, página, sitemap e robots
│   ├── src/components/     componentes, seções da página (secoes/) e a cena 3D (cena/)
│   ├── src/lib/            conteúdo, contatos, caminhos, imagens e o trilho da câmera (com testes)
│   ├── public/3d/          barraca (.glb), céu HDRI e texturas do chão
│   ├── e2e/                testes de ponta a ponta com Playwright
│   └── scripts/            recorte do logo e otimização das imagens e dos modelos
├── assets-3d/              scripts do Blender e estampas que geram a barraca (ver assets-3d/README.md)
├── fotos/ logo/ videos/    material original da confeitaria (fotos/3d: os doces, feitos com Gemini)
└── .github/workflows/      deploy no GitHub Pages
```

## Como rodar

Requisito: **Node.js 22 ou mais novo** (o deploy usa o 24).

```bash
git clone https://github.com/thiagocb2504/doces-da-manu-3d.git
cd doces-da-manu-3d/web
npm install
npm run dev          # http://localhost:3000
```

| Comando | O que faz |
|---|---|
| `npm test` | testes unitários (Vitest) |
| `npm run e2e` | testes de ponta a ponta (Playwright) |
| `npm run lint` | ESLint |
| `npm run build` | build estático em `out/` |
| `npm run imagens` | regenera o logo e as versões otimizadas das fotos |
| `npm run modelos` | compacta os `.glb` que saem do Blender para `public/3d/` |

---

Feito por [Thiago Brito](https://thiagobrito.is-a.dev) · [LinkedIn](https://www.linkedin.com/in/thiago-da-costa-brito/)
