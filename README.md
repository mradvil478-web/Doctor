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

Comptes de démonstration (mot de passe `password`), un par rôle :

| Rôle | Email |
| --- | --- |
| Propriétaire (Dr Karim Benali) | k.benali@cabinet.dz |
| Médecin (Dr Samira Meziane) | s.meziane@cabinet.dz |
| Assistant (Fatima Hadj) | f.hadj@cabinet.dz |

## Origine de ce code

Ce projet a été **reconstruit** à partir du site publié (https://doctor-seven-phi.vercel.app/),
après la suppression du compte GitHub.

- Les noms de fichiers et de variables ont été recréés. Certains restent génériques (`valeur`, `resultat`, `item`).
- Les commentaires d'origine, les éventuels types et tests, et l'historique Git ne sont pas récupérables.
- L'API est simulée dans le navigateur (`src/mock`, `src/data/mock`). Aucun serveur réel n'est inclus.
- Le logo du cabinet manquait déjà sur le site publié. Pour l'ajouter : `public/assets/logo-cabinet.png`.

## Organisation

- `src/app` : structure, navigation
- `src/features` : écrans (patients, consultation, facturation, impression, paramètres…)
- `src/components/ui` : composants réutilisables
- `src/services` : appels API
- `src/mock`, `src/data/mock` : API et données simulées
