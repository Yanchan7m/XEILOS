"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORIES, LEXIQUE, THEME, TERME, type Categorie } from "@/lib/lexique";

const carte = "rounded-2xl border border-white/[0.08] bg-white/[0.02]";

const normaliser = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

export default function Lexique() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Categorie | null>(null);

  const termes = useMemo(() => {
    const n = normaliser(q.trim());
    return LEXIQUE.filter(
      (t) =>
        (!cat || t.categorie === cat) &&
        (!n || normaliser(`${t.terme} ${t.definition} ${t.exemple ?? ""}`).includes(n)),
    );
  }, [q, cat]);

  // Regroupé par catégorie, dans l'ordre du parcours
  const groupes = CATEGORIES.map((c) => ({ c, termes: termes.filter((t) => t.categorie === c) })).filter(
    (g) => g.termes.length > 0,
  );

  // Un lien « voir aussi » remet les filtres à zéro pour que la fiche soit visible
  const allerA = (id: string) => {
    setQ("");
    setCat(null);
    requestAnimationFrame(() => {
      const el = document.getElementById(`lexique-${id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.classList.add("ring-1", "ring-[var(--accent)]");
      setTimeout(() => el?.classList.remove("ring-1", "ring-[var(--accent)]"), 1600);
    });
  };

  // Le carré du thème : dégradé + symbole (comme les onglets de la V4 ENSECU).
  const Symbole = ({ c, taille = 22 }: { c: Categorie; taille?: number }) => (
    <i
      aria-hidden
      className="grid shrink-0 place-items-center not-italic"
      style={{
        width: taille, height: taille, borderRadius: taille * 0.32, fontSize: taille * 0.55,
        background: `linear-gradient(to bottom right, ${THEME[c].a}, ${THEME[c].b})`,
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)",
      }}
    >
      {THEME[c].emoji}
    </i>
  );
  const total = (c: Categorie) => LEXIQUE.filter((t) => t.categorie === c).length;

  const puce = (actif: boolean) =>
    `inline-flex min-h-9 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-[12.5px] transition ${
      actif ? "border-white/60 bg-white text-black" : "border-white/15 text-white/70 hover:border-white/35 hover:text-white"
    }`;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <label htmlFor="lexique-recherche" className="sr-only">
          Chercher un mot
        </label>
        <input
          id="lexique-recherche"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Chercher un mot (ex. drawdown, levier, spread)"
          className="h-11 w-full max-w-md rounded-full border border-white/15 bg-white/[0.03] px-5 text-[14px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
        />
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer par thème">
          <button type="button" role="tab" onClick={() => setCat(null)} className={puce(cat === null)} aria-selected={cat === null}>
            <i aria-hidden className="grid h-[22px] w-[22px] place-items-center rounded-[7px] border border-current/30 text-[11px] not-italic opacity-80">✦</i>
            Tout voir
            <small className="font-mono text-[10.5px] opacity-60">{LEXIQUE.length}</small>
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" role="tab" onClick={() => setCat(c)} className={puce(cat === c)} aria-selected={cat === c}>
              <Symbole c={c} />
              {c}
              <small className="font-mono text-[10.5px] opacity-60">{total(c)}</small>
            </button>
          ))}
        </div>

        {/* Les thèmes en carrés (V4) : le symbole, le nom, ce qu'on y trouve. */}
        {cat === null && !q && (
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3 xl:grid-cols-6">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className="group flex aspect-[1.08] flex-col justify-between rounded-[22px] border border-white/15 p-4 text-left text-white shadow-[0_10px_20px_-14px_rgba(0,0,0,.6)] transition active:scale-[.97]"
                style={{ background: `linear-gradient(to bottom right, ${THEME[c].a}, ${THEME[c].b})` }}
              >
                <span className="flex items-start justify-between">
                  <span className="text-[28px] leading-none">{THEME[c].emoji}</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px]">{total(c)}</span>
                </span>
                <span>
                  <b className="block text-[16px] font-medium leading-tight">{c}</b>
                  <small className="mt-1 block text-[11.5px] leading-snug text-white/80">{THEME[c].resume}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {groupes.length === 0 ? (
        <div className={`${carte} p-6 text-[14px] text-white/60`}>
          Aucun mot trouvé.{" "}
          <Link href="/dashboard/tutrice" className="text-white underline underline-offset-4">
            Pose la question à Xeilosia
          </Link>
          , ta tutrice.
        </div>
      ) : (
        groupes.map((g) => (
          <section key={g.c}>
            <h2 className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] text-[var(--accent)]">
              <Symbole c={g.c} taille={30} />
              {g.c} <span className="text-white/35">· {g.termes.length}</span>
            </h2>
            <dl className="mt-4 grid gap-3 md:grid-cols-2">
              {g.termes.map((t) => (
                <div key={t.id} id={`lexique-${t.id}`} className={`${carte} scroll-mt-24 p-5 transition`}>
                  <dt className="text-[15px] text-white">{t.terme}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed text-white/60">{t.definition}</dd>
                  {t.exemple && (
                    <dd className="mt-2 text-[12px] leading-relaxed text-white/45">Exemple : {t.exemple}</dd>
                  )}
                  {t.voirAussi && t.voirAussi.length > 0 && (
                    <dd className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-white/40">
                      Voir aussi :
                      {t.voirAussi
                        .filter((id) => TERME[id])
                        .map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => allerA(id)}
                            className="rounded-full border border-white/10 px-2 py-0.5 text-white/65 hover:border-white/30 hover:text-white"
                          >
                            {TERME[id].terme}
                          </button>
                        ))}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </section>
        ))
      )}
    </div>
  );
}
