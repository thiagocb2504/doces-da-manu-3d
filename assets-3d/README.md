# Modelo 3D da barraca

A barraca é feita por código no Blender (5.3, o do Windows, chamado pelo WSL), em escala real e em metros.
Os doces do site não saem daqui: são as imagens feitas com o Gemini (`fotos/3d/`), recortadas em `web/public/img/3d/`.

## Pastas

- `scripts/estampas.py`: gera com PIL a chita, a faixa, o cardápio (sem preços) e a pétala do girassol, em `texturas/`.
- `scripts/barraca_blender.py`: estrutura, lona com babado, toalha de chita caída por simulação de tecido, estante, faixa, cavalete e girassóis.
- `fontes/`: Bricolage Grotesque e Caveat (licença OFL, arquivos `OFL-*.txt`).
- `polyhaven/`: texturas CC0 da Poly Haven (créditos em `polyhaven/CREDITS.md`). Os arquivos grandes ficam fora do git; baixe de novo com a skill threejs-assets.
- `saida/`: os `.glb` brutos que saem do Blender (fora do git).

## Refazer

```bash
python3 -I assets-3d/scripts/estampas.py
B="/mnt/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
"$B" -b --factory-startup --python "$(wslpath -w assets-3d/scripts/barraca_blender.py)" -- "$(wslpath -w assets-3d/saida)"
cd web && npm run modelos   # meshopt + WebP para public/3d/
```

A barraca leva cerca de um minuto (a simulação da toalha é a parte mais longa).

## No site

`web/src/components/cena/`: o céu é a foto HDRI projetada no chão (`Fundo.tsx`), com o sol da foto girado para trás da barraca; `Modelos.tsx` carrega a barraca e faz os ajustes finos de material; `DocesFoto.tsx` põe as imagens dos doces na mesa; `Efeitos.tsx` cuida da oclusão de ambiente, do desfoque de fundo, do brilho das lâmpadas e do tom ACES.
