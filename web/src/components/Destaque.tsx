/** "Na mesa da *Manu*" → a palavra entre asteriscos sai na cor do girassol. */
export function Destaque({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/(\*[^*]+\*)/).map((parte, i) =>
        parte.startsWith("*") ? (
          <span key={i} className="destaque">
            {parte.slice(1, -1)}
          </span>
        ) : (
          parte
        ),
      )}
    </>
  );
}
