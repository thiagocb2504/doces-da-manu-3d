// Geometrias dos enfeites animados no site: varal em curva e bandeirinha.
import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/** Ponto de um varal pendurado entre a e b: curva que cede no meio. */
export function pontoDoVaral(a: Vector3, b: Vector3, t: number, ceder: number, alvo = new Vector3()): Vector3 {
  alvo.lerpVectors(a, b, t);
  alvo.y -= Math.sin(Math.PI * t) * ceder;
  return alvo;
}

/** Bandeirinha: triângulo com a ponta para baixo, preso pelo lado de cima. */
export function geometriaBandeirinha(larg = 0.16, alt = 0.2): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-larg / 2, 0, 0, larg / 2, 0, 0, 0, -alt, 0]), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  return g;
}

