import { describe, expect, it } from "vitest";
import { doceNaRolagem, poseDe, poseNaRolagem, suave, X_DOCES, type Parada } from "./trilho";

const A = poseDe("abertura", "larga")!;
const B = poseDe("final", "larga")!;
const paradas: Parada[] = [
  { y: 0, pose: A, segura: 0.2 },
  { y: 1000, pose: B, segura: 0 },
];

describe("trilho da câmera", () => {
  it("suave vai de 0 a 1 e passa pela metade no meio", () => {
    expect(suave(0)).toBe(0);
    expect(suave(1)).toBe(1);
    expect(suave(0.5)).toBeCloseTo(0.5);
    expect(suave(-3)).toBe(0);
    expect(suave(9)).toBe(1);
  });

  it("antes da primeira parada fica na primeira pose, depois da última na última", () => {
    expect(poseNaRolagem(paradas, -50)).toEqual(A);
    expect(poseNaRolagem(paradas, 5000)).toEqual(B);
  });

  it("segura a pose no começo do trecho", () => {
    expect(poseNaRolagem(paradas, 150)!.pos).toEqual(A.pos);
  });

  it("anoitece aos poucos entre as paradas", () => {
    const meio = poseNaRolagem(paradas, 600)!;
    expect(meio.noite).toBeGreaterThan(0);
    expect(meio.noite).toBeLessThan(1);
  });

  it("sem paradas não há pose", () => {
    expect(poseNaRolagem([], 100)).toBeNull();
  });

  it("cada doce tem uma pose olhando para ele na mesa", () => {
    X_DOCES.forEach((x, i) => {
      const p = poseDe(`doce-${i}`, "larga")!;
      expect(p.alvo[0]).toBe(x);
    });
    expect(poseDe("nao-existe", "larga")).toBeNull();
  });

  it("escolhe o doce pela rolagem, sem sair da lista", () => {
    expect(doceNaRolagem(0, 1000, 500, 6)).toBe(0);
    expect(doceNaRolagem(1000, 1000, 500, 6)).toBe(0);
    expect(doceNaRolagem(1600, 1000, 500, 6)).toBe(1);
    expect(doceNaRolagem(99999, 1000, 500, 6)).toBe(5);
  });
});
