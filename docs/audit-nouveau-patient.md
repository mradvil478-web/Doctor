# Audit UI / UX — « Nouveau patient »

**Écran audité :** modale de création de dossier patient (`PatientFormModal`, mode `create`)
**Déclencheur :** bouton « Nouveau patient » de la liste patients
**Date :** 26/12/2025 · **Portée :** structure, accessibilité, cohérence design system, efficacité de saisie, intégrité des données, mobile

---

## 1. Verdict

| Dimension | Note | Résumé |
|---|---|---|
| Accessibilité (WCAG 2.2 AA) | **2 / 10** | 9 contrôles sur 18 sans nom accessible, 0 `aria-invalid`, 0 `aria-describedby`, aucun focus visible sur 2 composants, pas de piège de focus |
| Cohérence design system | **4 / 10** | 3 styles de labels, 2 hauteurs de champs, rayon qui change au focus |
| Efficacité de saisie | **3 / 10** | date de naissance ≈ 744 clics pour un patient de 60 ans, 0 `autocomplete`, pas de raccourci |
| Prévention d'erreur / intégrité | **4 / 10** | aucune détection de doublon, sexe présélectionné, fermeture destructive |
| Hiérarchie & clarté | **6 / 10** | découpage en sections lisible, mais 6 sections pour 13 champs et la photo en tête |
| Mobile | **4 / 10** | 1 colonne correcte, mais champs texte à 34 px et clavier ouvert d'office |

**En une phrase :** la modale est propre visuellement et bien découpée, mais elle est **inutilisable au clavier et au lecteur d'écran**, lente pour la saisie d'une date de naissance, et elle perd la saisie en cours sur un clic à côté.

---

## 2. Méthode

1. Lecture statique de `PatientFormModal.jsx` (693 l.) et des composants `Modal`, `DatePicker`, `Select`, `PhotoUpload`, `Toast`, plus `mock/handlers/patients.js` et `PatientsPage.jsx`.
2. **Instrumentation du DOM réel** : la modale a été montée dans un DOM navigateur (JSDOM, build de développement) puis interrogée — décompte des contrôles, noms accessibles, attributs ARIA, hauteurs effectives, grille mobile.
3. **Contrastes calculés** selon la formule WCAG 2.x à partir des tokens de `src/index.css`.
4. Aucune capture d'écran (pas de navigateur headless disponible dans l'environnement) : les mesures visuelles sont déduites des styles calculés et des tokens.

Chiffres mesurés sur le rendu réel, pas estimés :

```
contrôles               : 18
sans nom accessible      : 9   (les 8 inputs + le textarea)
labels                   : 13
label[for]               : 0
required / aria-required : 1   (seul le DatePicker)
aria-invalid             : 0
aria-describedby         : 0
autocomplete             : 0
aria-pressed (sexe)      : 0
dialog aria-modal        : true   aria-label="Nouveau patient"   aria-labelledby: false
focus initial            : input « Nom » (autoFocus)
```

---

## 3. Constats bloquants (S0)

### NP-01 · Aucun champ n'a de nom accessible — **WCAG 1.3.1 / 3.3.2 / 4.1.2**

`PatientField` (`PatientFormModal.jsx:217-259`) rend un `<label>` **sans `htmlFor`**, et les champs n'ont **ni `id` ni `aria-label`** :

```jsx
<label style={fieldLabelStyle}>…</label>   {/* pas de htmlFor */}
<input … placeholder="Benali" />          {/* pas de id   */}
```

Mesuré : **13 `<label>`, 0 `label[for]`, 9 contrôles sur 18 sans nom accessible.**
Conséquence : VoiceOver / NVDA annoncent « zone de texte, vide » — un utilisateur non-voyant ne peut pas remplir le dossier. Le clic sur le libellé ne place pas non plus le curseur (perte de cible pour tous).

**Correctif :** générer un `id` stable (`useId`), le passer à `<label htmlFor>` et au champ ; au minimum `aria-label` sur chaque champ. Idem dans `Select` et `DatePicker`, dont le `<label>` n'est pas associé au trigger.

### NP-02 · Focus invisible sur la date et les listes déroulantes — **WCAG 2.4.7 / 2.4.11**

`Select.jsx:53` et `DatePicker.jsx:161` :

```css
.ds-trigger:focus { outline: none !important; box-shadow: none !important;
                    border-color: var(--color-border) !important; }
```

Le focus est **activement supprimé** (avec `!important`, donc non contournable). Un utilisateur clavier ne voit pas où il est sur 2 des 13 champs.

Et pour les champs texte, l'indicateur existe mais mesure **1.34:1** (`--shadow-focus: 0 0 0 3px #06838f38` composé sur blanc = `#c8e4e6`), très en dessous du 3:1 exigé : en pratique, le focus est quasi invisible partout dans le formulaire.

**Correctif :** un seul langage de focus — `outline: 2px solid var(--color-primary); outline-offset: 2px` (déjà la règle globale `index.css:659`) ; supprimer les `!important` des triggers. Voir aussi NP-12.

### NP-03 · Fermeture destructive et piège de focus absent

- `Modal` ferme sur `Échap` et sur clic hors panneau (`closeOnBackdrop`/`closeOnEscape` par défaut), et `PatientFormModal` n'intercepte pas la fermeture (`handleClick`, l. 302).
- Avec 13 champs remplis, **un clic à côté = tout est perdu, sans confirmation.** Le seul garde-fou (`disableClose`) protège l'enregistrement en cours, pas la saisie.
- Le dialogue a `role="dialog"` + `aria-modal="true"` mais **aucun piège de focus** : `Tab` depuis le dernier bouton repart dans la page derrière la modale ; à la fermeture, le focus n'est pas rendu au bouton d'origine.

**Correctif :** `ConfirmDialog` existe déjà dans le repo (`components/ui/ConfirmDialog.jsx`) — l'utiliser si `dirty` ; implémenter `focus trap` + focus initial sur le titre + restitution du focus.

---

## 4. Constats majeurs (S1)

| ID | Constat | Preuve |
|---|---|---|
| **NP-04** | **Date de naissance impraticable.** Aucun champ de saisie manuelle (`<input>` absent du composant), aucune navigation par année/mois : seuls ‹ › changement de **mois**, ou `PageUp`/`PageDown` (mois). Le calendrier s'ouvre sur l'année courante quand le champ est vide. Pour un patient né en 1965 → **≈ 744 clics**. C'est le champ clé d'un dossier patient. | `DatePicker.jsx:454` (`viewYear` init = année courante), `:584` |
| **NP-05** | **Erreurs seulement après soumission**, non associées : aucun `aria-invalid`, aucun `aria-describedby`, aucun `role="alert"` sur les messages ; le focus **ne va pas** au premier champ en erreur ; un toast « Formulaire incomplet » double l'information sans la localiser. Après échec, rien ne dit combien de champs corriger. | Mesures DOM : `aria-invalid 0`, `aria-describedby 0` ; `PatientFormModal.jsx:320-333` |
| **NP-06** | **Sexe = « Masculin » par défaut**, silencieusement, et jamais validé. Deux boutons sans `aria-pressed` ni `radiogroup` : l'état n'est exposé qu'en couleur. Risque de données fausses sur une saisie rapide. | `EMPTY_PATIENT_FORM.sexe = "M"` (l. 37) ; mesure `aria-pressed=null` |
| **NP-07** | **Obligatoire non exposé** : 4 champs obligatoires à l'écran (nom, prénom, date, sexe) mais **1 seul `aria-required`** dans tout le formulaire ; l'astérisque n'a pas d'équivalent textuel et aucune légende « * champs obligatoires » n'apparaît. | mesure `required/aria-required : 1` |
| **NP-08** | **Aucune détection de doublon.** Rien ne vérifie nom + prénom + date de naissance (ni téléphone) avant création ; l'API mock accepte tout. Dans un cabinet, deux dossiers pour un même patient = antécédents et historique séparés. | `mock/handlers/patients.js:71` (POST sans contrôle) |
| **NP-09** | **Aucun `autocomplete`** (0 attribut) alors que les navigateurs savent remplir nom, prénom, email, téléphone, adresse — gain de temps direct à l'accueil. | mesure `autocomplete : 0` |

---

## 5. Constats moyens (S2) — cohérence du design system

### NP-10 · Deux hauteurs de champs dans la même rangée

| Composant | Desktop | Mobile |
|---|---|---|
| `input` / `textarea` (styles inline `fieldInputStyle`) | **34 px** (`--btn-h-md`) | **34 px** |
| `Select` | 40 px | 44 px (`--touch-target`) |
| `DatePicker` | 40 px | 44 px |

Mesuré sur le DOM : `input → height: var(--btn-h-md)`, `combobox → height: 40px` (desktop) / `var(--touch-target)` (mobile).
Conséquence : « Date de naissance » (40 px) à côté de « Sexe » (34 px), « Situation familiale » (40 px) à côté de « Profession » (34 px) → **rangées désalignées de 6 px**, et sur mobile les champs texte restent à 34 px sous la cible tactile de 44 px.

### NP-11 · Trois styles de libellés dans un même écran

| Source | Taille | Couleur | Marge | Interlettre |
|---|---|---|---|---|
| `PatientField` (champs texte) | 10.5 px (`--text-xs`) | faint `#5b7380` | 5 px | 0.06em |
| `Select` | 11.5 px (`--text-sm`) | muted `#566f7d` | 4 px | 0.05em |
| `DatePicker` | 11.5 px (`--text-sm`) | muted `#566f7d` | 4 px | 0.05em |

Deux gris, deux tailles, deux interlignes : invisible à la lecture rapide, mais c'est exactement ce qui donne l'impression « pas fini » sur une grille dense.

### NP-12 · Le rayon des champs change quand ils prennent le focus

`index.css:659` applique `border-radius: var(--radius-sm)` à **tout** élément `:focus-visible`, alors que les champs sont en `--radius-md` → passage **8 px → 6 px** au focus : le champ « saute » de forme. C'est la même famille de bug que celui corrigé sur la page de connexion.

### NP-13 · La limite des champs est quasi invisible

Bordure `#dbe3e9` sur fond blanc = **1.30:1** (3:1 exigés pour les limites de composants, WCAG 1.4.11). Dans une modale blanche avec 13 champs blancs, on ne distingue les zones de saisie que par leur bordure : elle doit être plus franche.

### NP-14 · Six sections pour treize champs, et la photo en premier

Ordre actuel : Photo → Identité → Coordonnées → **Informations médicales (1 seul champ : groupe sanguin)** → Contact d'urgence → Notes.
- La section la plus lourde visuellement (photo) précède l'identité : la tâche principale (nom, prénom, date) commence au tiers de l'écran.
- « Informations médicales » n'a qu'un champ → section de confort, à fusionner avec l'identité (ou à compléter avec allergies/antécédents si l'intention est médicale).
- Le groupe sanguin est optionnel mais présenté comme une section majeure.

### NP-15 · Noms accessibles des composants riches

Les deux `Select` exposent comme nom **« — »** (le placeholder), le `DatePicker` « **jj/mm/aaaa** » : impossibles à distinguer hors contexte visuel. `Select.jsx:287` ne met `aria-label` que si `label` est absent — or `label` est fourni, sans liaison.

### NP-16 · Après création, le dossier créé est jeté

`PatientsPage.jsx:188` : `handleSaved2 = (valeur) => { refetch(); }` — l'objet patient renvoyé par l'API n'est pas utilisé. Le toast dit « X a été ajouté. » sans **numéro de dossier** ni action « Ouvrir le dossier ». L'utilisateur doit rechercher le patient qu'il vient de créer.

### NP-17 · Mobile : clavier ouvert d'office, rien de sauvegardé

`autoFocus` sur « Nom » à l'ouverture : sur téléphone, le clavier recouvre l'en-tête dès l'arrivée. Aucune persistance de brouillon, donc une fermeture accidentelle (appel entrant) efface tout.

### NP-18 · Données manquantes à la création

Le POST force `organisme_assurance: "non_assure"` et n'assigne ni `medecin_traitant_id` ni assurance : le dossier est créé « orphelin » côté praticien. À trancher : soit on demande (médecin traitant + assurance), soit on assigne par défaut le praticien connecté.

---

## 6. Constats mineurs (S3)

| ID | Constat | Détail |
|---|---|---|
| NP-19 | Messages d'erreur faibles | « Numéro de téléphone trop court. » ne dit pas le format attendu (ex. `0555 12 34 56`, 10 chiffres) ; la validation compte les caractères restants après suppression de `[\s.\-+]`, donc `abc12345` passe |
| NP-20 | Placeholders | `Benali` / `Karim` (noms réels) ; « Rue, ville, wilaya » sur **un seul** champ alors que 3 informations sont demandées |
| NP-21 | Libellés | « — » comme placeholder (préférer « Non renseigné ») ; « Email » / « E-mail » ; notes « administratives » avec placeholder « Informations complémentaires… » |
| NP-22 | Date max en UTC | `max={new Date().toISOString().slice(0,10)}` peut décaler d'un jour selon le fuseau |
| NP-23 | Typo minuscule | Libellés 10.5 px majuscules + erreurs 10.5 px : lisibilité limite, surtout sur mobile |
| NP-24 | Code | paramètre `valeur` inutilisé dans `handleSaved2` (warning ESLint préexistant) |
| NP-25 | Raccourcis | pas de `Entrée` depuis un champ (le formulaire est bien un `<form>`, donc OK), pas de `Ctrl/⌘+Entrée`, pas de légende « * = obligatoire » |

---

## 7. Inventaire des champs

| # | Champ | Obligatoire | Type | `autocomplete` | Validation | A11y |
|---|---|---|---|---|---|---|
| 1 | Photo | non | upload | — | taille/format via toast | `role="button"` + `tabIndex` ✔, nom accessible ✔ |
| 2 | Nom | **oui** | text | ✗ | non vide | **sans nom accessible** |
| 3 | Prénom | **oui** | text | ✗ | non vide | **sans nom accessible** |
| 4 | Date de naissance | **oui** | calendrier | ✗ | non vide, non future, format | `aria-required` ✔, nom = « jj/mm/aaaa » ✗, focus invisible ✗ |
| 5 | Sexe | **oui** (implicite) | 2 boutons | — | **aucune** | pas de `radiogroup`/`aria-pressed` ✗, défaut « M » ✗ |
| 6 | Téléphone | non | tel | ✗ | ≥ 8 caractères | **sans nom accessible** |
| 7 | Email | non | email | ✗ | regex | **sans nom accessible** |
| 8 | Adresse | non | text | ✗ | — | **sans nom accessible** |
| 9 | Profession | non | text | ✗ | — | **sans nom accessible** |
| 10 | Situation familiale | non | Select | ✗ | — | nom = « — » ✗, focus invisible ✗ |
| 11 | Groupe sanguin + rhésus | non | Select | ✗ | — | nom = « — » ✗, focus invisible ✗ |
| 12 | Nom du contact | non | text | ✗ | — | **sans nom accessible** |
| 13 | Téléphone du contact | non | tel | ✗ | — | **sans nom accessible** |
| 14 | Notes | non | textarea | — | — | **sans nom accessible** |

**4 champs obligatoires / 14 :** la proportion d'optionnels est saine (rapide à créer), mais rien ne le dit à l'utilisateur.

---

## 8. Ce qui fonctionne déjà (à ne pas casser)

- En-tête de modale : icône + titre « Nouveau patient » + sous-titre « Créer un nouveau dossier patient », `aria-label` explicite.
- Pied de modale collant, bouton principal en état `loading` avec `loadingLabel="Enregistrement…"` et fermeture verrouillée pendant l'envoi.
- Découpage en sections avec filets — la logique de regroupement est bonne, c'est la pondération qui est à revoir.
- `showAge` sur la date de naissance : âge calculé affiché, très utile au comptoir.
- Photo avec repli sur initiales, et copie qui explique où la photo apparaît.
- Gestion des valeurs historiques : groupe/rhésus joints puis séparés, situation familiale libre conservée (aucune donnée perdue en édition).
- Chargement à la demande du référentiel : la modale ne dépend pas des 4,9 Mo de médicaments.
- Grille 1 colonne sur mobile, modale plein écran, `--touch-target` sur les boutons de la modale.
- Formulaire en `<form onSubmit>` : `Entrée` soumet, comportement natif respecté.

---

## 9. Plan de correction proposé (3 lots)

### Lot 1 — Accessibilité & sécurité des données (≈ 2–3 h, 1 fichier + 2 composants)

1. `useId` + `htmlFor`/`id` dans `PatientField` ; `aria-describedby` vers le message d'erreur ; `aria-invalid` ; `aria-required` sur les 4 obligatoires.
2. `aria-labelledby` sur `Select` et `DatePicker` (lier le `<label>` au trigger).
3. Supprimer `outline: none !important` des triggers ; focus = contour 2 px ; retirer `border-radius` de la règle `:focus-visible` globale.
4. Sexe : `role="radiogroup"` + `aria-checked`, **aucun défaut**, validation « Le sexe est requis ».
5. `ConfirmDialog` si le formulaire est modifié (Échap, clic hors panneau, ✕) + focus trap + restitution du focus.
6. `autocomplete="family-name|given-name|bday|tel|email|street-address|organization"`.

**Critère d'acceptation :** 0 contrôle sans nom accessible ; navigation clavier complète avec focus visible sur les 14 champs ; `Tab` ne sort pas de la modale ; fermeture avec saisie → confirmation.

### Lot 2 — Design system & efficacité de saisie (≈ 3–4 h)

1. Une seule classe `.form-field` (hauteur 40 px desktop / 44 px mobile, bordure 1.5 px `#c3d2da` ≥ 3:1), utilisée par inputs **et** par `Select`/`DatePicker` → fin des rangées désalignées.
2. Un seul style de libellé (12 px, 600, `--color-text-muted`, tracking 0.04em) pour les trois composants.
3. `DatePicker` : **champ texte `jj/mm/aaaa` saisissable** avec masque + calendrier en renfort, et sélecteur mois/année dans l'en-tête (fin des 744 clics).
4. Validation au `blur` (pas seulement au submit) + résumé « 3 champs à corriger » + focus sur le premier champ invalide.
5. Déduplication : recherche `nom + prénom + date de naissance` (debounce 400 ms) → bandeau « Un dossier similaire existe : DOS-2024-00012 — Ouvrir / Continuer quand même ».

**Critère d'acceptation :** création d'un patient de 60 ans en ≤ 8 interactions sans souris ; hauteurs alignées au pixel sur toutes les rangées ; aucune création de doublon sans confirmation explicite.

### Lot 3 — Flux & finitions (≈ 2 h)

1. Réorganisation : Identité d'abord, photo en avatar compact dans l'en-tête de section, groupe sanguin fusionné avec l'identité, « Informations médicales » supprimée si elle reste mono-champ.
2. Après enregistrement : toast avec **numéro de dossier** + action « Ouvrir le dossier » (`handleSaved2` doit utiliser l'objet renvoyé).
3. Légende « * Champs obligatoires » sous le titre ; placeholders neutres ; message téléphone avec format attendu.
4. `max` de date calculé en heure locale ; `autoFocus` seulement en desktop ; brouillon en `sessionStorage`.

---

## 10. Cibles mesurables après correction

| Indicateur | Aujourd'hui | Cible |
|---|---|---|
| Contrôles sans nom accessible | 9 / 18 | **0** |
| `label[for]` | 0 / 13 | **13 / 13** |
| Champs avec `aria-invalid`/`aria-describedby` dynamiques | 0 | **tous** |
| Focus visible | 11/13 (à 1.34:1) + 2 invisibles | **13/13 à ≥ 3:1** |
| Hauteurs de champs distinctes dans une rangée | 2 (34 / 40 px) | **1** |
| Styles de libellés | 3 | **1** |
| Interactions pour une date de naissance de 1965 | ≈ 744 | **≤ 4** |
| Confirmation avant perte de saisie | non | **oui** |
| Détection de doublon | non | **oui** |

---

## 11. Résultats après correction (mesurés sur le rendu réel)

Les trois lots ont été appliqués. Mesures refaites avec le même protocole (montage de la modale dans un DOM navigateur, build de développement) :

| Indicateur | Avant | Après |
|---|---|---|
| Contrôles sans nom accessible | 9 / 18 | **0 / 18** |
| `label[for]` | 0 / 13 | **12 / 12** |
| `aria-required` | 1 | **6** |
| `autocomplete` | 0 | **9** |
| `aria-invalid` après soumission invalide | 0 | **4** (les 4 champs obligatoires) |
| État du sexe exposé | aucun | **`radiogroup` + `aria-checked`**, aucun défaut |
| Focus visible (date, listes) | supprimé (`!important`) | **contour 2 px** ; anneau global passé de 1,34:1 à un double anneau blanc + `#057a86` |
| Bordure de champ | 1,30:1 | **3,24:1** (`--color-field-border: #849199`) |
| Hauteurs dans une rangée | 34 / 40 / 44 px | **une seule** (`--field-h` 40 px, 44 px mobile) |
| Styles de libellés | 3 | **1** (`.field-label`) |
| Rayon au focus | 8 → 6 px | **stable** |
| Interactions pour une date de 1965 | ≈ 744 | **1** (saisie `12/04/1965`) ou **4** (calendrier → année) |
| Piège de focus / restitution | absent | **`Tab` et `Shift+Tab` bouclent**, focus rendu au déclencheur |
| Fermeture avec saisie en cours | perte silencieuse | **« Abandonner la saisie ? »** |
| Doublons | aucun contrôle | **recherche nom + prénom + date**, bannière + case d'acceptation obligatoire |
| Après création | patient ignoré | **toast avec n° de dossier + action « Ouvrir le dossier »** |
| Brouillon | aucun | **restauré** (`sessionStorage`), purgé après enregistrement ou abandon |

Vérifications automatisées passées : `npm run build` (CSS 69,5 kB, JS 1 094,87 kB + référentiel à la demande), `npx eslint src` (0 erreur, 18 avertissements préexistants), parcours complet connexion → liste patients → modale (0 erreur runtime, 0 champ sans nom), et scénarios de la modale (validation, doublon, garde-fou, enregistrement).

Reste hors périmètre de cette passe (voir §4, NP-18) : médecin traitant et organisme d'assurance ne sont toujours pas demandés à la création ; le serveur mock continue d'accepter toute charge utile.

---

## 12. Retrait demandé après la passe

Deux éléments ont été retirés du formulaire à la demande du produit :

- le champ **Profession** ;
- la section **Contact d'urgence** en entier (titre, sous-titre « Facultatif — une personne à joindre en cas de besoin », *Nom du contact* et *Téléphone du contact*).

Le formulaire compte désormais **9 champs** — Nom, Prénom, Date de naissance, Sexe, Groupe sanguin, Situation familiale, Téléphone, Email, Adresse, Notes (plus la photo) — répartis en 3 sections : Identité / Coordonnées / Notes administratives.

Aucune donnée n'est perdue : `profession`, `contact_urgence_nom` et `contact_urgence_telephone` restent dans le modèle et dans le dossier patient (qui les affiche toujours) ; l'enregistrement utilisant `PATCH`, les valeurs existantes ne sont ni envoyées ni écrasées. Le retrait est en outre répercuté dans l'état initial, le mapping patient → formulaire, les règles de validation, l'ordre de focus et la charge utile.

## 13. Second retrait demandé

- Champ **Groupe sanguin** retiré, ainsi que son texte d'aide « Facultatif — utile en urgence. »
- Champ **Situation familiale** retiré (et le placeholder « Non renseigné » avec lui).

Le formulaire compte désormais **7 champs de saisie + le sexe (boutons radio) + la photo** :
Nom, Prénom, Date de naissance, Sexe, Téléphone, Email, Adresse, Notes.

Comme au §12, rien n'est perdu côté données : `groupe_sanguin`, `rhesus` et `situation_familiale` restent dans le modèle et dans le dossier patient ; ils ne sont plus envoyés (PATCH), donc les valeurs existantes sont conservées. Les listes d'options dédiées, le séparateur groupe/rhésus et leurs imports ont été supprimés du composant, et `Select` n'y est plus utilisé.

---

## 14. Ligne d'identité du patient (« Homme · 3 semaines 5 jours · Nouveau-né »)

La même phrase était reconstruite à la main dans **cinq** endroits (liste des patients, aperçu, en-tête du dossier ×2, bandeau de consultation), avec trois défauts :

| Défaut | Avant | Après |
|---|---|---|
| Terme adulte pour un nouveau-né | « **Homme** · 3 semaines 5 jours » pour 26 jours | « **Garçon** · Nouveau-né · 26 j » ; « Fille / Garçon » avant 18 ans, « Femme / Homme » ensuite |
| Redondance | « 3 semaines 5 jours **· Nouveau-né** » dit deux fois la même chose | La catégorie et l'âge précis sont combinés : « Nouveau-né · 26 j », « Nourrisson · 7 mois », « Mineur · 12 ans et 2 mois », « Homme · 34 ans », « Femme · Senior · 72 ans » |
| Accord et lisibilité | « né le » pour une fille ; « 3 semaines 5 jours » sans conjonction | « née le » / « né le » / « naissance le » selon le sexe ; « 3 semaines **et** 5 jours », « 1 an **et** 2 mois » |

Une seule fonction fait désormais foi : `decrireIdentitePatient(patient)` dans `src/utils/age.js`, qui renvoie `resume` (puce compacte) et `detail` (infobulle : « Garçon · 3 semaines et 5 jours · né le 30/11/2026 »). Cas couverts : né aujourd'hui (« Fille · Née aujourd'hui »), date future (« À naître », sans sexe), sexe inconnu (segment omis), moins de 28 jours comptés en jours, mineurs avec les mois.

`formatAge` renvoie maintenant « Aujourd'hui » au lieu de « Né aujourd'hui » (l'âge ne connaît pas le sexe) et `formatNaissance(texte, sexe)` gère l'accord.

---

## 15. Onglet « Tâches à faire » dans la liste des patients

La page Patients n'avait qu'un onglet (« Tous ») dont l'identifiant actif était **codé en dur** (`activeId="tous"`), donc aucune place pour un second filtre. La barre compte désormais deux onglets, dans cet ordre : **Tous** puis **Tâches à faire**, avec un compteur réel sur chacun.

| Avant | Après |
|---|---|
| `<Tabs tabs={[{ id: "tous" }]} activeId="tous" onChange={() => setPage(1)}>` | état `onglet`, second onglet `taches`, compteurs 12 et 9, `onChange` remet les deux paginations à la page 1 |
| Une seule liste, sans notion de travail en attente | Une seconde liste : les patients qui ont quelque chose à faire, groupés par priorité, avec le détail en infobulle |

Les tâches ne sont pas une saisie : elles sont **calculées** à partir des données du cabinet, ce qui évite un écran de plus à maintenir.

| Tâche | Règle | Sévérité |
|---|---|---|
| Rendez-vous à clôturer | rendez-vous au statut `planifie` dont la date est passée (pointage oublié) | haute |
| Facture à encaisser | facture ni payée, ni annulée, ni brouillon, avec un reste dû (`reste_du > 0`) | haute |
| Coordonnées à compléter | ni téléphone ni email : patient injoignable | moyenne |
| Rendez-vous à venir | prochain rendez-vous planifié, avec date et heure | basse |

Chaîne ajoutée : `src/mock/tachesPatients.js` (calcul + tri haute → basse, puis nombre de tâches, puis nom) → route `GET /api/v1/patients/taches`, déclarée **avant** `GET /api/v1/patients/:id` pour ne pas être capturée par le paramètre → `getTachesPatients()` dans `services/patientsApi.js` → onglet.

Côté interface :

- les tâches d'un patient s'affichent en puces sous sa ligne (2 sur ordinateur, 1 sur mobile, les autres résumées en « +N »), chacune avec une infobulle qui donne le détail : « 1 rendez-vous passé non clôturé — le plus ancien le 25/12/2026 », « 2 factures en attente · 4 500 DA à encaisser » ;
- les données sont préchargées à l'ouverture de la page, donc le compteur de l'onglet est juste tout de suite (pas de « 0 » trompeur) ;
- le tableau garde ses colonnes, son tri et son aperçu au clic ; la pagination de l'onglet Tâches est indépendante (`pageTaches`) et la recherche agit aussi sur cette liste ;
- état vide explicite : « Aucune tâche en attente — tout est à jour. »

Vérifié en JSDOM sur le bundle complet : onglets `Tous 12` / `Tâches à faire 9`, bascule (9 lignes, puces et infobulles présentes), filtre « Bouzidi » (1 ligne), retour à Tous (10 lignes, aucune puce), aperçu patient ouvert depuis l'onglet Tâches, modale « Nouveau patient » intacte (8 champs), zéro erreur console. Build `index-3WbMsTG4.js`, `eslint` 0 erreur / 18 avertissements.

---

## 16. Onglet « Chirurgies » dans la liste des patients

Troisième onglet, à la suite de **Tous** et **Tâches à faire** : **Chirurgies** (compteur réel, ici **10**). Il répond à une question que l'application ne savait pas poser : *quels patients ont été opérés, de quoi, par qui, et qui a une intervention programmée ?*

### Les données manquaient

Aucun module de chirurgie n'existait : ni table d'interventions, ni route, ni écran. Seuls deux antécédents `type_antecedent: "chirurgical"` et une consultation pré-opératoire traînaient dans les données, et le dossier d'audit mentionnait un module `chirurgie` fantôme. Une liste construite sur ces restes aurait affiché deux patients.

Un jeu de données dédié a donc été créé : `src/data/mock/chirurgies.js`, **12 interventions** sur **11 patients** existants (10 actifs + 1 archivé, exclu de l'onglet). Le cabinet ne pratique pas la chirurgie : il assure le suivi péri-opératoire, donc chaque ligne décrit une intervention subie ou programmée ailleurs, avec chirurgien et établissement.

| Champ | Exemple |
|---|---|
| Acte | Gastrectomie totale · Thyroïdectomie totale · Cholécystectomie coelioscopique · Phacoémulsification · Césarienne · Ostéosynthèse du col fémoral |
| Type / voie | `programmee` / `urgente`, coelioscopie, laparotomie, cervicotomie, ambulatoire, rachianesthésie |
| Statut | `planifiee` (4), `realisee` (7), `annulee` (1) |
| Détails | date et heure, durée, chirurgien, établissement, classification ASA, suites (simples / compliquées), notes, motif d'annulation |

Les lignes sont cohérentes avec les données déjà présentes : infection du site opératoire à J+15 après thyroïdectomie (pat-003), gastrectomie totale ASA IV programmée (pat-005), cholécystectomie dont le bilan pré-opératoire est incomplet (pat-010). Comme l'agenda et la facturation, les dates sont ramenées autour d'aujourd'hui par `decalerDateHeure` dans `src/mock/chirurgiesDb.js` — les interventions « programmées » tombent donc réellement dans les semaines à venir.

### Le calcul et l'écran

`src/mock/chirurgiesPatients.js` regroupe par patient : interventions triées de la plus récente à la plus ancienne, `prochaine` (la plus proche encore programmée), `dernière` (la plus récente réalisée), compteurs (réalisées / programmées / annulées) et un `detail` prêt pour l'infobulle. Le tri place d'abord les patients avec une intervention programmée (la plus proche en tête), puis les plus récemment opérés, puis l'ordre alphabétique. La route `GET /api/v1/patients/chirurgies` est déclarée avant `GET /api/v1/patients/:id`, et `getChirurgiesPatients()` alimente l'onglet.

Le tableau change de colonnes avec l'onglet :

| Onglet | Colonnes |
|---|---|
| Tous | Patient / Statut / Téléphone / Naissance / Dossier créé |
| Tâches à faire | inchangé (puces de tâches sous le patient) |
| Chirurgies | **Patient / Intervention / Opérations / Statut** — sur mobile : Patient / Intervention |

- **Intervention** : l'acte retenu est la prochaine intervention programmée, sinon la dernière réalisée ; en dessous, date · heure · chirurgien · établissement ; les autres interventions sont résumées en « +N autres » avec la liste complète en infobulle.
- **Opérations** : nombre d'interventions (hors annulées) et ce qu'il en reste (« 1 à venir », « 2 réalisées »).
- **Statut** : pastille colorée — Programmée (primaire), Réalisée (succès), Annulée (neutre), et **Réalisée · suites compliquées** en rouge pour attirer l'œil ; « Réalisée · urgence » pour les gestes urgents. La ligne « N annulée(s) » apparaît sous la pastille quand c'est le cas.
- La recherche filtre aussi sur le nom de l'acte : « gastrectomie » ne laisse que le patient concerné. Pagination propre à l'onglet, même aperçu au clic, état vide dédié.
- Les trois cartes de statistiques (« Actifs / Mineurs / Inactifs — sur cette page ») décrivent désormais la liste réellement affichée et non plus seulement celle de l'onglet Tous.

### Vérifications

JSDOM sur le bundle complet, bureau puis mobile (390 px) :

- onglets `Tous 12` / `Tâches à faire 9` / `Chirurgies 10`, ordre conservé ;
- onglet Chirurgies : 10 lignes, colonnes Patient / Intervention / Opérations / Statut, pastilles `Réalisée`, `Programmée`, `Réalisée · urgence`, `Réalisée · suites compliquées` ;
- infobulles complètes (« Thyroïdectomie totale — 07/12/2026 · Dr Karim Belhadj (CHU Sétif — Bloc B) · Réalisée · ASA II · Suites compliquées … ») ;
- filtre « gastrectomie » → 1 ligne ; retour à Tous → 5 colonnes d'origine, 10 lignes ; onglet Tâches toujours à 9 lignes ;
- mobile : Chirurgies → colonnes Patient / Intervention, 10 lignes ; zéro erreur console.

Build `index-qekwEEAb.js`, `eslint` 0 erreur / 18 avertissements.

Suite possible, non faite ici : afficher les interventions dans le dossier patient (bloc « Interventions chirurgicales » à côté des antécédents), via `GET /api/v1/patients/:id/chirurgies`.

---

## 17. Nouvelles tâches : bilan biologique à récupérer, traitement à renouveler

L'onglet « Tâches à faire » ne connaissait que le secrétariat : rendez-vous à pointer, factures à encaisser, coordonnées à compléter. Il ne savait pas dire **« il faut récupérer le bilan biologique de M. X »** ni **« le traitement de Mme Y est à renouveler »**, alors que les données nécessaires existaient déjà (bilans biologiques et prescriptions).

### Deux nouvelles règles (et une troisième offerte par les données)

| Tâche | Règle | Sévérité |
|---|---|---|
| **Bilan à récupérer** | bilan au statut `prescrit` sans résultat depuis **2 jours ou plus** : relance du laboratoire | haute au-delà de 7 jours, moyenne ensuite |
| **Renouvellement** | ordonnance `active` dont l'échéance est **dépassée ou à moins de 14 jours** | haute si expirée, moyenne si elle arrive à échéance |
| **Bilan à valider** | bilan au statut `reçu`, en attente de validation médicale | moyenne |

Les détails sont explicites plutôt que techniques — c'est une infobulle lue au comptoir :

- « 1 bilan prescrit sans résultat — le plus ancien le 16/12/2026 (Cholestérol total, Triglycérides), prescrit il y a 10 jours. »
- « 1 bilan reçu en attente de validation — dernier reçu le 24/12/2026 (Glycémie à jeun, HbA1c), il y a 2 jours. »
- « Ordonnance du 23/11/2026 (Metformine, Acepral Cardio) expirée depuis 3 jours. »
- « Ordonnance du 02/12/2026 (Amlodipine, Atorvastatine) expire dans 6 jours. »

Les bilans sont lus dans `mockBilans` et les ordonnances dans `mockPrescriptions`, avec le même décalage de dates que le reste des données (`decalerDate`), pour que « il y a 10 jours » soit vrai à l'écran et non un artefact de jeu de données.

### Les ordonnances manquaient pour illustrer le renouvellement

Les 7 prescriptions existantes expiraient toutes à trois mois : aucune n'était renouvelable aujourd'hui. Quatre traitements de fond de 30 jours ont donc été ajoutés à `src/data/mock/ordonnances.js` (médicaments réels du référentiel : Amlodipine, Atorvastatine, Metformine, Acepral Cardio, Levothyrox, Biproten), avec des échéances qui tombent autour d'aujourd'hui — deux déjà expirées, deux dans les deux semaines.

### La liste met en avant ce qui compte

- Les tâches d'un patient sont désormais **triées par gravité**, et trois puces sont visibles par ligne sur ordinateur (une sur mobile) : le renouvellement ou le bilan urgent n'est plus caché derrière un « +2 ».
- Un **bandeau de synthèse** apparaît au-dessus du tableau : `Bilans à récupérer 4` · `Renouvellements 4` · `Bilans à valider 3` · `Factures 2` · `RDV à clôturer 3` · `RDV à venir 8`. Chaque pastille est un bouton : un clic filtre la liste sur ce type de tâche, un second clic retire le filtre (état `aria-pressed`, filtres remis à zéro au changement d'onglet, message vide dédié).

### Vérifications

JSDOM sur le bundle complet : bandeau `4 / 4 / 3 / 2 / 3 / 8`, filtre « Renouvellements » → 4 patients (Benali, Boudiaf, Bouzidi, Mansouri), filtre « Bilans à récupérer » → 4 patients, filtre « Factures » → 1 patient, désactivation → 9 patients, retour d'onglet → filtre bien réinitialisé, aucun message d'erreur. Les onglets Tous et Chirurgies sont inchangés (10 lignes chacun).

Build `index-CneCF1gP.js`, `eslint` 0 erreur / 18 avertissements.

---

## 18. Onglet actif dans l'URL

Les onglets de la page Patients étaient un état purement local : un rafraîchissement ramenait toujours sur « Tous », et un lien envoyé à un collègue ne pouvait pas pointer sur « Tâches à faire » ou « Chirurgies ».

Désormais l'onglet actif est encodé dans l'URL :

| Onglet | URL |
|---|---|
| Tous | `/patients` (aucun paramètre) |
| Tâches à faire | `/patients?onglet=taches` |
| Chirurgies | `/patients?onglet=chirurgies` |

- `lireOngletDepuisUrl()` valide la valeur contre la liste des onglets connus : `?onglet=nimportequoi` retombe sur « Tous » au lieu d'un écran vide.
- La synchronisation se fait par `history.replaceState` **en conservant l'état d'historique** : les changements d'écran restent dans l'historique, les clics d'onglets ne le polluent pas.
- Un écouteur `popstate` réaligne l'onglet sur l'URL (bouton retour, lien partagé).
- Le changement d'onglet est centralisé dans `changerOnglet` : bascule, remise à zéro des deux paginations et du filtre de tâches, et rejet des identifiants inconnus.

Un bug latent a dû être corrigé au passage : au montage, `AppShell` faisait `history.replaceState(…, window.location.pathname)`, ce qui **effaçait la query string** et donc tout lien profond. Le montage conserve maintenant `pathname + search`.

Vérifié en JSDOM : clic « Tâches » → URL `?onglet=taches`, « Chirurgies » → `?onglet=chirurgies`, retour sur « Tous » → `/patients` sans paramètre ; URL forcée + `popstate` → l'onglet suit ; paramètre invalide → « Tous » ; ouverture d'un dossier → `/patients/pat-001` (paramètre abandonné) puis retour arrière → `/patients?onglet=chirurgies` avec l'onglet restauré ; enfin, chargement direct de `/patients?onglet=taches` avec une session restaurée → arrivée directe sur « Tâches à faire » (9 lignes). Aucune erreur console.

Build `index-C_kEIGKl.js`, `eslint` 0 erreur / 18 avertissements.

---

## 19. Onglet « Psychotropes » (patients sous traitement psychotrope)

Quatrième onglet de la page Patients : **Psychotropes**, avec son compteur et son URL (`/patients?onglet=psychotropes`). Il répond à une contrainte réglementaire réelle — un psychotrope ne se renouvelle pas comme un antihypertenseur : support à souches, durée courte, pas de prolongation sans nouvel examen.

### Les données existaient à moitié

Une seule prescription psychotrope figurait dans le jeu de démonstration (Valproate, pat-001) et une seule ordonnance à souches (`ord-003`). Un onglet aurait affiché un patient.

Quatre traitements ont donc été ajoutés dans `src/data/mock/ordonnances.js`, avec des molécules du référentiel (`medicament_id` réels) et leurs ordonnances imprimées correspondantes :

| Patient | Traitement | Durée | Support | Échéance (après décalage) |
|---|---|---|---|---|
| Kamel Djebbar | Zolpidem 10mg | 14 jours | 1 souche (rose) | échue depuis 5 jours |
| Amina Hadj Ali | Sertraline 50mg | 28 jours | 3 souches (blanc, orange, rose) | dans 2 jours |
| Nadia Chergui | Clonazépam 2mg | 28 jours | 3 souches | dans 6 jours |
| Houria Saadi | Bromazépam 6mg | 28 jours | 3 souches | dans 13 jours |
| Mohamed Benali | Valproate de sodium 500mg | 28 jours | 3 souches | dans 17 jours |

Chaque ligne conserve `contient_psychotrope: true`, `nombre_souches`, `couleurs_souches`, un QR de vérification et l'empreinte du PDF, comme les ordonnances existantes.

### Calcul et écran

`src/mock/psychotropesPatients.js` regroupe par patient les prescriptions psychotropes, avec dates décalées comme le reste des données :

| Statut | Règle | Couleur |
|---|---|---|
| **Échue** | échéance dépassée | rouge |
| **À renouveler** | échéance dans 7 jours ou moins | orange |
| **En cours** | au-delà | vert |

Route `GET /api/v1/patients/psychotropes` (déclarée avant `/patients/:id`), service `getPsychotropesPatients()`, puis colonnes dédiées :

| Colonne | Contenu |
|---|---|
| **Patient** | ligne d'identité habituelle |
| **Traitement** | molécule + dosage, posologie et durée en sous-titre, « +N autres » si plusieurs traitements psychotropes |
| **Ordonnance** | numéro en police mono, date d'impression, pastille « 3 souches · blanc, orange, rose » |
| **Statut** | pastille Échue / À renouveler / En cours + « échéance dans N jours » |

Sur mobile : Patient / Traitement. L'infobulle d'une ligne rassemble tout ce qu'il faut au comptoir : « Sertraline 50mg — 1 gélule le matin · ordonnance N°000011 du 30/11/2026 (3 souches : blanc, orange, rose) · échéance dans 2 jours (28/12/2026) · pas de renouvellement sans nouvel examen ». L'interaction médicamenteuse signalée (Bromazépam) apparaît dans le détail.

Particularités :

- le tri par défaut de cet onglet est **l'échéance** (colonnes Échue → À renouveler → En cours), pas l'alphabet : l'onglet sert à agir ;
- la recherche filtre aussi sur la molécule — « zolpidem » ne laisse qu'une ligne ;
- effet de bord attendu et cohérent : les nouvelles prescriptions psychotropes ajoutent des renouvellements dans l'onglet « Tâches à faire », qui passe de 9 à 10 patients.

### Vérifications

JSDOM sur le bundle complet : onglets `Tous 12 / Tâches à faire 10 / Chirurgies 10 / Psychotropes 5`, URL `?onglet=psychotropes` (et ouverture directe sur ce lien après connexion), colonnes Patient / Traitement / Ordonnance / Statut, 5 lignes ordonnées Djebbar (échue) → Hadj Ali → Chergui → Saadi → Benali, les trois statuts rendus, supports à souches « 3 souches · blanc, orange, rose » et « 1 souche · rose », filtre « zolpidem » → 1 ligne, retour aux autres onglets sans régression, aucune erreur console.

Build `index-CwdYnGBJ.js`, `eslint` 0 erreur / 18 avertissements.

---

## 20. Bouton « Nouvelle tâche » dans l'onglet Tâches à faire

Jusqu'ici les tâches étaient **uniquement calculées** à partir des données (rendez-vous, factures, bilans, ordonnances) : impossible d'ajouter ce qui ne se déduit d'aucune table — « rappeler la patiente pour le jeûne », « récupérer le compte rendu papier ».

L'onglet porte maintenant un bouton **Nouvelle tâche** dans sa barre d'outils (il remplace « Nouveau patient », hors sujet ici), et une colonne **Tâches manuelles** pour les clôturer.

### Création

La modale `TacheFormModal.jsx` (même gabarit que le formulaire patient : piège de focus, `Échap`, verrouillage du fond, fermeture bloquée pendant l'enregistrement) demande :

| Champ | Détail |
|---|---|
| **Patient** | sélection recherchable parmi les 11 patients actifs, avec numéro de dossier en sous-titre |
| **À faire** | libellé obligatoire, 120 caractères, phrase courte compréhensible au comptoir |
| **Priorité** | Haute (aujourd'hui) / Moyenne (cette semaine) / Basse (quand possible) |
| **Échéance** | facultative, saisie clavier ou calendrier |
| **Note** | facultative, contexte pour celui qui traitera la tâche |

Validation en place : « Choisissez le patient concerné. » et « Indiquez ce qu'il y a à faire. » bloquent l'envoi, le focus reste dans la modale, et un succès affiche « Tâche ajoutée — Elle apparaît dans l'onglet Tâches à faire. ».

### Clôture

Chaque tâche manuelle apparaît dans la colonne dédiée avec un bouton **Terminer** (visible dans la puce de la ligne patient *et* dans la colonne). La clôture appelle `PATCH /api/v1/patients/taches/:id`, affiche « Tâche terminée — ‹libellé› », rafraîchit la liste et décrémente le compteur de l'onglet ainsi que la pastille **Tâches manuelles** du bandeau de synthèse. Une tâche dont l'échéance est dépassée passe automatiquement en sévérité **haute**, même si elle a été saisie en « moyenne ».

### Chaîne technique

- `src/mock/tachesPatients.js` : store `tachesManuelles` (deux tâches d'exemple), `creerTacheManuelle`, `terminerTacheManuelle`, fusion dans `listerPatientsAvecTaches` puis tri par gravité avec les tâches calculées ;
- `POST /api/v1/patients/taches` (422 si libellé vide ou patient inconnu) et `PATCH /api/v1/patients/taches/:id` (404 si inconnue) ;
- `createTachePatient` / `terminerTachePatient` dans `services/patientsApi.js`.

Deux défauts corrigés en chemin :

1. `jsonResponse(payload, {}, 201)` passait `{}` comme **statut HTTP** (la signature est `jsonResponse(valeur, status)`), ce qui faisait échouer la création sans message clair — corrigé en `jsonResponse(payload, 201)` ;
2. `searchPatients()` renvoie `{ rows, meta }` et non `{ data }` : le sélecteur de patients restait vide sur « Aucun résultat ».

### Vérifications

JSDOM, bureau et mobile (390 px) :

- barre d'outils : « Nouvelle tâche » dans l'onglet des tâches, « Nouveau patient » ailleurs ;
- sélecteur : 11 options (« Hadj Ali Amina · DOS-2023-00002 »…), sélection effective ;
- création : toast de succès, modale fermée, ligne mise à jour avec la tâche et son bouton Terminer, compteur de l'onglet et pastille « Tâches manuelles » à 3 ;
- clôture : toast « Tâche terminée », tâche retirée de la ligne, pastille revenue à 2 ;
- validation à vide : seule la modale reste ouverte avec « Indiquez ce qu'il y a à faire. » (le message patient est rendu dans le champ de sélection) ;
- mobile : colonnes Patient / Tâches manuelles, 10 lignes, 2 boutons Terminer, modale complète ; aucune erreur console.

Build `index-CEb73ua0.js`, `eslint` 0 erreur / 18 avertissements.

## 21. Onglet « Antécédents »

Nouvel onglet du dossier patient, placé **juste après Profil** (avant Historique). Le libellé visible tient en un seul mot — « Antécédents » — pour rester lisible dans la barre d'onglets ; le libellé accessible complet (« Antécédents et allergies ») est porté par `aria-label`, et la section Allergies reste la première du panneau : c'est la lecture clinique la plus fréquente en consultation, et une allergie non vue est un risque iatrogène direct.

### Décisions de conception

- **Sécurité avant exhaustivité** : la section Allergies passe toujours en premier ; un bandeau rouge `role="alert"` s'affiche dès qu'une allergie active est de sévérité `severe` ou `anaphylaxie` — « Allergie sévère à vérifier avant toute prescription », puis le produit et la réaction.
- **Dire l'absence** : « Aucune allergie connue à ce jour. ». Un dossier muet n'est pas un dossier vide, et l'absence déclarée vaut information.
- **Filtres par catégorie** : pastilles « Tout » + une par catégorie non vide, avec compteur, `aria-pressed`, navigation clavier native. Masquées quand il n'y a qu'une seule catégorie (filtrer n'apporte alors rien).
- **Hiérarchie des sections** : médical → chirurgical → obstétrical → familial → habitudes → vaccinations → professionnel → toxicologique ; les sections vides sont omises. Chaque en-tête porte une icône, un compteur et une phrase d'aide.
- **Cartes** : allergie = liseré coloré selon la sévérité (tokens `SEVERITES_ALLERGIE`), DCI, classe thérapeutique, réaction, date de découverte, statut actif/inactif, certitude, commentaire ; antécédent = titre, description, période, statut (Actif / Surveillance / Résolu) et badge de gravité si critique ou élevé.
- **États** : « Dossier clinique vide », « Accès restreint » quand aucune des deux permissions n'est accordée ; squelette de chargement.
- **Mobile** : une seule colonne, en-têtes empilés, cibles tactiles conservées.
- Le filtre est local au dossier : il revient à « Tout » au changement de patient (`useEffect` sur `patientId`).

### Correspondance des vocabulaires

Les antécédents utilisent `faible|modere|eleve|critique`, les allergies `legere|moderee|severe|anaphylaxie`. Une table de conversion (`SEVERITE_ALLERGIE_UI`) mappe `anaphylaxie → critique`, `severe → eleve`, `moderee → modere`, `legere → faible` avant lecture des tokens de couleur — sans quoi les sévérités d'allergie n'auraient aucune couleur.

### Vérifications

JSDOM, bureau (1440 px) et mobile (390 px) :

- ordre des onglets : Profil | **Antécédents** | Historique | Facturation ;
- dossier avec allergie sévère (Mansouri) : bandeau « Allergie sévère à vérifier avant toute prescription — Amoxicilline (Anaphylaxie) », carte avec liseré et badge Critique ;
- dossier sans allergie (Khelifi) : aucun bandeau, « Aucune allergie connue à ce jour. », sections Antécédents médicaux et Vaccinations, filtres « Tout 2 / Antécédents médicaux 1 / Vaccinations 1 » ;
- filtre Vaccinations : seule la section Vaccinations reste affichée, `aria-pressed` basculé ;
- changement de patient : filtre réinitialisé ;
- aucune erreur console ; `eslint` 0 erreur.

## 22. Boutons « Ajouter une allergie » / « Ajouter un antécédent »

Deux actions de saisie dans l'onglet Antécédents, à parité de forme — l'allergie est seulement signalée par son liseré rouge, car c'est elle qui porte le risque iatrogène.

### Conception des boutons

- **Même gabarit** : hauteur `--btn-h-lg`, fond blanc, liseré 1,5 px, icône dans une puce teintée, libellé en gras. Un seul niveau de proéminence : aucune des deux actions n'écrase l'autre.
- **Allergie** : liseré `--color-danger-border`, texte et icône `--color-danger`, `ShieldAlert`. **Antécédent** : liseré neutre, puce `--color-primary-light`, `Plus`.
- Alignement à droite sur bureau, pleine largeur (une par ligne) sur mobile ; survol et `:active` discrets (`.dossier-action-ajout`), anneau de focus global conservé.
- **Visibilité par permission** : `canVoir*` **et** `canGerer*` (`antecedents.gerer`, `allergies.gerer`, ou `*`) — un profil en lecture seule ne voit aucun bouton ; l'assistant, qui n'a que l'accès restreint, ne voit rien.
- **Contextualisation** : les deux boutons sont aussi proposés dans l'état « Dossier clinique vide », et la note verte « Aucune allergie connue à ce jour. » porte un lien direct « Documenter une allergie » — c'est exactement là que le clinicien veut cliquer.

### Formulaires

- **Allergie** (`AllergieFormModal`) : substance (DCI) ou à défaut classe thérapeutique (au moins l'un des deux), type de réaction (cutanée, respiratoire, digestive, systémique, anaphylaxie), sévérité, certitude (confirmée, probable, suspectée), statut (active / inactive), date de découverte bornée au jour, commentaire. Dès que la sévérité est sévère ou anaphylaxie et le statut actif, un encart rouge annonce l'alerte de prescription ; le message de succès la rappelle.
- **Antécédent** (`AntecedentFormModal`) : type (8 modalités, l'allergie en est exclue par l'API), intitulé (2 caractères minimum), description, gravité, statut, début, et fin **obligatoire** dès que le statut est « résolu » (le handler refuse une période incohérente). Un renvoi explicite propose le formulaire d'allergie pour une allergie médicamenteuse.
- Validation côté client (messages sous les champs, `aria-invalid` / `aria-describedby`), erreurs serveur remontées dans un toast — dont le 409 « Allergie active déjà documentée pour « Amoxicilline » (all-001). Modifiez l'entrée existante. ».
- Après enregistrement : toast, fermeture, rechargement du dossier via `onCree` → la liste, les filtres, le bandeau d'alerte et les pastilles de la colonne latérale se mettent à jour ensemble.

### Vérifications

JSDOM, bureau et mobile (390 px), profil médecin :

- boutons présents sur un dossier documenté, absents sur le profil assistant (« Accès restreint ») ;
- validation à vide : « Indiquez la substance (DCI) ou, à défaut, la classe thérapeutique. » ;
- création « Clarithromycine » sévère : encart d'alerte affiché à la sélection, toast « Allergie enregistrée — Clarithromycine — Sévère · alerte active à la prescription », carte ajoutée, bandeau passé au pluriel, filtres « Tout 3 / Allergies 2 / Antécédents médicaux 1 » ;
- doublon « Amoxicilline » : 409 affiché tel quel, aucune écriture ;
- création « Rachialgie chronique » gravité élevée : toast « Antécédent enregistré », section Antécédents médicaux mise à jour ;
- dossier vide (Ferhat) : « Dossier clinique vide » + les deux boutons, création depuis cet état, la vue bascule sur les sections ;
- mobile : boutons pleine largeur (`flex: 1 1 100%`), modale complète et lisible ; aucune erreur console, `eslint` 0 erreur.

Fichiers : `AllergieFormModal.jsx`, `AntecedentFormModal.jsx`, `formFieldStyles.js`, `services/antecedentsApi.js` (`creerAllergie`, `creerAntecedent`).

## 23. Onglet « Déclarations MDO » (page Patients)

Cinquième onglet de la page Patients — `?onglet=declarations`. Une MDO n'est pas un dossier de patient : c'est une obligation légale avec une échéance. L'onglet est donc **piloté par le délai**, pas par la patientèle.

### Conception

- **Une ligne = une déclaration**, pas un patient : maladie, date du diagnostic, délai légal de la maladie, urgence, destinataire, statut et action.
- **Catalogue `MALADIES_MDO`** (16 entrées, code CIM-10, délai et destinataire) : 24 h pour les pathologies à potentiel épidémique (choléra, méningite, rougeole, diphtérie, coqueluche, tétanos, poliomyélite, rage, paludisme, hépatites, typhoïde, charbon…), 7 jours pour la surveillance prolongée (tuberculose, brucellose, leishmaniose, VIH).
- **Échéance calculée** : `date du diagnostic + délai légal`. Badge à quatre états — **En retard** (rouge), **Urgent** (moins de 24 h, ambre), **À déclarer** (turquoise), **Déclarée** (vert), plus **Transmise** (neutre). Tri par défaut : le plus en retard d'abord, puis l'échéance la plus proche.
- **Bandeau de synthèse** à la place des indicateurs de patientèle : total, « En retard », « À déclarer », « Déclarées », « Transmises », chaque pastille filtrant la liste (`aria-pressed`).
- **Cycle réglementaire en un clic** : « Déclarer » (crée le numéro de formulaire `DCL-AAAA-00000`) puis « Transmettre » (confirmation DSP, dossier clos). Les transitions sont refusées côté serveur dans le désordre.
- **Création** (`DeclarationMdoModal`) : patient, maladie, date du diagnostic, destinataire pré-rempli depuis la maladie, observations — l'échéance légale s'affiche en direct, et passe en rouge « Délai légal déjà dépassé » si la date choisie rend la déclaration tardive.
- **Permissions** : `declarations.voir` (onglet), `declarations.creer` (bouton « Déclarer » et création), `declarations.soumettre` (transmission). Sans `declarations.voir`, l'onglet n'existe pas et aucune requête n'est émise — le profil assistant n'a donc ni onglet, ni toast d'erreur.
- Mobile : colonnes Patient / Maladie / Délai / Déclaration, bouton de barre d'outils « Déclaration ».

### API et données

- `GET /api/v1/declarations`, `POST /api/v1/declarations`, `PATCH /api/v1/declarations/:id` (statut).
- `src/data/mock/declarations.js` (catalogue + 9 déclarations), `src/mock/declarationsMdo.js` (échéances, urgence, compteurs, transitions), `src/mock/handlers/declarations.js`.
- Erreurs explicites : 404 patient, 400 maladie ou date invalide, 409 « Une déclaration de X est déjà en cours pour ce patient », 409 transition impossible.
- Attention de routage : l'API simulée résout les routes **dans l'ordre d'enregistrement** ; `/api/v1/patients/:id` capterait `/api/v1/patients/declarations`. Les routes MDO sont donc exposées sous `/api/v1/declarations`.

### Vérifications

JSDOM, bureau (1440 px) et mobile (390 px), profil médecin :

- onglet « Déclarations MDO 9 », URL `?onglet=declarations`, bandeau « 9 déclarations · obligation réglementaire — En retard 3 / À déclarer 5 / Déclarées 2 / Transmises 2 » ;
- colonnes Patient | Maladie déclarée | Délai légal | Statut | Déclaration ; 9 lignes triées par urgence (« En retard de 2 jours » pour la tuberculose, « Échéance dans moins d'une heure » pour la coqueluche) ;
- « Déclarer » sur la tuberculose → toast « Déclaration enregistrée — Tuberculose — Benali Mohamed », compteurs passés à En retard 2 / Déclarées 3 ;
- filtre « Transmises » → 2 lignes, `aria-pressed` basculé ;
- création : validation à vide, échéance calculée en direct, destinataire pré-rempli, toast « Déclaration enregistrée — Rougeole — à transmettre à DSP — veille épidémiologique », total 9 → 10 ;
- profil assistant : 4 onglets, pas de requête MDO, aucun toast d'erreur ;
- mobile : 4 colonnes, 9 lignes, actions et modale complètes ; aucune erreur console, `eslint` 0 erreur.
