# Analyse backend — SmartClinic → Doctor : ce qui a été porté, où, et comment

> Question de départ : « récupérer les données et la logique backend de
> [SmartClinic](https://github.com/mradvil478-web/SmartClinic/) et les appliquer
> au frontend [Doctor](https://github.com/mradvil478-web/Doctor) ».

## 1. Le verdict d'abord : SmartClinic n'a pas de backend serveur

SmartClinic (Next.js 15 + React 19 + TypeScript) est un **prototype 100 % navigateur** :

- **2 routes API seulement**, et ce sont des téléchargements CSV :
  `GET /api/catalogue-analyses`, `GET /api/catalogue-clinique` (voir `app/api/*/route.ts`).
- Aucun serveur de données, aucune auth réelle : le README d'origine le dit lui-même
  (« prototype côté client… ne doit pas être utilisé en production avec des données réelles »).

Son « backend » réel, ce sont trois couches pures, sans I/O — donc portables telles quelles :

| Couche SmartClinic | Contenu | Équivalent Doctor |
|---|---|---|
| `lib/reducer/*.ts` + `dashboard-model.ts` + `dashboard-context.tsx` | État global + **~140 actions typées** (patients, consultations, agenda, file d'attente, factures, dépenses, équipe, permissions…) | `src/mock/*` : `db.js` (états clonés), `handlers/*` (mutations par route), `referentiels.js` |
| `lib/*.ts` (60 modules) | Logique métier pure : créneaux d'agenda, horaires, constantes, facturation, dépenses, fréquences, recherche, permissions… | `src/utils/*` + logique des handlers |
| `data/*.json` + `lib/allergen-catalog.ts` + seeds | Catalogues : clinique (2 056), analyses (398), allergènes (168), médicaments ; patients/factures de démo | `src/data/mock/*` |

Le Doctor, lui, a déjà la bonne architecture pour recevoir tout ça : une **API simulée
dans le navigateur** (`src/mock/install.js` intercepte `fetch`) derrière le même contrat
`{ success, data }` / `/api/v1/…` que viserait un vrai serveur (`src/services/apiClient.js`,
JWT + refresh). Tout l'apport ci-dessous se branche donc dans `src/mock/handlers/` +
`src/data/mock/` + `src/utils/`, sans toucher aux écrans existants.

## 2. Données portées (`src/data/mock/smartclinic/`)

| Fichier Doctor | Source SmartClinic | Contenu | Adaptation |
|---|---|---|---|
| `catalogue-clinique.json` | `data/clinical-catalog-drive.json` (sha256 `e934d12a…`, 2 056 lignes) | **1 062 motifs + 994 diagnostics**, groupe, spécialités indicatives, synonymes | Champs distillés au schéma Doctor ; **codes « historiques non vérifiés » supprimés** → id opaques `SC-MOT-xxxx` / `SC-DIAG-xxxx` (le Doctor n'expose aucun code CIM, cf. `referentiels.js`) |
| `catalogue-analyses.json` | `data/lab-catalog-import.json` (sha256 `4f0563f8…`) | **398 analyses** : catégorie, abréviation, jeûne, type de résultat, unité | Fusionnées en **extras** : le catalogue Doctor (240 analyses) reste prioritaire, dédoublonnage par libellé normalisé → +301 analyses |
| `catalogue-allergenes.json` | `lib/allergen-catalog.ts` | **168 allergènes** `ALG-0001…0168`, 5 catégories, familles, synonymes | Parsing mécanique du TS d'origine (compte vérifié : 168) |

Le Doctor avait avant : 676 entrées cliniques (295 motifs + 381 diagnostics), 240 analyses,
et **aucun catalogue d'allergènes**. Chargement/fusion : `src/mock/smartclinicCatalogs.js`
(reste compatible Node pour `npm test` via `with { type: "json" }`).

## 3. Logique portée (`src/utils/`, mêmes règles que SmartClinic)

| Module Doctor | Source SmartClinic | Règles reprises |
|---|---|---|
| `searchNormalization.js` | `lib/search-normalization.ts` | `œ→oe`, `æ→ae`, `µ→u`, ponctuation supprimée ; **recherche multi-termes multi-champs** (un terme ne traverse jamais une frontière de champ) ; **score médicament** marque-d'abord (0→5) |
| `vitals.js` | `lib/vitals.ts` | Bandes adultes pulse/temp/SpO₂/resp/glycémie/TA + bande IMC — **inchangées**, remappées sur les champs Doctor (`temperature_c`, `fc_bpm`…) ; interprétation uniquement si adulte vérifié, sinon `none` (≠ normal) ; validation TA/douleur… |
| `agendaSlots.js` | `clinic-hours.ts` + `agenda-slots.ts` + `agenda-free-runs.ts` + `doctor-absence.ts` | Horaires cabinet (lun–ven 8–17, sam 9–12, dim fermé) ; créneaux générés déterministes `g~date~HHMM~médecin` en intersection cabinet ∩ médecin − congés ; **plages libres résumées** (≥3 créneaux, écart ≤30 min, jamais par-dessus un réservé/trou) ; RDV hors grille conservés visibles |
| `invoicing.js` | `lib/invoicing.ts` (+ audit revenus individuels) | Payé borné `[0, total]` ; reste = total − payé ; statut détaillé `payee/partielle/en_attente/en_retard` (en retard **seulement** sur échéance dépassée) ; **revenu individuel** : l'encaissement revient au médecin de la facture, aucun transfert au remplaçant |
| `expenses.js` | `lib/expenses.ts` | Dinars **entiers** 1…100 000 000 ; libellé ≤120, note ≤500 ; date valide jamais future ; répartition sur médecins actifs **distincts**, somme des parts **= total** ; parts égales avec les dinars restants aux premières lignes |
| `frequent.js` | `frequent-reasons.ts` + `frequent-diagnoses.ts` | Comptage **réel** par médecin sur consultations terminées uniquement (une fois par consultation, casse/espaces ignorés, `share`) — remplace les `nombre_utilisations` fabriqués |

## 4. Branchements dans l'API mock existante (rien de cassé)

Chaque branchement est **additif** : les réponses historiques gardent leur forme
(les consommateurs existants ne voient que des champs/résultats en plus).

- **Patients** (`handlers/patients.js`) : `q` devient multi-termes multi-champs
  (« prénom nom » dans n'importe quel ordre trouve le patient).
- **Médicaments** (`handlers/medicaments.js`) : classement par `medicineSearchScore`
  quand `q` est présent (avant : simple `includes` + tri alphabétique qui écrasait tout).
- **Diagnostics** (`handlers/divers.js`) : `GET /diagnostics/search?q=` fusionne les
  résultats Doctor + SmartClinic **y compris les synonymes** (« HTA » trouve
  « Hypertension essentielle »), dédoublonnés par libellé normalisé, pagination inchangée.
- **Motifs** (`handlers/divers.js`) : `GET /motifs?q=` fait la même fusion ;
  sans `q`, réponse Doctor historique identique.
- **Bilans** (`handlers/bilans.js`) : `GET /bilans/catalogue-analyses` ajoute les
  ~301 extras SmartClinic (avec `categorie`, `jeune_a_confirmer`, `origine`).
- **Allergies** (`handlers/antecedents.js`) : le vérificateur d'allergie/médicament
  gagne une branche « catalogue » via `allergenNamesMatch` — libellé identique ou
  synonyme explicite seulement (**pénicilline ≠ amoxicilline** : aucune réactivité
  croisée déduite, règle SmartClinic conservée).
- **Constantes** (`handlers/constantes.js`) : `GET /constantes/stats/:id` ajoute
  `derniere_interpretation` (vitals adulte si le patient a ≥18 ans à la mesure).
- **Factures** (`handlers/facturationDb.js`) : `toFactureApi` ajoute `statut_detail`
  (`en_retard`…) en plus du `statut` historique inchangé.

### Nouveaux endpoints (`handlers/smartclinic.js`, enregistrés en dernier)

| Endpoint | Rôle |
|---|---|
| `GET /api/v1/catalogues/clinique?type=&q=` | Catalogue SmartClinic complet (2 056) + source |
| `GET /api/v1/catalogues/motifs` / `…/diagnostics` | Vues Doctor-format des motifs/diagnostics importés |
| `GET /api/v1/catalogues/allergenes?q=&categorie=&groupe=&format=csv` | Les 168 allergènes filtrés + export CSV (comme SmartClinic) |
| `GET /api/v1/agenda/creneaux?date=&medecin_id=` | Créneaux générés annotés (libre/réservé), RDV hors grille conservés, `plages_libres`, horaires du jour — mêmes règles de décalage de dates que `/agenda/jour` |
| `PATCH /api/v1/attente/:id {statut}` | File de salle d'attente : `en_attente → appele → en_consultation → termine/annule` |
| `GET /api/v1/facturation/resume` | Totaux cabinet + **par médecin** : facturé, encaissé, reste, charges de dépenses ventilées |
| `GET|POST /api/v1/facturation/depenses` | Lecture + création **validée** (400 `{details}` si la répartition est fausse ; l'`ApiError` front expose `details`) |
| `GET /api/v1/medecins/:id/frequences` | Motifs/diagnostics fréquents réels du médecin |

## 5. Nouveaux écrans (les écrans SmartClinic absents du Doctor)

Le mock Doctor savait déjà servir agenda/attente/facturation — mais **aucun écran**
ne les exposait. Ajoutés avec les composants UI existants (`StatCard`, `Tabs`,
`Modal`, `Select`, `Button`, `Checkbox`…) et le routeur maison (`navigation.js`) :

- **Agenda** (`/agenda`, `src/features/agenda/AgendaPage.jsx`) : vue jour par médecin,
  filtres date/médecin, plages libres résumées cliquables, réservation sur créneau
  libre (recherche patient + horaire), actions RDV (arrivée/absent/annuler) et
  démarrage de consultation.
- **Salle d'attente** (`/salle-attente`, `SalleAttentePage.jsx`) : file triée
  (urgence d'abord), appeler → consultation, inscription sans rendez-vous.
- **Finances** (`/finances`, `src/features/finances/FinancesPage.jsx`) : cartes
  (facturé/encaissé/reste/dépenses), onglets Factures (avec `statut_detail`),
  Dépenses (journal + création avec **répartition égale** et validation live —
  la même fonction `expenseErrors` que le mock), Par médecin (revenus individuels
  − charges ventilées).
- Permissions : Agenda/Salle = `agenda.voir`, Finances = `compta.voir_perso`
  (présents chez médecins et assistants du mock ; propriétaire = `*`).

Services front ajoutés/étendus : `agendaApi` (jour, créneaux, RDV, attente),
`facturationApi` (résumé, dépenses, factures), `motifsApi` (recherche motifs,
catalogues), `listesConsultationApi.getFrequencesMedecin`.

## 6. Ce qui n'a volontairement pas été porté

- **L'orchestration d'UI des reducers** (état navigation/dialogs de SmartClinic) :
  le Doctor a déjà son routeur/sidebar ; seul l'état *données* avait un équivalent mock.
- **Traitements chroniques** (`ChronicTreatmentWindow`, 1 282 l. + modèle événementiel) :
  le Doctor expose déjà `/ordonnances-chroniques/*` ; porter l'écran événementiel
  (started/renewed/stopped par ligne) est le prochain chantier logique — les types
  SmartClinic (`ChronicEvent`, `runningOf`) sont documentés ici pour référence.
- **Extraction PDF de résultats de biologie** (SmartClinic lit un PDF via pdfjs,
  fichier non conservé) : dépendance lourde, à brancher sur l'upload bilans existant.
- **`LearningPanel`/statistiques de session SmartClinic** : le cœur (comptages
  fréquents) est porté et exposé en API ; l'écran de profil riche reste à faire.
- **Annonce vocale de salle d'attente** (`lib/speech.ts`), **images d'en-tête
  d'ordonnance** (le Doctor a déjà ses thèmes d'impression), **photos de médecins** :
  cosmétique/session, sans logique backend.

## 7. Vérification

```bash
npm test        # 14 groupes : utils portés + dispatch réel des handlers mock
npm run lint    # 0 erreur (19 warnings préexistants inchangés)
npm run build   # ✓ (chunk > 6 Mo : les catalogues importés s'ajoutent
                #    aux 9 595 médicaments déjà embarqués — warning seulement)
```

Comptes démo inchangés (mot de passe `password`) : `k.benali@cabinet.dz`
(propriétaire), médecins et assistants `@cabinet.dz` — voir le README.

## 8. Et un vrai serveur, ensuite ?

Le contrat est déjà prêt : `apiClient` cible `http://localhost:3001/api/v1/*`
enveloppe `{ success, data }`, et **toute la logique portée est sans framework**
(`src/utils/*` + JSON de catalogues) : un serveur réel peut la réutiliser telle
quelle derrière les routes existantes, puis retirer `installMockApi()` dans
`src/main.jsx` (commentaire prévu à cet effet dans le code d'origine).
