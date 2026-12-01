"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORIES, LEXIQUE, THEME, TERME, type Categorie } from "@/lib/lexique";

/* LE LEXIQUE EN TROIS APPUIS (01/12/2026, le propriétaire : « pense en mode une
   app simple, 3 clics max pour accéder aux leçons, menus… »).
     1. l'accueil : les six thèmes en carrés, rien d'autre ;
     2. un thème : la liste de ses mots, une ligne chacun ;
     3. un mot : il se déplie (définition, exemple, voir aussi).
   « Tout voir » et la recherche sautent directement à la liste. */

type Vue = "accueil" | "tout" | Categorie;

const normaliser = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

function Trait({ d, taille, couleur = "#fff" }: { d: string; taille: number; couleur?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke={couleur} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

// Le carré du thème : dégradé + symbole au trait (comme les onglets de la V4 ENSECU).
function Symbole({ c, taille = 22 }: { c: Categorie; taille?: number }) {
  return (
    <i
      aria-hidden
      className="grid shrink-0 place-items-center not-italic"
      style={{
        width: taille,
        height: taille,
        borderRadius: taille * 0.32,
        background: `linear-gradient(to bottom right, ${THEME[c].a}, ${THEME[c].b})`,
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)",
      }}
    >
      <Trait d={THEME[c].icone} taille={taille * 0.6} />
    </i>
  );
}

const GRILLE = "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z";
const total = (c: Categorie) => LEXIQUE.filter((t) => t.categorie === c).length;

export default function Lexique() {
  const [q, setQ] = useState("");
  const [vue, setVue] = useState<Vue>("accueil");
  const [ouvert, setOuvert] = useState<string | null>(null);

  const cherche = q.trim().length > 0;
  const termes = useMemo(() => {
    const n = normaliser(q.trim());
    return LEXIQUE.filter(
      (t) =>
        (vue === "accueil" || vue === "tout" || cherche || t.categorie === vue) &&
        (!n || normaliser(`${t.terme} ${t.definition} ${t.exemple ?? ""}`).includes(n)),
    );
  }, [q, vue, cherche]);

  const groupes = CATEGORIES.map((c) => ({ c, termes: termes.filter((t) => t.categorie === c) })).filter(
    (g) => g.termes.length > 0,
  );

  const choisir = (v: Vue) => {
    setVue(v);
    setQ("");
    setOuvert(null);
  };

  // « Voir aussi » : on ouvre le mot dans son thème, déjà déplié.
  const allerA = (id: string) => {
    const t = TERME[id];
    if (!t) return;
    setQ("");
    setVue(t.categorie);
    setOuvert(id);
    requestAnimationFrame(() =>
      document.getElementById(`lexique-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  };

  const onglet = (actif: boolean) =>
    `inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-[12.5px] transition ${
      actif ? "border-white/60 bg-white text-black" : "border-white/15 text-white/70 hover:border-white/35 hover:text-white"
    }`;

  const accueil = vue === "accueil" && !cherche;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <label htmlFor="lexique-recherche" className="sr-only">
          Chercher un mot
        </label>
        <input
          id="lexique-recherche"
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOuvert(null);
          }}
          placeholder="Chercher un mot (ex. drawdown, levier, spread)"
          className="h-11 w-full max-w-md rounded-full border border-white/15 bg-white/[0.03] px-5 text-[14px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
        />

        {/* Les onglets : une seule ligne qui défile sur téléphone. */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Thèmes">
          <button type="button" role="tab" onClick={() => choisir("tout")} className={onglet(vue === "tout" && !cherche)} aria-selected={vue === "tout"}>
            <i aria-hidden className="grid h-[22px] w-[22px] place-items-center rounded-[7px] border border-current/30 not-italic opacity-80">
              <Trait d={GRILLE} taille={13} couleur="currentColor" />
            </i>
            Tout voir
            <small className="font-mono text-[10.5px] opacity-60">{LEXIQUE.length}</small>
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" role="tab" onClick={() => choisir(c)} className={onglet(vue === c && !cherche)} aria-selected={vue === c}>
              <Symbole c={c} />
              {c}
              <small className="font-mono text-[10.5px] opacity-60">{total(c)}</small>
            </button>
          ))}
        </div>
      </div>

      {accueil ? (
        /* 1er appui : les thèmes en carrés. */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => choisir(c)}
              className="flex aspect-[1.08] flex-col justify-between rounded-[22px] border border-white/15 p-4 text-left text-white shadow-[0_10px_20px_-14px_rgba(0,0,0,.6)] transition active:scale-[.97]"
              style={{ background: `linear-gradient(to bottom right, ${THEME[c].a}, ${THEME[c].b})` }}
            >
              <span className="flex items-start justify-between">
                <Trait d={THEME[c].icone} taille={28} />
                <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px]">{total(c)}</span>
              </span>
              <span>
                <b className="block text-[15px] font-medium leading-tight sm:text-[16px]">{c}</b>
                <small className="mt-1 block text-[11.5px] leading-snug text-white/80">{THEME[c].resume}</small>
              </span>
            </button>
          ))}
        </div>
      ) : groupes.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 text-[14px] text-white/60">
          Aucun mot trouvé.{" "}
          <Link href="/dashboard/tutrice" className="text-white underline underline-offset-4">
            Pose la question à Xeilosia
          </Link>
          , ta tutrice.
        </div>
      ) : (
        <div className="space-y-8">
          {!cherche && vue !== "tout" && (
            <button type="button" onClick={() => choisir("accueil")} className="inline-flex items-center gap-1.5 text-[12.5px] text-white/55 hover:text-white">
              <Trait d="M15 18l-6-6 6-6" taille={14} couleur="currentColor" /> Tous les thèmes
            </button>
          )}
          {groupes.map((g) => (
            <section key={g.c}>
              <h2 className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] text-white/80">
                <Symbole c={g.c} taille={30} />
                {g.c} <span className="text-white/35">· {g.termes.length}</span>
              </h2>
              {/* 2e appui : la liste ; 3e appui : le mot se déplie. */}
              <ul className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
                {g.termes.map((t) => {
                  const plein = ouvert === t.id || cherche;
                  return (
                    <li key={t.id} id={`lexique-${t.id}`} className="scroll-mt-24">
                      <button
                        type="button"
                        onClick={() => setOuvert(ouvert === t.id ? null : t.id)}
                        aria-expanded={plein}
                        className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] text-white">{t.terme}</span>
                          {!plein && <span className="mt-0.5 block truncate text-[12.5px] text-white/45">{t.definition}</span>}
                        </span>
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          className={`h-4 w-4 shrink-0 text-white/40 transition-transform ${plein ? "rotate-180" : ""}`}
                          aria-hidden
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                      {plein && (
                        <div className="px-4 pb-4 -mt-1">
                          <p className="text-[13.5px] leading-relaxed text-white/70">{t.definition}</p>
                          {t.exemple && <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">Exemple : {t.exemple}</p>}
                          {t.voirAussi && t.voirAussi.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-white/40">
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
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
