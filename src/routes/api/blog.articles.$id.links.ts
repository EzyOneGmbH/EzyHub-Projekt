import { createFileRoute } from "@tanstack/react-router";
import { LinkBody, ladeArtikelRahmen, linkAktion } from "@/server/blog-artikel.server";

// Blog-Autopilot: Links auf die Website des Kunden prüfen («pruefen») und
// bestätigen («bestaetigen»). Nur Ezy One. Ohne Bestätigung sind «Geprüft»,
// Freigabe und Export gesperrt.
export const Route = createFileRoute("/api/blog/articles/$id/links")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const r = await ladeArtikelRahmen(request, params.id);
        if (r instanceof Response) return r;
        const parsed = LinkBody.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return Response.json({ ok: false, error: "Ungültige Eingabe" }, { status: 400 });
        const out = await linkAktion(r, parsed.data.action);
        return Response.json(out.body, { status: out.status });
      },
    },
  },
});
