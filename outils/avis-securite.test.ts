// SPDX-License-Identifier: CECILL-2.1
import { describe, expect, it } from "vitest";
import { lireAvisInterface, lireAvisRust, sansDoublons, titreTicket, trier, type Avis } from "./avis-securite";

const URL_RUST: Avis = { id: "RUSTSEC-2026-0592", origine: "enveloppe", paquet: "url", titre: "Stack overflow" };
const COOKIE: Avis = { id: "RUSTSEC-2026-0594", origine: "enveloppe", paquet: "cookie", titre: "Nonces" };

function rapportRust(liste: unknown[]): string {
  return JSON.stringify({ vulnerabilities: { found: liste.length > 0, count: liste.length, list: liste }, warnings: {} });
}

describe("lireAvisRust", () => {
  it("rend un avis par faille, avec la bibliothèque touchée", () => {
    const rapport = rapportRust([{ advisory: { id: "RUSTSEC-2026-0592", package: "url", title: "Stack overflow" }, package: { name: "url", version: "2.5.8" } }]);
    expect(lireAvisRust(rapport)).toEqual([URL_RUST]);
  });

  it("rend une liste vide quand il n'y a aucune faille", () => {
    expect(lireAvisRust(rapportRust([]))).toEqual([]);
  });

  it("refuse un rapport illisible ou un avis sans identifiant, plutôt que de conclure à l'absence de faille", () => {
    expect(() => lireAvisRust('{"error":"base injoignable"}')).toThrow("illisible");
    expect(() => lireAvisRust("pas du JSON")).toThrow();
    expect(() => lireAvisRust(rapportRust([{ advisory: { title: "sans identifiant" }, package: { name: "url" } }]))).toThrow("sans identifiant");
  });
});

describe("lireAvisInterface", () => {
  const rapport = (vulnerabilities: unknown): string => JSON.stringify({ vulnerabilities });

  it("ne rend pas les avis déjà acceptés de xlsx", () => {
    expect(lireAvisInterface(rapport({ xlsx: { via: [{ url: "https://github.com/advisories/GHSA-4r6h-8v6p-xvw6", title: "t", severity: "high" }] } }))).toEqual([]);
  });

  it("rend un avis nouveau", () => {
    expect(lireAvisInterface(rapport({ jszip: { via: [{ url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc", title: "Faille", severity: "high" }] } }))).toEqual([
      { id: "GHSA-aaaa-bbbb-cccc", origine: "interface", paquet: "jszip", titre: "Faille" },
    ]);
  });
});

describe("sansDoublons", () => {
  it("ne garde qu'une fois un avis qui touche deux versions d'une bibliothèque", () => {
    expect(sansDoublons([URL_RUST, COOKIE, { ...URL_RUST }])).toEqual([URL_RUST, COOKIE]);
  });
});

describe("trier", () => {
  it("signale un avis sans ticket, et se tait sur celui qui a déjà le sien", () => {
    const tri = trier([URL_RUST, COOKIE], [{ number: 12, title: titreTicket(COOKIE) }]);
    expect(tri.nouveaux).toEqual([URL_RUST]);
    expect(tri.connus).toEqual([COOKIE]);
    expect(tri.resolus).toEqual([]);
  });

  it("referme le ticket d'un avis qui a disparu", () => {
    expect(trier([], [{ number: 12, title: titreTicket(COOKIE) }])).toEqual({ nouveaux: [], connus: [], resolus: [12] });
  });

  it("ne touche pas un ticket dont le titre ne porte aucun identifiant d'avis", () => {
    expect(trier([], [{ number: 3, title: "Autre sujet" }]).resolus).toEqual([]);
  });

  it("ne fait rien quand il n'y a ni avis ni ticket", () => {
    expect(trier([], [])).toEqual({ nouveaux: [], connus: [], resolus: [] });
  });

  it("retrouve aussi un avis de l'interface dans le titre de son ticket", () => {
    const avis: Avis = { id: "GHSA-aaaa-bbbb-cccc", origine: "interface", paquet: "jszip", titre: "Faille" };
    expect(trier([avis], [{ number: 7, title: titreTicket(avis) }]).connus).toEqual([avis]);
  });
});
