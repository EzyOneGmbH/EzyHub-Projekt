import { createFileRoute } from "@tanstack/react-router";
import { requireTeamRole } from "@/server/team-guard.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  baueBlogUebersicht,
  tagZuerich,
  type ArtikelEingabe,
  type ProjektEingabe,
  type ThemaEingabe,
} from "@/lib/blogUebersicht";

// Blog-Übersicht über alle Kunden (Admin, 29.12.2026). Ersetzt das von Hand
// gepflegte Sheet «SEO Blog Overview»: Kennzahlen, Pipeline, Monatsstand,
// anstehende Artikel, Stand je Kunde und Archiv, gerechnet aus den Blog-
// Projekten der aktiven Organisation. Nur lesend, nur owner/admin.
//
// GET → { ok, uebersicht }

const SEITE = 1000;

/** Liest alle Zeilen einer Abfrage seitenweise (PostgREST liefert höchstens 1000). */
async function alle<T>(abfrage: (von: number, bis: number) => any): Promise<T[]> {
  const zeilen: T[] = [];
  for (let von = 0; ; von += SEITE) {
    const { data, error } = await abfrage(von, von + SEITE - 1);
    if (error) throw new Error(error.message);
    zeilen.push(...((data as T[]) ?? []));
    if (!data || data.length < SEITE) return zeilen;
  }
}

const zaehle = (zeilen: { project_id: string }[]) => {
  const n = new Map<string, number>();
  for (const z of zeilen) n.set(z.project_id, (n.get(z.project_id) ?? 0) + 1);
  return n;
};

export const Route = createFileRoute("/api/admin/blog-uebersicht")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ctx = await requireTeamRole(request, "admin");
        if (ctx instanceof Response) return ctx;
        const db = supabaseAdmin as any;
        try {
          const kunden = await alle<{ id: string; name: string }>((von, bis) =>
            db
              .from("clients")
              .select("id, name")
              .eq("organization_id", ctx.organizationId)
              .order("id")
              .range(von, bis),
          );
          const kundenIds = kunden.map((k) => k.id);
          const heute = tagZuerich(new Date().toISOString())!;
          if (!kundenIds.length)
            return Response.json({ ok: true, uebersicht: baueBlogUebersicht([], [], [], heute) });

          const projekteRoh = await alle<any>((von, bis) =>
            db
              .from("blog_projects")
              .select("id, client_id, domain, status, articles_per_month, language")
              .in("client_id", kundenIds)
              .order("id")
              .range(von, bis),
          );
          const projektIds = projekteRoh.map((p) => p.id);
          if (!projektIds.length)
            return Response.json({ ok: true, uebersicht: baueBlogUebersicht([], [], [], heute) });

          const [artikelRoh, themenRoh, regeln, fakten] = await Promise.all([
            alle<any>((von, bis) =>
              db
                .from("blog_articles")
                .select(
                  "id, project_id, topic_id, status, title, focus_keyword, scheduled_for, published_at, wp_permalink, word_count, review:job->review, herkunft:job->>herkunft",
                )
                .in("project_id", projektIds)
                .order("id")
                .range(von, bis),
            ),
            alle<any>((von, bis) =>
              db
                .from("blog_topics")
                .select("id, project_id, title, keyword, scheduled_for")
                .in("project_id", projektIds)
                .order("id")
                .range(von, bis),
            ),
            alle<{ project_id: string }>((von, bis) =>
              db
                .from("writing_rules")
                .select("project_id")
                .in("project_id", projektIds)
                .eq("active", true)
                .order("id")
                .range(von, bis),
            ),
            alle<{ project_id: string }>((von, bis) =>
              db
                .from("client_facts")
                .select("project_id")
                .in("project_id", projektIds)
                .order("id")
                .range(von, bis),
            ),
          ]);

          const name = new Map(kunden.map((k) => [k.id, k.name]));
          const regelZahl = zaehle(regeln);
          const faktenZahl = zaehle(fakten);
          const projekte: ProjektEingabe[] = projekteRoh.map((p) => ({
            id: p.id,
            client_id: p.client_id,
            kunde: name.get(p.client_id) || p.domain,
            domain: p.domain,
            status: p.status,
            articles_per_month: p.articles_per_month,
            language: p.language,
            regeln: regelZahl.get(p.id) ?? 0,
            fakten: faktenZahl.get(p.id) ?? 0,
          }));
          const artikel: ArtikelEingabe[] = artikelRoh.map((a) => ({
            id: a.id,
            project_id: a.project_id,
            status: a.status,
            title: a.title,
            focus_keyword: a.focus_keyword,
            scheduled_for: a.scheduled_for,
            published_at: a.published_at,
            wp_permalink: a.wp_permalink,
            word_count: a.word_count,
            geprueft: !!a.review,
            extern: a.herkunft === "extern",
          }));
          // Ein Thema zählt nur, solange noch kein Artikel dazu existiert.
          const mitArtikel = new Set(artikelRoh.map((a) => a.topic_id).filter(Boolean));
          const themen: ThemaEingabe[] = themenRoh.filter((t) => !mitArtikel.has(t.id));

          return Response.json({
            ok: true,
            uebersicht: baueBlogUebersicht(projekte, artikel, themen, heute),
          });
        } catch (e) {
          return Response.json(
            { ok: false, error: e instanceof Error ? e.message : "Abfrage fehlgeschlagen" },
            { status: 500 },
          );
        }
      },
    },
  },
});
