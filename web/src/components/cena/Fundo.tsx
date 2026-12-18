"use client";

import { useEnvironment } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { BackSide, LinearFilter, type Mesh, ShaderMaterial, SRGBColorSpace, type Texture, TextureLoader, Vector3 } from "three";
import { caminho } from "@/lib/caminho";
import { estado } from "@/lib/cena/estado";

/**
 * Giro do céu em torno do eixo vertical: leva o sol da foto (Spruit Sunrise, 7,7° acima do horizonte)
 * para trás da barraca, um pouco à direita — contraluz dourada, como em foto de comida.
 */
export const GIRO_CEU = 1.556;
const SOL_FOTO = new Vector3(Math.cos(0.635), Math.tan((7.7 * Math.PI) / 180), Math.sin(0.635)).normalize();
/** Direção do sol no mundo (a mesma da foto, já girada). */
export const SOL = SOL_FOTO.clone().applyAxisAngle(new Vector3(0, 1, 0), GIRO_CEU);

const vertice = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // sempre no fundo, nunca cortado pelo plano de longe
}`;

// a mesma paisagem do pôr do sol vira noite ("noite americana"): a foto escurece e azula, as árvores
// viram silhuetas e, onde era céu, entra o céu noturno com estrelas e a Via Láctea
const fragmento = /* glsl */ `
uniform sampler2D tDia;
uniform float uNoite;
uniform float uTempo;
uniform float uGiro;
varying vec3 vDir;
vec2 equiret(vec3 d) {
  return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
}
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float estrelas(vec3 d, float escala, float raras) {
  vec3 q = d * escala;
  vec3 c = floor(q);
  float h = hash(c);
  if (h < raras) return 0.0;
  vec3 centro = c + 0.5 + (vec3(hash(c + 1.7), hash(c + 3.1), hash(c + 5.3)) - 0.5) * 0.6;
  float dist = length(q - centro);
  float brilho = (h - raras) / (1.0 - raras);
  return smoothstep(0.32, 0.0, dist) * (0.35 + brilho * 1.6);
}
void main() {
  vec3 d = normalize(vDir);
  float c = cos(-uGiro), s = sin(-uGiro);
  vec3 dl = vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
  vec3 dia = texture2D(tDia, equiret(dl)).rgb;
  vec3 cor = dia;
  if (uNoite > 0.001) {

  // onde a foto é céu: claro e acima do horizonte (as árvores e o chão são escuros)
  float lum = dot(dia, vec3(0.299, 0.587, 0.114));
  float ceu = smoothstep(0.42, 0.62, lum) * smoothstep(-0.01, 0.05, d.y);

  // paisagem escurecida e azulada; o céu noturno pintado por cima
  vec3 terra = dia * vec3(0.07, 0.085, 0.16);
  vec3 alto = vec3(0.008, 0.012, 0.04);
  vec3 horizonte = vec3(0.05, 0.05, 0.11);
  vec3 noite = mix(horizonte, alto, smoothstep(0.0, 0.55, d.y));
  // Via Láctea: faixa inclinada, com nuvens de poeira
  vec3 eixo = normalize(vec3(0.35, 0.25, 0.9));
  float faixa = exp(-pow(dot(d, eixo) / 0.16, 2.0));
  float poeira = ruido(d * 9.0) * 0.6 + ruido(d * 23.0) * 0.4;
  noite += vec3(0.07, 0.07, 0.1) * faixa * smoothstep(0.35, 0.8, poeira);
  float cintila = 0.75 + 0.25 * sin(uTempo * 2.3 + hash(floor(d * 380.0)) * 60.0);
  float aparece = smoothstep(0.35, 0.95, uNoite);
  noite += vec3(1.0, 0.97, 0.9) * (estrelas(d, 380.0, 0.985) * cintila + estrelas(d, 900.0, 0.993) * 0.6 + estrelas(d, 900.0, 0.97) * faixa * 0.5) * aparece;
  vec3 escuro = mix(terra, noite, ceu);
  cor = mix(dia, escuro, uNoite);
  }
  gl_FragColor = vec4(cor, 1.0);
  // no celular não há pós-processamento: o tom e a conversão para a tela saem daqui
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function useCeu(arquivo: string) {
  const original = useLoader(TextureLoader, caminho(arquivo));
  return useMemo(() => {
    const t = original.clone();
    t.colorSpace = SRGBColorSpace;
    // sem mipmaps: a costura do atan não vira uma linha, e a foto de 8192 px já basta de perto
    t.generateMipmaps = false;
    t.minFilter = LinearFilter;
    t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [original]);
}

/** Troca o céu pelo de 8192 px quando ele termina de baixar (a cena já abriu com o de 4096). */
function CeuNitido({ material }: { material: ShaderMaterial }) {
  const nitido = useCeu("/3d/ceu/spruit_sunrise.webp");
  /* eslint-disable react-hooks/immutability -- uniform do three.js, imperativo por natureza */
  useLayoutEffect(() => {
    const antes = material.uniforms.tDia.value;
    material.uniforms.tDia.value = nitido;
    return () => {
      material.uniforms.tDia.value = antes;
    };
  }, [material, nitido]);
  /* eslint-enable react-hooks/immutability */
  return null;
}

/** A luz ambiente da noite só é usada no fim da página: baixa depois que a cena já apareceu. */
function LuzDaNoite({ aoCarregar }: { aoCarregar: (luz: Texture | null) => void }) {
  const luz = useEnvironment({ files: caminho("/3d/ceu/satara_night_no_lamps_1k.hdr") });
  useLayoutEffect(() => {
    aoCarregar(luz);
    return () => aoCarregar(null);
  }, [aoCarregar, luz]);
  return null;
}

/**
 * Céu fotografado em cúpula no infinito (as árvores da foto ficam no horizonte, como de verdade); o chão
 * perto é o gramado da cena. Rolando, a mesma paisagem anoitece: um time-lapse do pôr do sol à noite.
 */
export function Fundo({ leve }: { leve: boolean }) {
  const { scene } = useThree();
  // a cena abre com o céu de 4096 px (1,2 MB); no computador o de 8192 entra quando chegar.
  // Celular fica no de 4096 (o de 8192 ocupa 128 MB de vídeo) e com uma só luz HDR.
  const dia = useCeu("/3d/ceu/spruit_sunrise-celular.webp");
  // a luz ambiente vira um mapa borrado de qualquer jeito: a de 1k ilumina igual à de 2k (5,7 MB a menos)
  const luzDia = useEnvironment({ files: caminho("/3d/ceu/spruit_sunrise_1k.hdr") });
  const luzNoite = useRef<Texture | null>(null);
  const guardarLuzNoite = useCallback((luz: Texture | null) => {
    luzNoite.current = luz;
  }, []);
  const cupula = useRef<Mesh>(null);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertice,
        fragmentShader: fragmento,
        side: BackSide,
        depthWrite: false,
        uniforms: {
          tDia: { value: dia },
          uNoite: { value: 0 },
          uTempo: { value: 0 },
          uGiro: { value: GIRO_CEU },
        },
      }),
    [dia],
  );

  // a cena do three.js é imperativa: definir a luz ambiente nela é o jeito previsto pela biblioteca
  /* eslint-disable react-hooks/immutability */
  useLayoutEffect(() => {
    scene.environment = luzDia;
    scene.environmentRotation.set(0, GIRO_CEU, 0);
    return () => {
      scene.environment = null;
    };
  }, [scene, luzDia]);

  useFrame(({ camera, clock }) => {
    const n = estado.noite;
    const k = Math.min(1, Math.max(0, (n - 0.15) / 0.7));
    material.uniforms.uNoite.value = k * k * (3 - 2 * k);
    material.uniforms.uTempo.value = estado.reduzir ? 0 : clock.elapsedTime;
    cupula.current?.position.copy(camera.position);
    // a luz ambiente troca de foto quando já está escuro, sem dar para perceber a troca
    const noite = n > 0.62 && (leve || luzNoite.current);
    const alvo = noite && !leve ? luzNoite.current! : luzDia;
    if (scene.environment !== alvo) scene.environment = alvo;
    scene.environmentIntensity = noite ? (leve ? 0.18 : 0.9) : 0.62 - n * 0.5;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <>
      <mesh ref={cupula} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[100, 64, 32]} />
      </mesh>
      {!leve && (
        <Suspense fallback={null}>
          <CeuNitido material={material} />
          <LuzDaNoite aoCarregar={guardarLuzNoite} />
        </Suspense>
      )}
    </>
  );
}
