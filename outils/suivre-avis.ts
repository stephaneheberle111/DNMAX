// SPDX-License-Identifier: CECILL-2.1

/**
 * Commandes de l'atelier « Surveillance » pour suivre les avis de sécurité.
 *
 *   node outils/suivre-avis.ts lister <rapport npm> <rapport cargo>
 *     écrit sur la sortie la liste JSON des avis restants (hors avis acceptés)
 *   node outils/suivre-avis.ts trier <avis.json> <tickets.json>
 *     écrit le tri : avis nouveaux, avis déjà signalés, tickets à refermer
 */
import { readFileSync } from "node:fs";
import { lireAvisInterface, lireAvisRust, sansDoublons, trier, type Avis, type Ticket } from "./avis-securite.ts";

const [commande, premier, second] = process.argv.slice(2);
if ((commande !== "lister" && commande !== "trier") || premier === undefined || second === undefined) {
  console.error("usage : node outils/suivre-avis.ts lister <rapport npm> <rapport cargo> | trier <avis.json> <tickets.json>");
  process.exit(2);
}
if (commande === "lister") {
  const avis = sansDoublons([...lireAvisInterface(readFileSync(premier, "utf8")), ...lireAvisRust(readFileSync(second, "utf8"))]);
  console.log(JSON.stringify(avis));
} else {
  const avis = JSON.parse(readFileSync(premier, "utf8")) as Avis[];
  const tickets = JSON.parse(readFileSync(second, "utf8")) as Ticket[];
  console.log(JSON.stringify(trier(avis, tickets)));
}
