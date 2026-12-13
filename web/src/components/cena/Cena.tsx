"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import { Imagem } from "@/components/Imagem";
import { definirDoceAtivo, estado } from "@/lib/cena/estado";
import { doceNaRolagem, poseDe, type Parada } from "@/lib/cena/trilho";
import { ALT_FOTOS_FESTAS } from "@/lib/conteudo";

// three.js só no navegador e só depois do primeiro desenho da página (o texto aparece antes)
const Palco = dynamic(() => import("./Palco").then((m) => m.Palco), { ssr: false });

/** Se o 3D der erro ao carregar, a página segue com a foto (o texto nunca depende do 3D). */
class ProtecaoDo3D extends Component<{ aoFalhar: () => void; children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  componentDidCatch() {
    this.props.aoFalhar();
  }
  render() {
    return this.state.falhou ? null : this.props.children;
  }
}

/**
 * Marca na aba que o 3D começou a montar e só apaga quando ele fica pronto. Se o celular derrubar a
 * aba por falta de memória, ela recarrega com a marca ainda lá: aí vai direto para a foto, sem loop.
 */
const MARCA = "manu-3d-montando";
function tentativaAnteriorFalhou() {
  try {
    return sessionStorage.getItem(MARCA) === "1";
  } catch {
    return false;
  }
}
function marcar(montando: boolean) {
  try {
    if (montando) sessionStorage.setItem(MARCA, "1");
    else sessionStorage.removeItem(MARCA);
  } catch {
    /* sem sessionStorage: segue sem a proteção */
  }
}

/** Tempo máximo para o 3D aparecer; depois disso fica a foto (rede muito lenta, aparelho travando). */
const ESPERA_MAXIMA = 60_000;

function temWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Lê os marcadores [data-parada] da página e mantém a rolagem e o mouse no estado da cena. */
function useTrilho() {
  useEffect(() => {
    let inicioDoces = 0;
    let passoDoces = 1;
    let totalDoces = 0;

    const medir = () => {
      const tela = window.innerWidth >= window.innerHeight * 1.05 ? "larga" : "estreita";
      const paradas: Parada[] = [];
      document.querySelectorAll<HTMLElement>("[data-parada]").forEach((el) => {
        const pose = poseDe(el.dataset.parada!, tela);
        if (!pose) return;
        const y = el.dataset.parada === "abertura" ? 0 : el.getBoundingClientRect().top + window.scrollY;
        paradas.push({ y, pose, segura: Number(el.dataset.segura ?? 0.2) });
      });
      paradas.sort((a, b) => a.y - b.y);
      estado.paradas = paradas;
      const doces = [...document.querySelectorAll<HTMLElement>("[data-parada^='doce-']")].map(
        (el) => el.getBoundingClientRect().top + window.scrollY,
      );
      totalDoces = doces.length;
      inicioDoces = doces[0] ?? 0;
      passoDoces = doces.length > 1 ? doces[1] - doces[0] : 1;
      rolar();
    };
    const rolar = () => {
      estado.rolagem = window.scrollY;
      estado.sujo = true;
      if (totalDoces) definirDoceAtivo(doceNaRolagem(window.scrollY, inicioDoces, passoDoces, totalDoces));
    };
    const mexer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      estado.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      estado.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(document.body);
    window.addEventListener("scroll", rolar, { passive: true });
    window.addEventListener("pointermove", mexer, { passive: true });
    void document.fonts?.ready.then(medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("scroll", rolar);
      window.removeEventListener("pointermove", mexer);
    };
  }, []);
}

/**
 * A barraca em 3D, fixa atrás da página inteira. Celular e computador modesto recebem a versão leve;
 * sem WebGL fica a foto da barraca ao pôr do sol.
 */
export function Cena() {
  const [modo, setModo] = useState<"esperando" | "3d" | "foto">("esperando");
  const [pronto, setPronto] = useState(false);
  const [leve, setLeve] = useState(false);
  const [reduzir, setReduzir] = useState(false);
  useTrilho();

  useEffect(() => {
    const ehLeve =
      window.matchMedia("(pointer: coarse), (max-width: 48rem)").matches ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
    const ehReduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    estado.qualidade = ehLeve ? "leve" : "cheia";
    estado.reduzir = ehReduzir;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- detecção do aparelho, só no navegador
    setLeve(ehLeve);
    setReduzir(ehReduzir);
    const pode3d = temWebGL() && !tentativaAnteriorFalhou();
    if (pode3d) marcar(true);
    setModo(pode3d ? "3d" : "foto");
  }, []);

  // se o 3D não aparecer a tempo, desiste e mostra a foto
  const prontoRef = useRef(false);
  useEffect(() => {
    if (modo !== "3d") return;
    const id = window.setTimeout(() => {
      if (!prontoRef.current) usarFoto();
    }, ESPERA_MAXIMA);
    return () => window.clearTimeout(id);
  }, [modo]);

  function usarFoto() {
    marcar(false);
    setModo("foto");
  }
  function ficouPronto() {
    prontoRef.current = true;
    marcar(false);
    setPronto(true);
  }

  return (
    <div aria-hidden="true" className="cena fixed inset-0 -z-10" data-pronto={pronto || undefined}>
      {modo === "foto" && (
        <Imagem
          nome="foto-06"
          alt={ALT_FOTOS_FESTAS["foto-06"]}
          sizes="100vw"
          className="size-full object-cover"
        />
      )}
      {modo === "3d" && (
        <ProtecaoDo3D aoFalhar={usarFoto}>
          <Palco leve={leve} reduzir={reduzir} aoFicarPronto={ficouPronto} aoPerderContexto={usarFoto} />
        </ProtecaoDo3D>
      )}
      {modo === "3d" && !pronto && (
        <p className="sobre-ceu absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-noite/40 px-3.5 py-1.5 text-sm text-creme/90">
          <span className="size-2 animate-pulse rounded-full bg-girassol" />
          Montando a barraca…
        </p>
      )}
    </div>
  );
}
