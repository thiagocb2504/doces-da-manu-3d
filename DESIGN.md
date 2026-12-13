# Design — Manu Doces Gourmet

O mundo é a barraca da Manu num arraial de Brasília, do pôr do sol à noite de São João. Uma cena WebGL fica fixa atrás da página inteira e a câmera anda pela barraca conforme a rolagem; o texto passa por cima, direto sobre o céu.

## Cores (`web/src/app/globals.css`, `@theme`)

| Token | Valor | Papel |
|---|---|---|
| `noite` | `#0e1442` | véu atrás do texto, trilho da barra de rolagem |
| `anil` | `#1c2b75` | céu alto, `theme-color` |
| `lona` | `#2343b8` | lona da barraca (3D) |
| `chita` | `#cf1d24` | toalha de chita, vasos (3D) |
| `girassol` | `#ffc21a` | botões, destaque dos títulos, foco, seleção |
| `brasa` | `#f06a24` | faixa da barraca (3D) |
| `creme` | `#fff3e0` | texto sobre o céu |
| `chocolate` | `#3a1f14` | texto sobre o girassol |
| `palha` | `#e6c36a` | palha das caixas (3D) |

Céu (shader em `components/cena/Ceu.tsx`): horizonte `#ff9961` → noite `#33214d`; zênite `#1c2b75` → `#050820`. O fundo CSS do `body` repete esse céu para a página não piscar antes do 3D e para quem não tem WebGL.

## Tipografia

- Títulos: Bricolage Grotesque 800, eixo `opsz` 96, `letter-spacing: -0.035em`, até 6rem.
- Texto: Figtree.
- Letra de mão (Caveat 600): só legendas das polaroids e o cardápio pintado na cena.
- Palavra em destaque: `*palavra*` no conteúdo vira `.destaque` (cor girassol), nunca itálico nem degradê.

## Componentes

- `.botao-whats`: pílula girassol com degradê de esmalte e sombra azul-noite; sobe 3px no hover e afunda no clique. Sempre com o ícone do WhatsApp.
- `.botao-contorno`: mesma pílula, só contorno creme (Instagram no final).
- `.ficha-doce`: fichas de navegação da mesa; a ativa (`aria-current`) fica girassol.
- `.polaroid`: papel `#fffaf0`, prendedor de madeira em SVG, giro em `--giro`, balança ao passar o mouse.
- `.veu`: sombra radial azul-noite atrás de cada bloco de texto; `.sobre-ceu`: sombra de texto macia.

## Cena 3D (`web/src/components/cena/`, modelos em `assets-3d/`)

- Fotorrealista. A barraca é feita no Blender por código (processo em `assets-3d/README.md`). Os doces são as imagens feitas com o Gemini (`fotos/3d/`, recortadas em `web/public/img/3d/`), em pé sobre a mesa em tamanho real, sempre de frente para a câmera; brigadeiro, beijinho e amendoim usam o mapa de relevo para ganhar volume ao virar (`DocesFoto.tsx`).
- Céu: foto HDRI Spruit Sunrise (Poly Haven, CC0) numa cúpula no infinito (`Fundo.tsx`), sem projeção no chão (que esticava árvores). Rolando, a mesma paisagem anoitece por "noite americana" no shader: a foto escurece e azula, as árvores viram silhuetas e onde era céu entra o céu noturno com estrelas que cintilam e uma faixa de Via Láctea. A luz ambiente vem do HDRI do pôr do sol e, já escuro, do Satara Night.
- Chão: gramado fotográfico de 45 m de raio (`Grama.tsx`) com manchas grandes que quebram a repetição, sumindo antes do horizonte da foto.
- Sol da foto girado para trás da barraca (contraluz dourada) com sombra macia de 4096 px; de perto, entra um rebatedor quente, como em foto de comida.
- Pós-processamento: oclusão de ambiente (N8AO), desfoque de fundo que foca no ponto para onde a câmera olha (raso nos doces), brilho nas lâmpadas, vinheta e tom ACES.
- Trilho: cada seção tem `data-parada`; `lib/cena/trilho.ts` interpola posição, alvo, deslocamento na tela e "noite". Nos doces a câmera chega a 20 cm, como macro.
- Interação assinatura: arrastar vira o doce da vez (até ~35°, e ele volta sozinho), tocar faz ele pular; "Quero …" abre o WhatsApp com o nome do doce.
- Estante do fundo como vitrine (`DocesFoto.tsx`, `Vitrine`): maçãs do amor espetadas em suportes de madeira no topo, expositores de louça de três andares com brigadeiro, beijinho e amendoim (plaquinha kraft escrita em Caveat), morangos em suporte de dois andares e pirâmides de caixinhas e potes. Cada tipo de doce é desenhado numa única chamada (instâncias). Celular (toque ou tela estreita) recebe arquivos próprios, porque a versão cheia passava de 400 MB de memória de vídeo e o navegador derrubava a aba: céu de 4096 px, barraca e gramado com texturas de 1024 px, uma só luz HDR de 1k, resolução até 1,25× e nenhum pós-processamento (o tom ACES sai do próprio renderizador). Plano B: se o 3D der erro, perder o contexto WebGL ou não ficar pronto em 60 s, entra a foto da barraca; se a aba recarregar no meio da montagem, ela já volta com a foto.
- Movimento reduzido: a câmera vai direto à pose e o canvas só desenha quando a rolagem muda. Sem WebGL: foto da barraca (`foto-06`).

## Movimento

Um movimento principal: a viagem da câmera. No HTML só a entrada da abertura (CSS, sobe com desfoque) e a troca do doce (Motion, sobe com desfoque). Facilidade padrão `cubic-bezier(0.22, 1, 0.36, 1)`.
