import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zeitraum, ga4DateRange } from "@/lib/date-range";
import {
  breakdownJeKanal,
  convBucketVon,
  isFunnelEvent,
  isKaufEvent,
  kanaeleKaeufeBereinigt,
  kaufZaehler,
  ladeKaufJeKanal,
  chatgptAdsInKiKanal,
  ladeChatgptAdsJeKanal,
  ladeEventsJeKanal,
  type ConvBreakdown,
} from "@/lib/convEvents";
import { kaeufeEinzeln, ladeKaufZeilen } from "@/lib/kaufZeilen";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getGoogleAccessToken } from "@/server/google-tokens.server";
import { adsInOrganic } from "@/server/aivis-attribution.server";
import { redactSecrets } from "@/server/google-oauth.server";
import { isProviderEnabled, canRunAudits } from "@/server/integrations.server";
import { ga4CoverageSammler, ga4RunReportUrl } from "@/server/ga4.server";

// GA4 conversion detail: event-level counts bucketed into Phone / Mail / Contact / Maps,
// purchase revenue (CHF) and a daily key-events + revenue series.
// Persists audit_runs(audit_type="ga4_conversions"). Mirrors google.ga4-summary.ts.

const Body = z.object({
  clientId: z.string().uuid(),
  days: z.number().int().min(1).max(90).default(28),
  // Exakter, inklusiver Zeitraum (13.09.2026): hat Vorrang vor days.
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  // Datumsfilter-Abfragen (2026-08-10): persist:false liest nur — kein
  // audit_runs-Insert, damit Filterwechsel die Agent-Snapshots nicht ersetzen.
  persist: z.boolean().default(true),
});

// Zählregeln zentral in lib/convEvents (02.10.2026, GTM-Conversion-Audit).
const bucketOf = (eventName: string) => convBucketVon(eventName);

const BUCKET_LABEL: Record<string, string> = {
  phone: "Phone Click",
  mail: "Mail Click",
  maps: "Maps Click",
  contact: "Contact Form",
};

export const Route = createFileRoute("/api/google/ga4-conversions")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const supabaseUrl = process.env.SUPABASE_URL!;
          const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!;
          const sb = createClient(supabaseUrl, anonKey, {
            global: { headers: { Authorization: request.headers.get("authorization") ?? "" } },
          });
          const {
            data: { user },
          } = await sb.auth.getUser();
          if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

          const parsed = Body.safeParse(await request.json().catch(() => ({})));
          if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

          const { data: client } = await supabaseAdmin
            .from("clients")
            .select("id, organization_id, ga4_property")
            .eq("id", parsed.data.clientId)
            .maybeSingle();
          if (!client) return Response.json({ ok: false, error: "Client not found" });
          const { data: m } = await supabaseAdmin
            .from("app_users")
            .select("role")
            .eq("user_id", user.id)
            .eq("organization_id", client.organization_id)
            .maybeSingle();
          if (!m) return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
          if (!(await canRunAudits(user.id, client.organization_id)))
            return Response.json(
              { ok: false, error: "Keine Berechtigung für Audit-Läufe (viewer/read-only)." },
              { status: 403 },
            );
          if (!client.ga4_property)
            return Response.json({ ok: false, error: "Kein GA4-Property gesetzt." });
          if (!(await isProviderEnabled(client.id, "google")))
            return Response.json(
              { ok: false, error: "Google-Integration für diesen Kunden deaktiviert." },
              { status: 403 },
            );

          const { accessToken } = await getGoogleAccessToken(client.id);
          const base = ga4RunReportUrl(client.ga4_property);
          // GA4-Coverage (21.09.2026): responseMetaData aller Reports → coverage im Snapshot.
          const cov = ga4CoverageSammler();
          // 13.09.2026: explizite, inklusive Daten ("NdaysAgo".."today" waren N+1 Tage).
          let zr;
          try {
            zr = zeitraum({
              days: parsed.data.days,
              startDate: parsed.data.startDate,
              endDate: parsed.data.endDate,
              maxDays: 90,
            });
          } catch (e) {
            return Response.json(
              { ok: false, error: e instanceof Error ? e.message : String(e) },
              { status: 400 },
            );
          }
          const dateRanges = [ga4DateRange(zr)];
          const callGa4 = async (reqBody: unknown) => {
            const r = await fetch(base, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(reqBody),
            });
            if (!r.ok) throw new Error(`GA4 HTTP ${r.status}: ${await r.text().catch(() => "")}`);
            return cov.erfasse(
              (await r.json()) as {
                rows?: Array<{
                  dimensionValues?: Array<{ value: string }>;
                  metricValues?: Array<{ value: string }>;
                }>;
              },
            );
          };

          // Event counts by name (bucket client-side).
          let events: Array<{ eventName: string; count: number }> = [];
          const breakdown = { phone: 0, mail: 0, maps: 0, contact: 0 };
          try {
            const ev = await callGa4({
              dateRanges,
              dimensions: [{ name: "eventName" }],
              metrics: [{ name: "eventCount" }],
              orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
              limit: 200,
            });
            events = (ev.rows ?? []).map((r) => ({
              eventName: r.dimensionValues?.[0]?.value ?? "",
              count: Number(r.metricValues?.[0]?.value ?? 0),
            }));
            for (const e of events) {
              const b = bucketOf(e.eventName);
              if (b) breakdown[b] += e.count;
            }
          } catch {
            /* optional */
          }

          // Lead-Breakdown je Kanal (01.10.2026): Kacheln Phone/Mail/Maps/Contact
          // organisch. null = Abfrage fehlgeschlagen → UI zeigt Gesamtwert.
          let breakdownByChannel: Record<string, ConvBreakdown> | null = null;
          const leadNames = events
            .map((e) => e.eventName)
            .filter((n) => !isFunnelEvent(n) && bucketOf(n));
          if (leadNames.length === 0) breakdownByChannel = {};
          else
            try {
              const bc = await callGa4({
                dateRanges,
                dimensions: [{ name: "eventName" }, { name: "sessionDefaultChannelGroup" }],
                metrics: [{ name: "eventCount" }],
                dimensionFilter: {
                  filter: { fieldName: "eventName", inListFilter: { values: leadNames } },
                },
                limit: 1000,
              });
              breakdownByChannel = breakdownJeKanal(
                (bc.rows ?? []).map((r) => ({
                  eventName: r.dimensionValues?.[0]?.value ?? "",
                  channel: r.dimensionValues?.[1]?.value ?? "",
                  count: Number(r.metricValues?.[0]?.value ?? 0),
                })),
                bucketOf,
              );
            } catch {
              /* optional */
            }

          // Purchase revenue (CHF) + purchase count.
          let revenue = 0;
          let purchases = 0;
          try {
            const rev = await callGa4({
              dateRanges,
              metrics: [{ name: "totalRevenue" }, { name: "transactions" }],
            });
            const mv = rev.rows?.[0]?.metricValues ?? [];
            revenue = Number(mv[0]?.value ?? 0);
            purchases = Number(mv[1]?.value ?? 0);
          } catch {
            /* optional */
          }

          // Daily series: key events (leads) + revenue (purchase performance).
          let series: Array<{ date: string; conversions: number; revenue: number }> = [];
          try {
            const tr = await callGa4({
              dateRanges,
              dimensions: [{ name: "date" }],
              metrics: [{ name: "conversions" }, { name: "totalRevenue" }],
              orderBys: [{ dimension: { dimensionName: "date" } }],
            });
            series = (tr.rows ?? []).map((r) => ({
              date: r.dimensionValues?.[0]?.value ?? "",
              conversions: Number(r.metricValues?.[0]?.value ?? 0),
              revenue: Number(r.metricValues?.[1]?.value ?? 0),
            }));
          } catch {
            /* optional */
          }

          // Detailed conversion listing (EzyRank-style table rows): one row per
          // date × event × country × source × device for conversion-type events.
          // Filter the GA4 report to the conversion event NAMES (from the aggregate
          // above) so high-volume events (page_view, …) don't crowd out the rows.
          const convNames = events
            .map((e) => e.eventName)
            .filter((n) => !isFunnelEvent(n) && (bucketOf(n) || isKaufEvent(n)));
          let rows: Array<Record<string, unknown>> = [];
          if (convNames.length > 0) {
            try {
              const rowsBody = (mitTx: boolean) => ({
                dateRanges,
                dimensions: [
                  { name: "date" },
                  { name: "eventName" },
                  { name: "country" },
                  { name: "sessionSource" },
                  { name: "deviceCategory" },
                  // Kanal additiv (31.08.): die Detailliste im Conversions-Tab
                  // zeigt nur Organic — EzyAI filtert dieselben Zeilen nach
                  // KI-Quellen, darum WIRD HIER NICHT hart gefiltert.
                  { name: "sessionDefaultChannelGroup" },
                ],
                // transactions (02.10.2026): Käufe als Buchungen statt Events zählen.
                metrics: [
                  { name: "eventCount" },
                  { name: "eventValue" },
                  ...(mitTx ? [{ name: "transactions" }] : []),
                ],
                dimensionFilter: {
                  filter: {
                    fieldName: "eventName",
                    inListFilter: { values: convNames },
                  },
                },
                orderBys: [{ dimension: { dimensionName: "date" }, desc: true }],
                limit: 250,
              });
              const dr = await callGa4(rowsBody(true)).catch(() => callGa4(rowsBody(false)));
              rows = (dr.rows ?? []).map((r) => {
                const dv = r.dimensionValues ?? [];
                const mv = r.metricValues ?? [];
                const eventName = dv[1]?.value ?? "";
                const b = bucketOf(eventName);
                return {
                  date: dv[0]?.value ?? "",
                  eventName,
                  description: b ? BUCKET_LABEL[b] : eventName,
                  country: dv[2]?.value ?? "",
                  source: dv[3]?.value ?? "",
                  device: dv[4]?.value ?? "",
                  channel: dv[5]?.value ?? "",
                  count: kaufZaehler(
                    eventName,
                    Number(mv[0]?.value ?? 0),
                    mv[2] ? Number(mv[2].value ?? 0) : null,
                  ),
                  value: Number(mv[1]?.value ?? 0),
                };
              });
            } catch {
              /* optional */
            }
          }

          // Kanal-Split (Datumsfilter-Fix 2026-08-11): der Agent-Snapshot hatte
          // channels immer dabei — seit die Live-Antwort den Snapshot im
          // Dashboard verdrängt (10.08.), verschwand das Kanäle-Widget, weil
          // dieses Feld hier fehlte. Gleiche Form wie im populate-Job.
          let channels: Array<Record<string, number | string>> = [];
          try {
            const ch = await callGa4({
              dateRanges,
              dimensions: [{ name: "sessionDefaultChannelGroup" }],
              metrics: [{ name: "sessions" }, { name: "conversions" }, { name: "totalRevenue" }],
              orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
            });
            channels = (ch.rows ?? []).map((r) => ({
              channel: r.dimensionValues?.[0]?.value ?? "(other)",
              sessions: Number(r.metricValues?.[0]?.value ?? 0),
              conversions: Number(r.metricValues?.[1]?.value ?? 0),
              revenue: Number(r.metricValues?.[2]?.value ?? 0),
            }));
            // Doppelte purchase-Events in den Kanal-Conversions durch Transaktionen ersetzen.
            channels = kanaeleKaeufeBereinigt(channels, await ladeKaufJeKanal(callGa4, dateRanges));
            // Kunden-Option ezyai_ads_in_organic: ChatGPT Ads → «AI Assistant» (05.11.2026)
            if (await adsInOrganic(client.id))
              channels = chatgptAdsInKiKanal(
                channels,
                await ladeChatgptAdsJeKanal(callGa4, dateRanges),
              );
          } catch {
            // Fallback ohne conversions/revenue (ältere Properties): nur sessions.
            try {
              const ch = await callGa4({
                dateRanges,
                dimensions: [{ name: "sessionDefaultChannelGroup" }],
                metrics: [{ name: "sessions" }],
                orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
              });
              channels = (ch.rows ?? []).map((r) => ({
                channel: r.dimensionValues?.[0]?.value ?? "(other)",
                sessions: Number(r.metricValues?.[0]?.value ?? 0),
              }));
            } catch {
              /* optional */
            }
          }

          // Je Buchung eine Zeile mit Nummer und Promocode (23.12.2026).
          const zeilen = kaeufeEinzeln(
            rows.slice(0, 200),
            purchases > 0 ? await ladeKaufZeilen(callGa4, dateRanges) : null,
          );

          // Übersicht je Conversion (29.12.2026): Ereignis × Kanal, ungekürzt.
          const eventsJeKanal = await ladeEventsJeKanal(callGa4, dateRanges, convNames);

          const result = {
            days: zr.days,
            range: { from: zr.startDate, to: zr.endDate },
            breakdown,
            ...(breakdownByChannel ? { breakdownByChannel } : {}),
            events: events.slice(0, 25),
            ...(eventsJeKanal ? { eventsJeKanal } : {}),
            rows: zeilen.slice(0, 5000),
            revenue,
            purchases,
            series,
            channels,
            coverage: cov.coverage(),
          };

          try {
            if (parsed.data.persist)
              await supabaseAdmin.from("audit_runs").insert({
                client_id: client.id,
                organization_id: client.organization_id,
                triggered_by: user.id,
                audit_type: "ga4_conversions",
                status: "succeeded",
                input: { days: zr.days, range: { from: zr.startDate, to: zr.endDate } },
                result: result as never,
                started_at: new Date().toISOString(),
                finished_at: new Date().toISOString(),
              });
          } catch {
            /* non-fatal */
          }
          return Response.json({ ok: true, ...result });
        } catch (e) {
          return Response.json({ ok: false, error: redactSecrets(e) });
        }
      },
    },
  },
});
