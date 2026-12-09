import { createFileRoute } from "@tanstack/react-router";
import { ladeArtikelRahmen } from "@/server/blog-artikel.server";
import { AnpassungBody, passeAn } from "@/server/blog-anpassung.server";

// Blog-Autopilot: «Anpassungen mit KI». POST {hinweise}: Korrekturwünsche
// (meist die Rückmeldung des Kunden) werden als gezielte Ersetzungen in den
// Entwurf eingearbeitet und als neue Version gespeichert. Nur Ezy One, nur vor
// der Freigabe. Antwortet mit {laeuft: true}, solange die KI noch arbeitet;
// dieselbe Anfrage noch einmal holt das Ergebnis ab.
export const Route = createFileRoute("/api/blog/articles/$id/anpassen")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const r = await ladeArtikelRahmen(request, params.id);
        if (r instanceof Response) return r;
        const parsed = AnpassungBody.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return Response.json(
            { ok: false, error: "Bitte die Anpassungen einfügen (10 bis 8000 Zeichen)" },
            { status: 400 },
          );
        const out = await passeAn(r, parsed.data.hinweise);
        return Response.json(out.body, { status: out.status });
      },
    },
  },
});
