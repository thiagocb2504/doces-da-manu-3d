// Compacta os modelos que saem do Blender (assets-3d/saida/*.glb) para o site (public/3d/):
// geometria com meshopt e texturas em WebP, sem simplificar a malha (a toalha caída perderia as dobras).
// Uso: npm run modelos
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ORIGEM = "../assets-3d/saida";

for (const arquivo of readdirSync(ORIGEM).filter((a) => a.endsWith(".glb"))) {
  const pasta = "public/3d";
  mkdirSync(pasta, { recursive: true });
  const destino = join(pasta, arquivo);
  execFileSync(
    "npx",
    ["gltf-transform", "optimize", join(ORIGEM, arquivo), destino, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "2048", "--simplify", "false", "--join", "false"],
    { stdio: "inherit" },
  );
}
