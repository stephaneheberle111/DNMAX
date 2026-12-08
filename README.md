# DNMAX

DNMAX aide les enseignants de DN MADE à construire, suivre et restituer leurs évaluations par compétences à partir du référentiel du diplôme.

C'est une application de bureau autonome pour Windows, Linux et macOS : pas de serveur central, pas de compte, les données restent sur l'ordinateur de l'enseignant.

> **État** : version 1.0. Les enseignants peuvent s'échanger des évaluations, des référentiels et, dans un fichier chiffré, les résultats de leurs étudiants. Ils peuvent aussi emporter toutes leurs données vers un autre ordinateur. Les mises à jour leur sont proposées quand ils en lancent la recherche (clic sur la version en bas de la fenêtre, ou Paramètres > Mises à jour), ou chaque jour à l'ouverture s'ils ont activé la recherche automatique (voir « Publier une version »).

## Où sont les données

Tout est enregistré dans un fichier chiffré, `coffre.dnmax`, protégé par le mot de passe choisi au premier lancement. Un dossier `sauvegardes/` voisin garde des copies chiffrées : la dernière de chaque semaine pendant trois mois, puis de chaque mois pendant un an (réglable).

| Système | Dossier |
| --- | --- |
| Windows | `%APPDATA%\fr.dnmax.app\` |
| macOS | `~/Library/Application Support/fr.dnmax.app/` |
| Linux | `~/.local/share/fr.dnmax.app/` |

Pour revenir à une sauvegarde : Paramètres > Sauvegardes > « Restaurer… ». L'état actuel est d'abord mis de côté (`sauvegardes/avant-restauration-…dnmax`, restaurable de la même façon), puis l'application se recharge et demande le mot de passe en vigueur le jour de la sauvegarde. En dernier recours, si l'application ne s'ouvre plus : la quitter, puis copier le fichier voulu de `sauvegardes/` à la place de `coffre.dnmax`.

Les documents exportés (Word, Excel, OpenDocument) ne sont **pas** chiffrés. Le détail de la protection et de ses limites est dans [`DECISIONS.md`](DECISIONS.md), décision 8.

## Prérequis pour développer

- Node.js 22 et npm
- Rust (la version exacte est fixée par `rust-toolchain.toml` et installée automatiquement par `rustup`)
- Les bibliothèques système de Tauri. Sous Debian ou Ubuntu :

  ```bash
  sudo apt-get install libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev
  ```

  Pour Windows et macOS, voir les [prérequis de Tauri](https://tauri.app/fr/start/prerequisites/).

## Installer

```bash
npm ci
```

## Lancer

```bash
npm run dev
```

## Tester et contrôler

| Contrôle | Commande |
| --- | --- |
| Tests | `npm test` |
| Vérifier qu'une installation neuve ne contient aucune donnée | `npm run verifier:vide` (navigateur Playwright : `npx playwright install chromium` une fois) |
| Vérifier que la saisie d'une évaluation s'enregistre d'elle-même | `npm run verifier:saisie` (même navigateur) |
| Linter | `npm run lint` |
| Typage | `npm run typecheck` |
| Format Rust | `cargo fmt --check` (dans `src-tauri/`) |
| Tests Rust | `cargo test --locked` (dans `src-tauri/`) |
| Linter Rust | `cargo clippy --all-targets --locked -- -D warnings` (dans `src-tauri/`) |

Ce que les tests automatiques ne peuvent pas constater (échange en direct entre deux ordinateurs, restauration dans l'application installée) se vérifie à la main, avec la fiche `docs/fiche-essai-machines.md`.

## Construire un installeur

```bash
npm run build
```

Les installeurs sont produits dans `src-tauri/target/release/bundle/`, pour le système sur lequel la commande est lancée.

Pour obtenir les installeurs des trois systèmes sans les construire soi-même : onglet « Actions » du dépôt, atelier « Installeurs », bouton « Run workflow ». Ils sont joints à l'exécution, en bas de sa page. Pousser une branche nommée `essai-installeurs/…` déclenche le même atelier.

### L'installeur Windows

Ses pages sont dessinées par DNMAX (décision 39) ; trois fichiers de `src-tauri/windows/` y pourvoient :

- `installeur.nsi` : le modèle de Tauri, retouché là où un commentaire « DNMAX : » le dit ;
- `habillage-installeur.nsh` : les pages, leurs textes, leurs couleurs et leurs cotes ;
- `habillage/` : images et polices, à régénérer avec `node outils/generer-habillage-installeur.ts` après un changement du logotype ou des couleurs.

**À chaque montée de version de `@tauri-apps/cli`**, un test échoue exprès. Comparer alors le modèle d'origine de l'ancienne version à celui de la nouvelle (`crates/tauri-bundler/src/bundle/windows/nsis/installer.nsi`, dans le dépôt de Tauri, aux étiquettes `tauri-cli-v…`), reporter les différences dans `installeur.nsi`, puis mettre à jour le numéro de version noté en tête de ce fichier. Essayer ensuite l'installeur sur un vrai Windows (branche `essai-installeurs/…`) : installation, mise à jour depuis l'application, désinstallation.

Le fond de la fenêtre du `.dmg` (macOS) est `src-tauri/macos/fond-dmg.png` ; il se régénère avec `node outils/generer-fond-dmg.ts` (décision 40).

### Installer une version d'essai (non signée)

- **Windows** : à l'avertissement « Windows a protégé votre ordinateur », cliquer « Informations complémentaires » puis « Exécuter quand même ».
- **macOS** : au premier lancement refusé, ouvrir Réglages Système > Confidentialité et sécurité, puis « Ouvrir quand même ».
- **Linux** : installer le `.deb`, ou rendre le fichier `.AppImage` exécutable et le lancer.

## Publier une version

### Une seule fois : la clé de signature des mises à jour

1. Sur votre ordinateur, dans le dépôt :

   ```bash
   npx tauri signer generate -w ~/.tauri/dnmax.key
   ```

   La commande demande un mot de passe et crée deux fichiers : `dnmax.key` (clé privée, **à ne jamais copier dans le dépôt ni dans une conversation**) et `dnmax.key.pub` (clé publique).
2. Sur GitHub, dans Settings > Secrets and variables > Actions, créer deux secrets : `TAURI_SIGNING_PRIVATE_KEY` (contenu de `dnmax.key`) et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (le mot de passe).
3. Copier le contenu de `dnmax.key.pub` dans `plugins.updater.pubkey` de `src-tauri/tauri.conf.json`, par une branche comme tout changement.
4. Conserver `dnmax.key` et son mot de passe en lieu sûr : sans eux, plus aucune mise à jour ne sera acceptée par les postes déjà installés.

### À chaque version

1. Sur une branche : monter le numéro de version dans `package.json` **et** `src-tauri/Cargo.toml` (puis `npm install` et `cargo check` pour mettre à jour les fichiers de verrouillage), et dater la section du `CHANGELOG.md`. Fusionner.
2. Sur GitHub, onglet Actions > atelier « Publication » > « Run workflow » sur la branche `main`.
3. L'atelier construit, signe et crée un **brouillon** de version (onglet Releases). Essayer les installeurs.
4. Publier le brouillon : GitHub pose l'étiquette `v…`, l'atelier « Téléchargements » dépose installeurs et manifeste (`latest.json`) sur dnmax.fr, et les postes déjà installés la trouveront en lançant une recherche (clic sur la version en bas de la fenêtre, ou Paramètres > Mises à jour), ou à l'ouverture suivante si la recherche automatique est activée.

Si la construction macOS est annulée faute de machine disponible chez GitHub, relancer les jobs en échec depuis la page de l'exécution (« Re-run failed jobs »). Si les machines macOS manquent durablement :

1. Lancer « Publication » en décochant « avec_macos » : le brouillon ne contient que Windows et Linux, et son `latest.json` ne propose la mise à jour qu'à ces systèmes. Le publier.
2. Lancer ensuite l'atelier « Complément macOS » avec l'étiquette de la version (`v0.4.1`), autant de fois qu'il le faut. Il construit le code de cette version, ajoute les fichiers Mac à la version, complète `latest.json` et redépose les installeurs sur dnmax.fr. D'ici là, le site garde l'installeur Mac précédent.

Sous Linux, seule l'AppImage se met à jour depuis DNMAX (recherche de mise à jour) ; un paquet `.deb` se remplace à la main.

## Site web

Le dossier `site/` contient le site public de DNMAX (<https://dnmax.fr>) : une page unique, sans étape de construction, et les référentiels proposés au téléchargement (`site/referentiels/`). Il est hébergé chez OVH ; `site/.htaccess` règle le serveur (HTTPS, téléchargement des référentiels).

L'atelier « Site » (`.github/workflows/site.yml`) envoie `site/` par **SFTP** à chaque fusion dans `main` qui touche `site/`, ou à la demande (onglet Actions > « Site » > « Run workflow »). Les fichiers distants absents du dépôt sont supprimés : le dossier `www` doit être réservé au site.

Mise en place, une seule fois (Settings > Secrets and variables > Actions) :

| Nom | Type | Valeur |
| --- | --- | --- |
| `OVH_SITE_SERVEUR` | variable | serveur FTP et SFTP de l'hébergement (espace client OVH, onglet FTP-SSH) |
| `OVH_SITE_DOSSIER` | variable | facultative, `www` par défaut |
| `OVH_SITE_UTILISATEUR` | secret | identifiant FTP |
| `OVH_SITE_MOT_DE_PASSE` | secret | son mot de passe |
| `OVH_SITE_CLE_HOTE` | secret | clé publique du serveur, pour vérifier qu'on parle bien à OVH |

Pour obtenir la clé du serveur : renseigner d'abord `OVH_SITE_SERVEUR`, lancer l'atelier « Site » avec l'action **afficher-cle-serveur**, puis copier la ligne affichée dans le résumé de l'exécution dans le secret `OVH_SITE_CLE_HOTE`. La lecture se fait depuis les machines de GitHub, ce qui fonctionne même si le port 22 est fermé sur le réseau de l'enseignant.

L'atelier « Téléchargements » (`.github/workflows/telechargements.yml`) dépose dans `www/telechargements/`, à chaque publication de version (ou à la demande), les installeurs Windows, macOS et `.deb` de la dernière version publiée ; l'atelier « Site » ne touche pas à ce dossier. L'AppImage et les archives de mise à jour macOS et Linux restent sur GitHub ; le manifeste `latest.json` et l'installeur Windows, qui sert aussi de mise à jour, sont servis par dnmax.fr.

**À la main, en secours** : client FTP (FileZilla, par exemple) en **« Connexion FTP explicite sur TLS »**, jamais en FTP clair ; copier le contenu de `site/`, y compris le fichier caché `.htaccess`, dans `www`. Vérifier ensuite <https://dnmax.fr>, puis <http://dnmax.fr> et <https://www.dnmax.fr>, qui doivent rediriger vers la première.

Le formulaire « Idées et bugs » de la page ouvre, au choix, un ticket prérempli sur GitHub ou un message prérempli adressé à contact@dnmax.fr.

Les boutons Windows, macOS et `.deb` pointent sur `telechargements/DNMAX-windows.exe`, `DNMAX-macos.dmg` et `DNMAX-linux.deb`, déposés sur dnmax.fr par l'atelier « Téléchargements » ; le bouton Linux pointe sur `releases/latest/download/DNMAX-linux.AppImage` sur GitHub. L'atelier « Publication » joint ces quatre copies à nom fixe à chaque version.

L'atelier « Surveillance » (`.github/workflows/surveillance.yml`) tourne chaque jour ; ses vérifications ne demandent aucun secret (seul le courriel d'alerte en demande, voir plus bas) : il compare les installeurs servis par dnmax.fr à ceux de la dernière version publiée (et l'empreinte `SHA256SUMS.txt` affichée sur le site), puis audite les dépendances livrées (`npm audit --omit=dev`, `cargo audit`). S'il échoue, GitHub prévient par courriel : un installeur différent en ligne est à traiter comme un accès OVH compromis (changer le mot de passe SFTP, relancer « Téléchargements »). Une alerte de dépendance acceptée après examen s'ajoute à `ALERTES_ADMISES` dans `outils/audit-npm.ts` (interface) ou à `src-tauri/.cargo/audit.toml` (enveloppe de bureau), avec sa raison.

**Avis de sécurité : ce que l'atelier fait seul.** Quand un avis paraît sur une bibliothèque livrée, l'atelier la porte à sa dernière version compatible (`npm audit fix`, `cargo update -p`). Si l'avis disparaît, il relance linter, typage et tests de l'interface et de l'enveloppe, puis ouvre et fusionne lui-même la demande de fusion : aucune alerte, la mise à jour est notée dans le résumé de l'exécution. Une fusion faite par l'atelier ne déclenche pas l'intégration continue, d'où ces contrôles lancés avant. Si aucune version compatible ne corrige l'avis, si les contrôles échouent, ou si la demande de fusion ne peut être ouverte ou fusionnée, l'atelier ouvre un ticket étiqueté `avis-securite`, échoue et envoie le courriel d'alerte, ce jour-là seulement. Tant que le ticket reste ouvert, l'atelier reste vert et ne prévient plus ; il referme le ticket quand l'avis disparaît de l'audit (bibliothèque mise à jour, ou avis accepté). Les installeurs déjà publiés gardent les anciennes versions jusqu'à la version suivante.

**Courriel d'alerte.** Quand une vérification trouve quelque chose (installeur différent en ligne, faille dans une dépendance livrée), l'atelier envoie un courriel marqué urgent, dont l'objet commence par « URGENT - DNMAX », qui dit ce qui se passe et quoi faire. Il lui faut une boîte d'envoi, à renseigner une fois dans Settings → Secrets and variables → Actions :

| Réglage | Sorte | Valeur |
|---|---|---|
| `ALERTE_SMTP_SERVEUR` | variable (un secret est accepté aussi) | serveur d'envoi de la boîte (chez OVH, celui indiqué dans l'espace client pour la boîte, souvent `ssl0.ovh.net`) ; connexion chiffrée, port 465 |
| `ALERTE_SMTP_UTILISATEUR` | secret | adresse de la boîte qui envoie |
| `ALERTE_SMTP_MOT_DE_PASSE` | secret | son mot de passe |
| `ALERTE_DESTINATAIRE` | variable, facultative | adresse qui reçoit ; `contact@dnmax.fr` par défaut |

Une boîte réservée à cet envoi vaut mieux que la boîte de contact elle-même : son mot de passe est confié à GitHub. Sans ces réglages, aucun courriel ne part ; l'atelier échoue quand même et GitHub prévient à sa façon (adresse du compte, objet non choisi). Un site injoignable ou une panne de l'outil d'audit font échouer l'atelier sans courriel d'alerte : ce ne sont pas des failles. Pour essayer l'envoi une fois les réglages posés : onglet Actions → « Surveillance » → « Run workflow », en cochant « Envoyer un courriel d'essai » ; le message reçu dit qu'il s'agit d'un essai.

## Organisation du code

```mermaid
flowchart LR
  interface["src/interface/, src/editeur/…<br/>écrans"] --> domaine["src/domaine/<br/>règles, sans accès extérieur"]
  interface --> pont["src/heritage/pont.ts<br/>stockage, fichiers"]
  pont --> enveloppe["src/enveloppe.ts<br/>appels à l'enveloppe de bureau"]
  enveloppe --> tauri["src-tauri/<br/>enveloppe Tauri (Rust)"]
```

- `index.html` et `public/heritage/application.css` : la page et sa feuille de style. `src/interface/` : l'état de l'interface (`etat.ts`), le démarrage, les onglets, les cartes du référentiel et les écrans réécrits depuis l'ancienne interface (décisions 37 et 38).
- `src/heritage/pont.ts` : ce que l'application fournit aux écrans (stockage, enregistrement de fichiers), et l'état de l'interface publié sur la fenêtre avec quelques fonctions, pour le banc de comparaison (`src/heritage/noms-banc.ts`).
- Écrans, un dossier par espace : `src/evaluations/` (Mes évaluations : liste, filtres, actions), `src/editeur/` (l'éditeur d'évaluation en quatre étapes et la saisie des résultats), `src/progression/` (vues Promotion et Étudiant), `src/referentiel/` (Constituer, Explorer et l'habillage des cartes, recherche), `src/etablissement/` (Mon établissement : volets, diplômes, promotions, enseignants, livrables), `src/parametres/` (modules), `src/preferences/` (Préférences), `src/export/` (Word, Excel et OpenDocument).
- `src/parcours-etapes.ts` : les étapes des visites guidées ; `src/ecran-parcours.ts` : leur moteur (zone éclairée, curseur, bulle).
- Écrans communs : `src/ecran-pied.ts` (pied de page, version, mises à jour), `src/ecran-documentation.ts` (documentation et Confidentialité, lues dans `site/index.html`), `src/ecran-nouveautes.ts` (nouveautés après une mise à jour, lues dans le CHANGELOG), `src/ecran-sauvegardes.ts`, `src/ecran-droits-eleves.ts` (Paramètres > Données des étudiants), `src/ecran-avertissement-eleves.ts`, `src/ecran-verrouillage.ts`, `src/ecran-export.ts`.
- Documents imprimables (fiches RGPD) : `src/rendu-document-html.ts` (aperçu), `src/rendu-document-pdf.ts` et `src/generer-pdf.ts` (PDF, chargé à la demande). `src/referentiels-embarques.ts` : les référentiels livrés avec l'application, les mêmes fichiers que ceux du site.
- `src/domaine/` : ce qui calcule. Aucune dépendance au navigateur ni à Tauri, donc testable directement.
- `src/enveloppe.ts` : ce qui parle à l'extérieur.
- `src/ecran-coffre.ts` : l'écran de mot de passe.
- `src/ecran-compte.ts` : le menu « Mon compte » (mot de passe et renouvellement du code de secours, préférences, verrouillage). `src/ecran-preferences.ts` : thème et avertissement de changement d'échelle de la page Préférences. `src/ecran-fond.ts` : le fond de page (règles dans `src/domaine/fond.ts`). `src/identite.css` : l'identité visuelle (logotype en pièces, onglets à picto, cartes, fond gaufré), décision 4 ; `src/identite-pieces.ts` : les tracés du logotype en pièces. `src/ecran-exemple.ts` : le retrait de l'exemple.
- `src/ecran-bienvenue.ts` : la dernière étape de la page de bienvenue (choix de la mention, référentiel et promotions en cours), les premières étant dans `src/ecran-coffre.ts` ; règles dans `src/domaine/bienvenue.ts`. `src/configuration.ts` : les adresses publiques du projet.
- `src/ecran-mise-a-jour.ts` : l'annonce d'une mise à jour. `outils/` : le compositeur du manifeste de mise à jour, utilisé par l'atelier « Publication ». `outils/generer-icones.ts` et `outils/generer-sceau.ts` régénèrent les icônes de l'application et le sceau DN MADE des exports. `outils/banc/` : le banc de comparaison des réécritures (mode d'emploi dans `outils/banc/LISEZMOI.md`).
- `src/domaine/echange/` : les règles de l'échange entre enseignants (format du fichier, empreinte du référentiel, plan d'import). `src/ecran-echange.ts` : ses écrans. `src/canal-direct.ts` et `src/ecran-echange-direct.ts` : l'échange en direct, d'ordinateur à ordinateur avec un code de 8 chiffres, sur un même réseau local et sans aucun serveur ; le transport est dans `src-tauri/src/direct.rs` (code, authentification et chiffrement) et `src-tauri/src/voisinage.rs` (annonce sur le réseau local) (décision 21).
- `src-tauri/` : la fenêtre de bureau et ses droits (`capabilities/`). Dans `src-tauri/src/` : `coffre.rs` chiffre (sans toucher au disque), `depot.rs` range les fichiers (sans connaître le chiffrement), `export.rs` écrit les exports, `direct.rs` et `voisinage.rs` font l'échange en direct, `lib.rs` relie le tout aux commandes appelées par l'interface.

## Pièges déjà rencontrés

| Symptôme | Parade |
| --- | --- |
| Une commande Rust reçoit du JSON alors que l'interface a envoyé des octets | Sous Linux, Tauri transmet un envoi binaire comme une liste JSON de nombres : accepter les deux formes (voir `extraire_octets`). |
| Deux référentiels différents ont la même empreinte | Le référentiel enregistré ne contient que des identifiants ; les libellés sont dans un dictionnaire à part. Empreinter le contenu lisible fourni par `projeterReferentiel`, jamais la structure enregistrée. |
| Sur une installation neuve, l'échange ne trouve aucun diplôme | L'interface historique n'enregistrait `dnmade.data` qu'à la première modification ; `persistData()` est appelé en fin de script pour l'inscrire dès le chargement. |
| En intégration continue, l'étape des bibliothèques système reste bloquée jusqu'au délai du job | Le miroir de paquets par défaut des machines GitHub ne répond pas. Les ateliers passent par `outils/installer-bibliotheques-linux.sh`, qui sonde plusieurs miroirs et retient le premier qui répond. |
| Les tests du chiffrement sont lents | Leur passer `DERIVATION_DE_TEST` (coût minimal), jamais `PARAMETRES_PAR_DEFAUT`. |
| Changer `document.title` ne change pas le titre de la fenêtre | Le fixer côté Rust avec `set_title`. |
| `npm run lint` signale une erreur de type sur `import.meta.dirname` | `@types/node` doit être installé et listé dans `types` de `tsconfig.json`. |
| Dans l'installeur Windows, un texte posé sur un aplat ou une image disparaît | Deux zones superposées se redessinent l'une sur l'autre dans un ordre qui n'est pas garanti. Créer celle du dessous avec `HabillageFond` et monter celle du dessus avec `HabillageAuDessus` (`habillage-installeur.nsh`). |
| Dans l'installeur Windows, le bas de la page d'installation est coupé | NSIS ne met pas ses propres pages à la taille de la fenêtre : `HabillagePageInstallation` l'agrandit elle-même. |
| Après une mise à jour Windows, la barre des tâches et les raccourcis gardent l'ancienne icône | Windows met en cache l'icône d'un programme remplacé au même endroit, et l'installeur de Tauri ne le prévient que pour les associations de fichiers. Le crochet `src-tauri/windows/crochets-installeur.nsh` le prévient et reconstruit le cache après chaque installation. À défaut : désépingler puis réépingler DNMAX. |

## Documents

- [`DECISIONS.md`](DECISIONS.md) : choix techniques et leurs raisons.
- [`CHANGELOG.md`](CHANGELOG.md) : journal des modifications.

## Licence

[CeCILL v2.1](LICENSE) (identifiant SPDX `CECILL-2.1`), licence libre de droit français, compatible avec la GNU GPL. Les versions jusqu'à la 0.8.0 ont été publiées sous AGPL-3.0-or-later.
