"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { sb } from "@/lib/supabase";

/* LA CLOCHE ET LE CENTRE DE NOTIFICATIONS (01/12/2026), le même qu'Axone.

   Toutes les notifications reçues sur XEILOS (rappels de scalping, annonces
   admin…) : `send-push` les archive dans `notifications` avec app = 'xeilos'
   (ou 'toutes' pour ce qui part sur les deux apps). La pastille rouge compte ce
   qui est arrivé depuis la dernière ouverture du volet (horodatage par appareil).
   Le chevron déplie la notification en entier. */

type Notif = { id: string; title: string; body: string | null; url: string | null; category: string | null; created_at: string };

const CLE_VU = "xeilos-notifs-vu";
const lireVu = () => { try { return localStorage.getItem(CLE_VU) || ""; } catch { return ""; } };

function quand(iso: string) {
  const d = new Date(iso), s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return d.toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

const Cloche = ({ className = "h-[18px] w-[18px]" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

export default function CentreNotifications() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [rows, setRows] = useState<Notif[]>([]);
  const [charge, setCharge] = useState(false);
  const [vu, setVu] = useState("");
  const [deplie, setDeplie] = useState<Set<string>>(new Set());

  useEffect(() => {
    setVu(lireVu());
    sb().auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb().auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const charger = useCallback(async () => {
    const { data } = await sb().from("notifications")
      .select("id,title,body,url,category,created_at").in("app", ["xeilos", "toutes"])
      .order("created_at", { ascending: false }).limit(100);
    setRows((data || []) as Notif[]);
    setCharge(true);
  }, []);

  useEffect(() => {
    if (!session) return;
    void charger();
    const iv = setInterval(charger, 60_000);
    const auRetour = () => { if (document.visibilityState === "visible") void charger(); };
    document.addEventListener("visibilitychange", auRetour);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", auRetour); };
  }, [session, charger]);

  const marquerVu = () => {
    if (!rows[0]) return;
    try { localStorage.setItem(CLE_VU, rows[0].created_at); } catch { /* navigation privée */ }
    setVu(rows[0].created_at);
  };

  // On marque « vu » en FERMANT : pendant la lecture, les nouvelles gardent leur point.
  const fermer = useCallback(() => { setOuvert(false); marquerVu(); }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ouvert) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ouvert, fermer]);

  if (!session) return null;
  const nonLues = rows.filter((n) => n.created_at > vu).length;

  const basculer = (id: string) => setDeplie((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });
  const aller = (u: string) => {
    if (u.startsWith("/")) { fermer(); router.push(u); } else window.open(u, "_blank", "noopener");
  };

  return (
    <>
      <button type="button" onClick={() => { setOuvert(true); void charger(); }}
        aria-label={nonLues ? `Notifications : ${nonLues} nouvelle(s)` : "Notifications"} title="Notifications"
        className="fixed right-16 top-2 z-40 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-[#0b0b0d]/80 text-white/80 backdrop-blur-xl hover:text-white lg:right-6 lg:top-4">
        <Cloche />
        {nonLues > 0 && (
          <b className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-[#0b0b0d] bg-red-600 px-1 text-[10px] font-extrabold leading-none text-white">
            {nonLues > 99 ? "99+" : nonLues}
          </b>
        )}
      </button>

      <div onClick={fermer}
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${ouvert ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <aside aria-hidden={!ouvert} aria-label="Centre de notifications"
        className={`fixed inset-y-0 right-0 z-[61] flex w-full max-w-md flex-col border-l border-white/[0.06] bg-[#0d0d10] transition-transform duration-300 ease-out ${ouvert ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 pb-3 pt-5">
          <span className="text-[var(--accent-strong)]"><Cloche className="h-5 w-5" /></span>
          <h2 className="text-[15px] font-semibold text-white">Centre de notifications</h2>
          <button onClick={fermer} className="ml-auto text-white/50 hover:text-white" aria-label="Fermer">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="flex items-center gap-2 px-5 py-2 text-[12px] text-white/45">
          <span>{nonLues ? `${nonLues} nouvelle${nonLues > 1 ? "s" : ""}` : "Tout est lu"}</span>
          {nonLues > 0 && <button onClick={marquerVu} className="ml-auto text-[var(--accent-strong)] hover:underline">Tout marquer lu</button>}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-6">
          {!charge ? (
            <div className="py-16 text-center text-sm text-white/45">Chargement…</div>
          ) : rows.length === 0 ? (
            <div className="py-16 text-center text-sm text-white/45">Aucune notification pour l&apos;instant.</div>
          ) : rows.map((n) => {
            const neuf = n.created_at > vu;
            const ouverte = deplie.has(n.id);
            const lien = n.url && n.url !== "/" ? n.url : null;
            return (
              <div key={n.id} className={`rounded-xl border p-3 transition-colors ${neuf ? "border-[var(--accent-strong)]/50 bg-white/[0.05]" : "border-white/[0.08] bg-white/[0.02]"}`}>
                <button type="button" onClick={() => basculer(n.id)} aria-expanded={ouverte} className="flex w-full items-start gap-3 text-left">
                  <span className="relative mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-white/80">
                    <Cloche className="h-4 w-4" />
                    {neuf && <i className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--accent-strong)] ring-2 ring-[#0d0d10]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start gap-2">
                      <span className={`text-[13.5px] font-semibold text-white ${ouverte ? "" : "line-clamp-2"}`}>{n.title}</span>
                      <span className="ml-auto shrink-0 pt-0.5 font-mono text-[11px] text-white/40">{quand(n.created_at)}</span>
                    </span>
                    {n.body && <span className={`mt-1 block whitespace-pre-line text-[13px] leading-snug text-white/60 ${ouverte ? "" : "line-clamp-2"}`}>{n.body}</span>}
                  </span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
                    className={`mt-2.5 h-4 w-4 shrink-0 text-white/40 transition-transform ${ouverte ? "rotate-180" : ""}`}
                    aria-label={ouverte ? "Replier" : "Lire en entier"}><path d="M6 9l6 6 6-6" /></svg>
                </button>
                {ouverte && lien && (
                  <div className="mt-2 pl-12">
                    <button onClick={() => aller(lien)} className="text-[12px] font-medium text-[var(--accent-strong)] hover:underline">Ouvrir →</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
