// SPDX-License-Identifier: CECILL-2.1

/**
 * Suivi des avis de sécurité par l'atelier « Surveillance » : quels avis
 * restent après la mise à jour automatique, lesquels sont nouveaux (à
 * signaler une fois), lesquels ont disparu (ticket à refermer).
 *
 * Calculs seuls : la lecture des rapports et les appels à GitHub sont dans
 * `outils/suivre-avis.ts` et dans l'atelier.
 */
import { alertesNonAdmises, lireAlertes } from "./audit-npm.ts";

/** Un avis qui touche une bibliothèque livrée dans l'application. */
export interface Avis {
  /** Identifiant public : `GHSA-…` (interface) ou `RUSTSEC-…` (enveloppe de bureau). */
  id: string;
  /** D'où vient la bibliothèque : décide de la commande de mise à jour. */
  origine: "interface" | "enveloppe";
  paquet: string;
  titre: string;
}

/** Un ticket ouvert par la surveillance, tel que GitHub le rend. */
export interface Ticket {
  number: number;
  title: string;
}

/** Forme d'un identifiant d'avis, pour le retrouver dans le titre d'un ticket. */
const FORME_ID = /\b(GHSA(?:-[0-9a-z]{4}){3}|RUSTSEC-\d{4}-\d{4})\b/;

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
}

function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur : "";
}

/**
 * Avis du rapport de `cargo audit --json`. Les avis acceptés dans
 * `src-tauri/.cargo/audit.toml` n'y figurent pas : l'outil les écarte lui-même.
 *
 * @throws Error si le texte n'est pas un rapport d'audit : un rapport illisible ne doit pas passer pour « aucun avis ».
 */
export function lireAvisRust(rapport: string): Avis[] {
  const valeur: unknown = JSON.parse(rapport);
  const failles = estObjet(valeur) ? valeur.vulnerabilities : null;
  if (!estObjet(failles) || !Array.isArray(failles.list)) {
    throw new Error("rapport d'audit Rust illisible");
  }
  const avis: Avis[] = [];
  for (const entree of failles.list as unknown[]) {
    const fiche = estObjet(entree) && estObjet(entree.advisory) ? entree.advisory : {};
    const paquet = estObjet(entree) && estObjet(entree.package) ? texte(entree.package.name) : texte(fiche.package);
    const id = texte(fiche.id);
    if (id === "" || paquet === "") {
      throw new Error("avis Rust sans identifiant ou sans bibliothèque");
    }
    avis.push({ id, origine: "enveloppe", paquet, titre: texte(fiche.title) });
  }
  return avis;
}

/** Avis du rapport de `npm audit --json`, hors ceux déjà acceptés (`ALERTES_ADMISES`). */
export function lireAvisInterface(rapport: string): Avis[] {
  return alertesNonAdmises(lireAlertes(rapport)).map((alerte) => ({
    id: alerte.identifiant,
    origine: "interface",
    paquet: alerte.paquet,
    titre: alerte.titre,
  }));
}

/** Sans doublon : un même avis peut toucher plusieurs versions d'une bibliothèque. */
export function sansDoublons(avis: readonly Avis[]): Avis[] {
  const vus = new Set<string>();
  return avis.filter((element) => {
    if (vus.has(element.id)) return false;
    vus.add(element.id);
    return true;
  });
}

/** Titre du ticket d'un avis ; l'identifiant y figure pour le retrouver ensuite. */
export function titreTicket(avis: Avis): string {
  return `Avis de sécurité ${avis.id} : ${avis.paquet}`;
}

export interface Tri {
  /** Avis sans ticket : à signaler aujourd'hui, une fois. */
  nouveaux: Avis[];
  /** Avis qui ont déjà leur ticket : déjà signalés, on se tait. */
  connus: Avis[];
  /** Tickets dont l'avis a disparu (mis à jour ou accepté) : à refermer. */
  resolus: number[];
}

/**
 * Confronte les avis restants aux tickets ouverts par la surveillance.
 * Un ticket dont le titre ne porte aucun identifiant d'avis n'est pas touché.
 */
export function trier(restants: readonly Avis[], tickets: readonly Ticket[]): Tri {
  const parId = new Map<string, number>();
  for (const ticket of tickets) {
    const id = FORME_ID.exec(ticket.title)?.[1];
    if (id !== undefined) parId.set(id, ticket.number);
  }
  const presents = new Set(restants.map((avis) => avis.id));
  return {
    nouveaux: restants.filter((avis) => !parId.has(avis.id)),
    connus: restants.filter((avis) => parId.has(avis.id)),
    resolus: [...parId].filter(([id]) => !presents.has(id)).map(([, numero]) => numero),
  };
}
