// Compacta os modelos que saem do Blender (assets-3d/saida/*.glb) para o site (public/3d/):
// geometria com meshopt e texturas em WebP, sem simplificar a malha (a toalha caída perderia as dobras).
// Uso: npm run modelos
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ORIGEM = "../assets-3d/saida";

// cada modelo sai em duas versões: a do computador (texturas de 2048 px) e a do celular (1024 px),
// porque a de 2048 passa da memória de vídeo que o navegador do celular aguenta
const VERSOES = [
  { sufixo: "", tamanho: "2048" },
  { sufixo: "-celular", tamanho: "1024" },
];

mkdirSync("public/3d", { recursive: true });
for (const arquivo of readdirSync(ORIGEM).filter((a) => a.endsWith(".glb"))) {
  for (const { sufixo, tamanho } of VERSOES) {
    const destino = join("public/3d", arquivo.replace(/\.glb$/, `${sufixo}.glb`));
    execFileSync(
      "npx",
      ["gltf-transform", "optimize", join(ORIGEM, arquivo), destino, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", tamanho, "--simplify", "false", "--join", "false"],
      { stdio: "inherit" },
    );
  }
}
