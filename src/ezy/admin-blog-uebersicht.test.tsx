// @vitest-environment jsdom
// Admin → Blog-Übersicht (29.12.2026): Kennzahlen, Reiter und Filter.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BlogUebersichtPage } from "@/ezy/AdminBlogUebersicht";
import { authedJson } from "@/lib/authed-fetch";
import { baueBlogUebersicht } from "@/lib/blogUebersicht";

vi.mock("@/lib/authed-fetch", () => ({ authedJson: vi.fn(), authedFetch: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: null } }) } },
}));

const projekt = (id: string, kunde: string) => ({
  id,
  client_id: `c-${id}`,
  kunde,
  domain: `${id}.ch`,
  status: "paused",
  articles_per_month: 1,
  language: "de-CH",
  regeln: 8,
  fakten: 14,
});
const artikel = (id: string, project_id: string, x: object) => ({
  id,
  project_id,
  status: "live",
  title: `Titel ${id}`,
  focus_keyword: `Keyword ${id}`,
  scheduled_for: null,
  published_at: null,
  wp_permalink: null,
  word_count: 1500,
  geprueft: false,
  extern: false,
  ...x,
});
const uebersicht = baueBlogUebersicht(
  [projekt("a", "Hotel Ava"), projekt("b", "Hotel Bären")],
  [
    artikel("1", "a", { published_at: "2026-12-10T08:00:00Z", wp_permalink: "https://a.ch/x/" }),
    artikel("2", "b", { status: "entwurf_wp", scheduled_for: "2026-12-20" }),
    artikel("3", "a", { status: "faktencheck", scheduled_for: "2027-01-12" }),
  ],
  [],
  "2026-12-29",
);

afterEach(() => {
  cleanup();
  vi.mocked(authedJson).mockReset();
});

describe("BlogUebersichtPage", () => {
  it("zeigt Kennzahlen, Anstehendes mit Überfälligem und wechselt die Reiter", async () => {
    vi.mocked(authedJson).mockResolvedValue({
      status: 200,
      ok: true,
      json: { ok: true, uebersicht },
    });
    render(<BlogUebersichtPage />);
    await waitFor(() => expect(screen.getByText("Blog-Übersicht")).toBeTruthy());
    expect(vi.mocked(authedJson).mock.calls[0][0]).toBe("/api/admin/blog-uebersicht");
    expect(screen.getByText("Live dieses Jahr")).toBeTruthy();
    expect(screen.getByText("Titel 2")).toBeTruthy();
    expect(screen.getByText("20.12.2026 · überfällig")).toBeTruthy();
    expect(screen.getAllByText("Dezember 2026").length).toBe(2);
    expect(screen.queryByText("Titel 1")).toBeNull();

    fireEvent.change(screen.getByLabelText("Kunde"), { target: { value: "a" } });
    expect(screen.queryByText("Titel 2")).toBeNull();
    expect(screen.getByText("Titel 3")).toBeTruthy();

    fireEvent.click(screen.getByText("Live-Artikel (1)"));
    expect(screen.getByText("Titel 1")).toBeTruthy();
    expect(screen.getByText("öffnen").getAttribute("href")).toBe("https://a.ch/x/");

    fireEvent.click(screen.getByText("Kunden (2)"));
    expect(screen.getAllByText("8 Regeln · 14 Fakten").length).toBe(2);
    expect(screen.getByText("0 live · 1 geplant")).toBeTruthy();
  });

  it("meldet einen Ladefehler verständlich", async () => {
    vi.mocked(authedJson).mockResolvedValue({
      status: 403,
      ok: false,
      json: { ok: false, error: "Nur Owner/Admin" },
    });
    render(<BlogUebersichtPage />);
    await waitFor(() => expect(screen.getByText("Nur Owner/Admin")).toBeTruthy());
  });
});
