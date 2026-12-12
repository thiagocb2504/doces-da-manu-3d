# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pessoas de Brasília e região que querem doces para uma festa (aniversário, arraial, evento) ou para adoçar o dia. Chegam quase sempre pelo Instagram, no celular, com a vontade já despertada por uma foto ou vídeo. O trabalho delas é decidir rápido se confiam na Manu e chamar no WhatsApp para pedir orçamento.

## Product Purpose

Site de divulgação da Manu Doces Gourmet. Mostra os doces, a barraca e quem faz, e leva o visitante a chamar a Manu no WhatsApp. Sucesso é o clique no WhatsApp com a mensagem já preenchida.

## Positioning

Doces feitos à mão por uma pessoa real, a Manu, que aparece no site e na barraca. A marca vive nas festas juninas de Brasília: barraca com toalha de chita, girassóis, palha, maçã do amor e espetinho de morango. Nenhum concorrente tem essa barraca, essa abelha nem essa pessoa.

## Operating Context

- Vende em festas juninas e feiras ao ar livre (barraca), num quiosque de shopping (placa "Fondue") e por encomenda, com entrega ou retirada.
- Orçamento e preços só na conversa do WhatsApp: o site não mostra preços.
- Visitante típico: celular, vindo do link da bio do Instagram.

## Capabilities and Constraints

- Next.js com export estático, publicado no GitHub Pages (https://thiagocb2504.github.io/doces-da-manu/). Sem backend.
- Caminhos de arquivos de /public sempre via `caminho()` (prefixo do Pages).
- 3D permitido e desejado: cena forte no computador, versão leve e rápida no celular (decisão do usuário em 2026-12-10).
- Respeitar `prefers-reduced-motion`.
- Lista de doces confirmada pelas fotos: brigadeiro, beijinho, brigadeiro de amendoim, morango do amor, maçã do amor, espetinho de morango, bolos e doces no pote, caixas de doces, fondue. Lista oficial ainda não confirmada pela Manu.
- História da Manu ainda provisória.

## Brand Commitments

- Nome: "Manu – Doces Gourmet" (logo com abelha e anéis ondulados amarelo-mel e marrom, em `web/public/img/logo-manu.png`).
- Slogan: "Doces que aquecem o coração".
- Instagram: @doceesdamanu_ (com "ee") → https://www.instagram.com/doceesdamanu_/
- WhatsApp: (61) 99634-9831 → https://wa.me/5561996349831 com mensagem preenchida.
- A Manu aparece no site (foto-15, quiosque) com consentimento.

## Evidence on Hand

- Fotos da barraca, dos doces e da Manu: `fotos/foto-01..20.jpeg` (versões otimizadas em `web/public/img/`).
- Fotos e vídeos novos de 2026-12-01 no zip do WhatsApp na raiz (uso liberado pelo usuário em 2026-12-10).
- Recortes 3D dos doces: `fotos/3d/` (incluindo `brigadeiro.gif`).
- Vídeo da mesa de doces: `web/public/video/mesa.mp4`.
- Não há depoimentos, números de clientes, prêmios ou preços. Não inventar.

## Product Principles

1. Tudo leva ao WhatsApp: cada seção termina perto de um jeito de chamar a Manu.
2. Mostrar os doces de verdade, nas fotos dela, antes de qualquer enfeite.
3. A Manu e a barraca são a prova: pessoa real, festa real, Brasília real.
4. Rápido no celular, porque é de lá que vem quase todo mundo.

## Accessibility & Inclusion

Movimento reduzido para quem pede (`prefers-reduced-motion`); conteúdo visível mesmo sem JavaScript.
