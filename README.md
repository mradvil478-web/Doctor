# Smart Clinic (Doctor)

Gestion de cabinet médical : patients, consultations, ordonnances, facturation, utilisateurs.
React 18 + Vite 6 + Tailwind CSS 4.

## Démarrer

Node.js 20 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # crée le dossier dist/
npm run preview  # teste la version compilée
```

Comptes de démonstration (mot de passe `password`) : k.benali@cabinet.dz (propriétaire),
s.meziane, o.khelifi, y.rahmani (médecins), f.hadj, n.boukhari (assistants), tous @cabinet.dz.

## Origine de ce code

Ce projet a été **reconstruit** à partir du site publié (https://doctor-seven-phi.vercel.app/),
après la suppression du compte GitHub.

- Les noms de fichiers et de variables ont été recréés. Certains restent génériques (`valeur`, `resultat`, `item`).
- Les commentaires d'origine, les éventuels types et tests, et l'historique Git ne sont pas récupérables.
- L'API est simulée dans le navigateur (`src/mock`, `src/data/mock`). Aucun serveur réel n'est inclus.
- Le logo du cabinet manquait déjà sur le site publié. Pour l'ajouter : `public/assets/logo-cabinet.png`.

## Apport SmartClinic (backend logique + données)

SmartClinic n'a pas de serveur (prototype Next.js navigateur) : son « backend » =
reducers + modules `lib/` purs + catalogues JSON. Ces couches ont été portées dans
le mock du Doctor : catalogues clinique (2 056), analyses (398) et allergènes (168),
logique agenda/créneaux, constantes, facturation/dépenses validées, recherche
multi-termes et fréquences réelles — plus trois écrans jusque-là absents côté
Doctor : **Agenda**, **Salle d'attente**, **Finances**.

Détail complet, correspondance fichier par fichier et endpoints ajoutés :
**[BACKEND_ANALYSIS.md](BACKEND_ANALYSIS.md)**. Vérification : `npm test`
(14 groupes de tests sur la logique portée et les handlers mock).

## Organisation

- `src/app` : structure, navigation
- `src/features` : écrans (patients, consultation, facturation, impression, paramètres…)
- `src/components/ui` : composants réutilisables
- `src/services` : appels API
- `src/mock`, `src/data/mock` : API et données simulées
- `src/utils` : logique métier pure (recherche, constantes, agenda, facturation, dépenses, fréquences)
- `src/data/mock/smartclinic`, `src/mock/smartclinicCatalogs.js`, `src/mock/handlers/smartclinic.js` : catalogues et endpoints importés de SmartClinic
