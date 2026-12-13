"use client";

import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  DataTexture,
  DoubleSide,
  type Group,
  type InstancedMesh,
  type Mesh,
  Object3D,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { caminho } from "@/lib/caminho";
import { estado } from "@/lib/cena/estado";
import { MESA, X_DOCES } from "@/lib/cena/trilho";
import { DOCES } from "@/lib/conteudo";

/**
 * Os doces são as imagens feitas com o Gemini (fotos/3d, recortadas em public/img/3d). Brigadeiro,
 * beijinho e amendoim têm mapa de relevo: a placa salta para a frente onde o doce é mais perto e,
 * ao virar, a perspectiva muda como num objeto de verdade.
 */
/** `brilho`: força do reflexo que passa (calda e plástico brilham mais que coco). */
type Foto = { largura: number; proporcao: number; relevo: boolean; brilho: number };
const FOTOS: Record<string, Foto> = {
  brigadeiro: { largura: 0.05, proporcao: 604 / 585, relevo: true, brilho: 0.22 },
  beijinho: { largura: 0.05, proporcao: 607 / 596, relevo: true, brilho: 0.12 },
  amendoim: { largura: 0.05, proporcao: 606 / 604, relevo: true, brilho: 0.14 },
  "morango-do-amor": { largura: 0.064, proporcao: 768 / 754, relevo: false, brilho: 0.45 },
  pote: { largura: 0.1, proporcao: 768 / 613, relevo: false, brilho: 0.35 },
  caixas: { largura: 0.1, proporcao: 670 / 611, relevo: false, brilho: 0.35 },
  maca: { largura: 0.07, proporcao: 413 / 660, relevo: false, brilho: 0.5 },
};

/** Passa o relógio para o reflexo (parado com movimento reduzido). */
function tique(material: ShaderMaterial, tempo: number, brilho: number, fase?: number) {
  material.uniforms.uTempo.value = estado.reduzir ? 0 : tempo;
  material.uniforms.uBrilho.value = estado.reduzir ? 0 : brilho;
  if (fase !== undefined) material.uniforms.uFase.value = fase;
}

const vertice = /* glsl */ `
uniform sampler2D tRelevo;
uniform float uProfundidade;
uniform float uFase;
varying vec2 vUv;
varying vec3 vPos;
varying float vFase;
void main() {
  vUv = uv;
  #ifdef USE_INSTANCING
  vFase = float(gl_InstanceID) * 0.61;
  #else
  vFase = uFase;
  #endif
  float z = texture2D(tRelevo, uv).r * uProfundidade;
  vec4 local = vec4(position.xy, position.z + z, 1.0);
  #ifdef USE_INSTANCING
  local = instanceMatrix * local;
  #endif
  vec4 mv = modelViewMatrix * local;
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const fragmento = /* glsl */ `
uniform mat3 normalMatrix;
uniform sampler2D tCor;
uniform sampler2D tRelevo;
uniform vec2 uPasso;
uniform float uProfundidade;
uniform vec3 uLuz;
uniform float uTempo;
uniform float uBrilho;
varying vec2 vUv;
varying vec3 vPos;
varying float vFase;
void main() {
  vec4 c = texture2D(tCor, vUv);
  if (c.a < 0.5) discard;
  // brilho leve pelo relevo, que acompanha a virada
  float dx = texture2D(tRelevo, vUv + vec2(uPasso.x, 0.0)).r - texture2D(tRelevo, vUv - vec2(uPasso.x, 0.0)).r;
  float dy = texture2D(tRelevo, vUv + vec2(0.0, uPasso.y)).r - texture2D(tRelevo, vUv - vec2(0.0, uPasso.y)).r;
  vec3 n = normalize(normalMatrix * normalize(vec3(-dx * 12.0, -dy * 12.0, 1.0)));
  vec3 l = normalize(vec3(0.4, 0.8, 0.6));
  float esp = pow(max(dot(n, normalize(l + normalize(-vPos))), 0.0), 40.0) * 0.12;
  // reflexo de luz que atravessa o doce na diagonal de tempos em tempos (calda, granulado, plástico)
  float faixa = vUv.x * 0.75 + vUv.y * 0.65;
  float ciclo = mod(uTempo * 0.42 + vFase, 3.4) - 0.7;
  float reflexo = smoothstep(0.11, 0.0, abs(faixa - ciclo)) * uBrilho * (0.35 + 0.65 * dot(c.rgb, vec3(0.33)));
  gl_FragColor = vec4(c.rgb * uLuz + (esp + reflexo) * uLuz, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Relevo vazio (placa plana) para as fotos sem mapa de profundidade. */
const PLANO = (() => {
  const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat);
  t.needsUpdate = true;
  return t;
})();

/** A luz da cena sobre a foto: clara no fim da tarde, quente e mais escura à noite (as lâmpadas). */
const LUZ_DIA = new Vector3(1.2, 1.18, 1.14);
const LUZ_NOITE = new Vector3(0.78, 0.6, 0.45);
function luzAgora(alvo: Vector3) {
  return alvo.copy(LUZ_DIA).lerp(LUZ_NOITE, estado.noite);
}

function useFoto(nome: string) {
  const f = FOTOS[nome];
  const arquivos = f.relevo ? [`/img/3d/${nome}.webp`, `/img/3d/${nome}-relevo.png`] : [`/img/3d/${nome}.webp`];
  const texturas = useLoader(TextureLoader, arquivos.map((a) => caminho(a)));
  return useMemo(() => {
    const cor = texturas[0].clone();
    cor.colorSpace = SRGBColorSpace;
    cor.anisotropy = 8;
    cor.needsUpdate = true;
    const relevo: Texture = f.relevo ? texturas[1] : PLANO;
    const altura = f.largura / f.proporcao;
    const material = new ShaderMaterial({
      vertexShader: vertice,
      fragmentShader: fragmento,
      side: DoubleSide,
      uniforms: {
        tCor: { value: cor },
        tRelevo: { value: relevo },
        uPasso: { value: new Vector2(1 / 600, 1 / 600) },
        uProfundidade: { value: f.relevo ? altura * 0.2 : 0 },
        uLuz: { value: new Vector3().copy(LUZ_DIA) },
        uTempo: { value: 0 },
        uBrilho: { value: f.brilho },
        uFase: { value: 0 },
      },
    });
    return { material, largura: f.largura, altura, segmentos: f.relevo ? 160 : 1, brilho: f.brilho, relevo: f.relevo };
  }, [texturas, f]);
}

/** Sombra macia de contato, para o doce assentar na toalha. */
const SOMBRA = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(30,10,5,0.6)");
  grad.addColorStop(0.6, "rgba(30,10,5,0.2)");
  grad.addColorStop(1, "rgba(30,10,5,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
})();

function Sombra({ largura }: { largura: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.0015, 0]} renderOrder={1}>
      <planeGeometry args={[largura * 1.25, largura * 0.7]} />
      <meshBasicMaterial map={SOMBRA} transparent depthWrite={false} />
    </mesh>
  );
}

/**
 * Um doce em pé sobre a mesa, sempre de frente para a câmera (gira só em volta do eixo vertical e
 * inclina um pouco para trás). `i` liga o doce à mesa interativa: o da vez vira com o arraste e pula.
 */
function DoceEmPe({ nome, posicao, i }: { nome: string; posicao: [number, number, number]; i?: number }) {
  const { material, largura, altura, segmentos, brilho, relevo } = useFoto(nome);
  const virar = useRef<Group>(null);
  const placa = useRef<Mesh>(null);
  const virada = useRef(0);
  const aplicado = useRef(0);
  const luz = useRef(new Vector3());
  const eraAtivo = useRef(false);
  const entrada = useRef(0);
  const fase = (i ?? 0) * 1.7 + posicao[0] * 7;
  useFrame(({ camera, clock }, dt) => {
    const g = virar.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const t = clock.elapsedTime;
    material.uniforms.uLuz.value.copy(luzAgora(luz.current));
    tique(material, t, brilho, fase * 0.37);
    const dx = camera.position.x - posicao[0];
    const dz = camera.position.z - posicao[2];
    const dy = camera.position.y - (posicao[1] + altura / 2);
    const ativo = i !== undefined && estado.doce.ativo === i;
    if (ativo) {
      // arrastar vira a placa (até ~35°); solta e ela volta devagar para a frente
      virada.current += estado.doce.giro - aplicado.current + estado.doce.giroVel * d * 0.15;
      estado.doce.giroVel *= Math.exp(-d * 3);
      if (estado.doce.pulo > 0) estado.doce.pulo = Math.max(0, estado.doce.pulo - d * 1.5);
    }
    if (i !== undefined) aplicado.current = estado.doce.giro;
    // virou o doce da vez: entra com um pulinho e meia virada
    if (ativo && !eraAtivo.current && !estado.reduzir) {
      entrada.current = 1;
      virada.current += 0.45;
    }
    eraAtivo.current = ativo;
    entrada.current = Math.max(0, entrada.current - d * 1.6);
    virada.current = Math.max(-0.6, Math.min(0.6, virada.current)) * Math.exp(-d * 1.2);
    const vivo = estado.reduzir ? 0 : 1;
    // balança virando para os lados (no relevo, a perspectiva muda), oscila e respira
    const amplo = relevo ? 0.34 : 0.16;
    const balanco = vivo * (Math.sin(t * 0.62 + fase) * amplo + Math.sin(t * 1.37 + fase * 2) * amplo * 0.25);
    const ginga = vivo * Math.sin(t * 0.95 + fase) * 0.035;
    g.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.85, Math.atan2(dx, dz) + virada.current + balanco, ginga, "YXZ");
    const pulo = ativo ? estado.doce.pulo : 0;
    const salto = pulo > 0 ? Math.sin((1 - pulo) * Math.PI) * altura * 0.9 : 0;
    const pulinho = Math.sin((1 - entrada.current) * Math.PI) * (entrada.current > 0 ? altura * 0.35 : 0);
    const flutua = vivo * (Math.sin(t * 1.7 + fase) * 0.5 + 0.5) * altura * 0.03;
    g.position.y = salto + pulinho + flutua;
    const respira = 1 + vivo * Math.sin(t * 2.1 + fase) * (ativo ? 0.018 : 0.01) + (entrada.current > 0 ? Math.sin((1 - entrada.current) * Math.PI) * 0.08 : 0);
    g.scale.set(respira, 2 - respira, respira);
  });
  return (
    <group position={posicao}>
      <Sombra largura={largura} />
      <group ref={virar}>
        <mesh ref={placa} material={material} position={[0, altura / 2, 0]}>
          <planeGeometry args={[largura, altura, segmentos, segmentos]} />
        </mesh>
      </group>
    </group>
  );
}

// ——— vitrine da estante ——————————————————————————————————————————————————

/** Topo de cada prateleira da estante do Blender (z = -0,85, 2,3 m de largura, 32 cm de fundo). */
const PRATELEIRAS = { topo: 1.711, alta: 1.261, meio: 0.811, baixa: 0.361 } as const;
const ESTANTE_Z = -0.85;

/** `gira`: a peça está num andar giratório (centro, raio, ângulo inicial, velocidade em rad/s). */
type Peca = { nome: string; x: number; y: number; z: number; gira?: { cx: number; cz: number; raio: number; a: number; vel: number } };
type Expositor = { x: number; y: number; z: number; andares: number[]; rotulo?: string };

/** Altura da foto de cada doce na estante (para empilhar). */
const ALTURA = (nome: string) => FOTOS[nome].largura / FOTOS[nome].proporcao;

/** Doces em anel na borda de um andar redondo (o de trás fica atrás, como de verdade). */
function anel(pecas: Peca[], nome: string, cx: number, y: number, cz: number, raio: number, vel = 0) {
  const passo = FOTOS[nome].largura * 1.1;
  const n = Math.max(1, Math.floor((Math.PI * 2 * raio) / passo));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    pecas.push({ nome, x: cx + Math.sin(a) * raio, y, z: cz + Math.cos(a) * raio, gira: vel ? { cx, cz, raio, a, vel } : undefined });
  }
  if (raio > passo) anel(pecas, nome, cx, y, cz, raio - passo * 0.95, vel);
  else if (raio > passo * 0.4) pecas.push({ nome, x: cx, y, z: cz });
}

/** Onde a peça está agora: andares giratórios dão a volta; as maçãs balançam presas pelo palito. */
function noTempo(p: Peca, t: number, k: number, altura: number) {
  if (p.gira) {
    const a = p.gira.a + t * p.gira.vel;
    return { x: p.gira.cx + Math.sin(a) * p.gira.raio, y: p.y + altura / 2, z: p.gira.cz + Math.cos(a) * p.gira.raio, rz: 0 };
  }
  if (p.nome === "maca") {
    const rz = Math.sin(t * 1.25 + k * 0.9) * 0.07 + Math.sin(t * 2.3 + k) * 0.02;
    return { x: p.x - Math.sin(rz) * altura * 0.5, y: p.y + Math.cos(rz) * altura * 0.5, z: p.z, rz };
  }
  return { x: p.x, y: p.y + altura / 2, z: p.z, rz: 0 };
}

/** Pirâmide empilhada (3-2-1...), centrada em x. */
function piramide(pecas: Peca[], nome: string, cx: number, y: number, z: number, base: number) {
  const w = FOTOS[nome].largura * 1.02;
  const h = ALTURA(nome) * 0.97;
  for (let fila = 0; fila < base; fila++)
    for (let k = 0; k < base - fila; k++) pecas.push({ nome, x: cx + (k - (base - fila - 1) / 2) * w, y: y + fila * h, z: z + fila * 0.002 });
}

/**
 * A vitrine da estante: maçãs do amor espetadas no suporte do topo, expositores de três andares com
 * brigadeiro, beijinho e amendoim, morangos num suporte de dois andares e pirâmides de caixinhas e potes.
 */
function pecasDaVitrine(): { pecas: Peca[]; expositores: Expositor[] } {
  const pecas: Peca[] = [];
  const expositores: Expositor[] = [];
  // topo: duas fileiras de maçãs do amor espetadas nos suportes de madeira
  for (let k = 0; k < 12; k++) pecas.push({ nome: "maca", x: -1.0 + k * 0.182, y: PRATELEIRAS.topo + 0.045, z: ESTANTE_Z + 0.06 });
  for (let k = 0; k < 11; k++) pecas.push({ nome: "maca", x: -0.91 + k * 0.182, y: PRATELEIRAS.topo + 0.1, z: ESTANTE_Z - 0.05 });
  // prateleira alta: um expositor de três andares por docinho
  for (const [x, nome, rotulo] of [
    [-0.72, "brigadeiro", "Brigadeiro"],
    [0, "beijinho", "Beijinho"],
    [0.72, "amendoim", "Amendoim"],
  ] as const) {
    const andares = [0.0, 0.14, 0.27];
    const raios = [0.15, 0.11, 0.07];
    expositores.push({ x, y: PRATELEIRAS.alta, z: ESTANTE_Z, andares: raios, rotulo });
    // cada andar gira devagar, alternando o sentido, como os giratórios de confeitaria
    andares.forEach((dy, i) => anel(pecas, nome, x, PRATELEIRAS.alta + 0.012 + dy, ESTANTE_Z, raios[i] - 0.025, (i % 2 ? -0.22 : 0.18) * (x < 0 ? 1 : 1.15)));
  }
  // prateleira do meio: pirâmides de caixinhas e potes, morangos num suporte de dois andares
  piramide(pecas, "caixas", -0.84, PRATELEIRAS.meio, ESTANTE_Z + 0.02, 3);
  expositores.push({ x: -0.28, y: PRATELEIRAS.meio, z: ESTANTE_Z, andares: [0.13, 0.085] });
  anel(pecas, "morango-do-amor", -0.28, PRATELEIRAS.meio + 0.012, ESTANTE_Z, 0.1, 0.16);
  anel(pecas, "morango-do-amor", -0.28, PRATELEIRAS.meio + 0.012 + 0.15, ESTANTE_Z, 0.06, -0.2);
  piramide(pecas, "pote", 0.3, PRATELEIRAS.meio, ESTANTE_Z + 0.02, 3);
  expositores.push({ x: 0.86, y: PRATELEIRAS.meio, z: ESTANTE_Z, andares: [0.13, 0.085] });
  anel(pecas, "morango-do-amor", 0.86, PRATELEIRAS.meio + 0.012, ESTANTE_Z, 0.1, -0.16);
  anel(pecas, "morango-do-amor", 0.86, PRATELEIRAS.meio + 0.012 + 0.15, ESTANTE_Z, 0.06, 0.2);
  // prateleira de baixo: duas fileiras de pilhas de potes e caixinhas
  for (let k = 0; k < 7; k++) {
    const x = -0.95 + k * 0.315;
    const nome = k % 2 ? "caixas" : "pote";
    for (let andar = 0; andar < 3; andar++) {
      pecas.push({ nome, x, y: PRATELEIRAS.baixa + andar * ALTURA(nome) * 0.97, z: ESTANTE_Z + 0.07 });
      pecas.push({ nome: nome === "pote" ? "caixas" : "pote", x: x + 0.12, y: PRATELEIRAS.baixa + andar * 0.087, z: ESTANTE_Z - 0.07 });
    }
  }
  return { pecas, expositores };
}

/** Plaquinha de papel kraft com o nome do doce, escrita à mão (Caveat). */
function usePlaquinha(texto: string) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 200;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    const desenhar = () => {
      const g = c.getContext("2d")!;
      g.fillStyle = "#d9b58a";
      g.fillRect(0, 0, 512, 200);
      g.strokeStyle = "#8a5a2b";
      g.lineWidth = 8;
      g.strokeRect(10, 10, 492, 180);
      const fonte = getComputedStyle(document.documentElement).getPropertyValue("--font-caveat").trim() || "cursive";
      g.fillStyle = "#3a1f14";
      g.font = `600 96px ${fonte}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(texto, 256, 104, 470);
      t.needsUpdate = true;
    };
    desenhar();
    const fonte = getComputedStyle(document.documentElement).getPropertyValue("--font-caveat").trim();
    if (fonte) void document.fonts.load(`600 96px ${fonte}`).catch(() => undefined).then(desenhar);
    return t;
  }, [texto]);
}

/** Expositor redondo de louça branca com haste dourada; um andar por raio, cada um 13–14 cm acima. */
function ExpositorDeAndares({ e }: { e: Expositor }) {
  const alturas = e.andares.length === 3 ? [0, 0.14, 0.27] : [0, 0.15];
  return (
    <group position={[e.x, e.y, e.z]}>
      <mesh position={[0, alturas[alturas.length - 1] / 2 + 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.006, 0.006, alturas[alturas.length - 1] + 0.05, 12]} />
        <meshStandardMaterial color="#d9b04a" metalness={0.85} roughness={0.3} />
      </mesh>
      {e.andares.map((r, i) => (
        <mesh key={i} position={[0, alturas[i] + 0.006, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r * 0.97, 0.012, 48]} />
          <meshStandardMaterial color="#f6f1e8" roughness={0.3} />
        </mesh>
      ))}
      {e.rotulo && <Plaquinha texto={e.rotulo} z={e.andares[0] + 0.01} />}
    </group>
  );
}

function Plaquinha({ texto, z }: { texto: string; z: number }) {
  const placa = usePlaquinha(texto);
  return (
    <mesh position={[0, 0.045, z]} rotation-x={-0.3}>
      <planeGeometry args={[0.15, 0.0586]} />
      <meshStandardMaterial map={placa} roughness={0.85} />
    </mesh>
  );
}

/** Todas as peças de um tipo de doce numa única chamada de desenho (instâncias). */
function TipoNaVitrine({ lista, foto }: { lista: Peca[]; foto: ReturnType<typeof useFoto> }) {
  const ref = useRef<InstancedMesh>(null);
  const o = useMemo(() => new Object3D(), []);
  const anima = lista.some((p) => p.gira || p.nome === "maca");
  const posicionar = (t: number) => {
    const m = ref.current;
    if (!m) return;
    lista.forEach((p, i) => {
      const q = noTempo(p, t, i, foto.altura);
      o.position.set(q.x, q.y, q.z);
      o.rotation.set(0, 0, q.rz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => posicionar(0));
  useFrame(({ clock }) => {
    if (anima && !estado.reduzir) posicionar(clock.elapsedTime);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, foto.material, lista.length]} frustumCulled={false}>
      <planeGeometry args={[foto.largura, foto.altura]} />
    </instancedMesh>
  );
}

/** Sombras de contato de toda a vitrine numa chamada só. */
function SombrasDaVitrine({ pecas }: { pecas: Peca[] }) {
  const ref = useRef<InstancedMesh>(null);
  const o = useMemo(() => new Object3D(), []);
  const posicionar = (t: number) => {
    const m = ref.current;
    if (!m) return;
    pecas.forEach((p, i) => {
      const w = FOTOS[p.nome].largura;
      const q = p.gira ? noTempo(p, t, i, 0) : p;
      o.position.set(q.x, p.y + 0.0015, q.z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.scale.set(w * 1.25, w * 0.7, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => posicionar(0));
  useFrame(({ clock }) => {
    if (!estado.reduzir) posicionar(clock.elapsedTime);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pecas.length]} frustumCulled={false} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={SOMBRA} transparent depthWrite={false} />
    </instancedMesh>
  );
}

function Vitrine() {
  const { pecas, expositores } = useMemo(() => pecasDaVitrine(), []);
  const porTipo = useMemo(() => {
    const m: Record<string, Peca[]> = {};
    for (const p of pecas) (m[p.nome] ??= []).push(p);
    return m;
  }, [pecas]);
  // uma imagem (e um material) por tipo de doce, compartilhada por todas as peças daquele tipo
  const fotos = {
    brigadeiro: useFoto("brigadeiro"),
    beijinho: useFoto("beijinho"),
    amendoim: useFoto("amendoim"),
    "morango-do-amor": useFoto("morango-do-amor"),
    pote: useFoto("pote"),
    caixas: useFoto("caixas"),
    maca: useFoto("maca"),
  } as Record<string, ReturnType<typeof useFoto>>;
  const luz = useRef(new Vector3());
  useFrame(({ clock }) => {
    luzAgora(luz.current).multiplyScalar(0.9);
    for (const f of Object.values(fotos)) {
      f.material.uniforms.uLuz.value.copy(luz.current);
      tique(f.material, clock.elapsedTime, f.brilho * 0.8);
    }
  });
  return (
    <group>
      {/* suportes de madeira das maçãs, no topo (o de trás mais alto, em degrau) */}
      <mesh position={[0, PRATELEIRAS.topo + 0.022, ESTANTE_Z + 0.06]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.045, 0.08]} />
        <meshStandardMaterial color="#9a6a3c" roughness={0.75} />
      </mesh>
      <mesh position={[0, PRATELEIRAS.topo + 0.05, ESTANTE_Z - 0.05]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 0.1, 0.08]} />
        <meshStandardMaterial color="#8a5c32" roughness={0.75} />
      </mesh>
      {expositores.map((e, k) => (
        <ExpositorDeAndares key={k} e={e} />
      ))}
      {Object.entries(porTipo).map(([nome, lista]) => (
        <TipoNaVitrine key={nome} lista={lista} foto={fotos[nome]} />
      ))}
      <SombrasDaVitrine pecas={pecas} />
    </group>
  );
}

export function DocesFoto() {
  return (
    <group>
      {DOCES.map((d, i) => (
        <DoceEmPe key={d.id} nome={d.id} i={i} posicao={[X_DOCES[i], MESA.altura, MESA.z]} />
      ))}
      {/* maçãs do amor nos cantos da mesa, como na barraca */}
      {(
        [
          [-1.2, 0.5],
          [-1.1, 0.64],
          [-1.25, 0.72],
          [1.18, 0.52],
          [1.27, 0.68],
        ] as const
      ).map(([x, z], k) => (
        <DoceEmPe key={`maca${k}`} nome="maca" posicao={[x, MESA.altura, z]} />
      ))}
      <Vitrine />
    </group>
  );
}
