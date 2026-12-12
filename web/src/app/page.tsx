import { BotaoFlutuante } from "@/components/BotaoFlutuante";
import { Cena } from "@/components/cena/Cena";
import { Abertura } from "@/components/secoes/Abertura";
import { ComoEncomendar } from "@/components/secoes/ComoEncomendar";
import { FestasEventos } from "@/components/secoes/FestasEventos";
import { Final } from "@/components/secoes/Final";
import { NossosDoces } from "@/components/secoes/NossosDoces";
import { QuemFaz } from "@/components/secoes/QuemFaz";

/** A página passa por cima da barraca em 3D (Cena), que fica fixa atrás e anda com a rolagem. */
export default function Home() {
  return (
    <>
      <Cena />
      <main className="overflow-x-clip">
        <Abertura />
        <QuemFaz />
        <NossosDoces />
        <FestasEventos />
        <ComoEncomendar />
        <Final ano={new Date().getFullYear()} />
      </main>
      <BotaoFlutuante />
    </>
  );
}
