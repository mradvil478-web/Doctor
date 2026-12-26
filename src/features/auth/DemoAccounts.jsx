import { useEffect, useMemo, useState } from "react";
import { Check, Search, TriangleAlert, X } from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { DEMO_PASSWORD } from "./authConstants.js";
import { describeCompte, groupComptesByRole } from "./authUtils.jsx";
import { authApi } from "../../services/authApi.js";

// Au-delà de ce nombre de comptes, on repasse sur une liste filtrable :
// trois comptes se choisissent d'un regard, quinze demandent une recherche.
const SEUIL_GRILLE = 6;

const ROLES = {
  proprietaire: { libelle: "Propriétaire", couleur: "var(--color-purple)" },
  medecin: { libelle: "Médecin", couleur: "var(--color-primary-dark)" },
  assistant: { libelle: "Assistant", couleur: "var(--color-success-dark)" },
};

const nomAffiche = (compte) =>
  compte.raw?.titre
    ? `${compte.raw.titre} ${compte.prenom} ${compte.nom}`
    : `${compte.prenom} ${compte.nom}`;

const CarteCompte = ({ compte, actif, onSelect }) => {
  const role = ROLES[compte.role] ?? ROLES.assistant;
  return (
    <button
      type="button"
      onClick={() => onSelect(compte)}
      aria-pressed={actif}
      title={`${nomAffiche(compte)} · ${compte.email}`}
      className={`login-demo__card${actif ? " is-active" : ""}`}
    >
      <Avatar
        name={compte.label}
        src={compte.raw?.photo_profil}
        size={28}
        alt=""
      />
      <span className="login-demo__role" style={{ color: role.couleur }}>
        {role.libelle}
      </span>
      <span className="login-demo__name">{nomAffiche(compte)}</span>
      {actif && (
        <span className="login-demo__check" aria-hidden="true">
          <Check size={9} strokeWidth={3} />
        </span>
      )}
    </button>
  );
};

const LigneCompte = ({ compte, actif, onSelect }) => {
  const role = ROLES[compte.role] ?? ROLES.assistant;
  return (
    <button
      type="button"
      onClick={() => onSelect(compte)}
      aria-pressed={actif}
      className={`login-demo__row${actif ? " is-active" : ""}`}
    >
      <Avatar
        name={compte.label}
        src={compte.raw?.photo_profil}
        size={26}
        alt=""
      />
      <span className="login-demo__row-main">
        <span className="login-demo__row-name">{nomAffiche(compte)}</span>
        <span className="login-demo__row-mail">{compte.email}</span>
      </span>
      <span
        className="login-demo__group-dot"
        style={{ background: role.couleur }}
        aria-hidden="true"
      />
    </button>
  );
};

export const DemoAccounts = ({ activeEmail, onSelect }) => {
  const [comptes, setComptes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    let actif = true;
    authApi
      .getDemoComptes()
      .then((resultat) => {
        if (actif) {
          setComptes(resultat.map(describeCompte));
        }
      })
      .catch(() => {
        if (actif) {
          setErreur("Impossible de charger les comptes de démonstration.");
        }
      })
      .finally(() => {
        if (actif) {
          setChargement(false);
        }
      });
    return () => {
      actif = false;
    };
  }, []);

  const enGrille = comptes.length <= SEUIL_GRILLE;
  const groupes = useMemo(() => groupComptesByRole(comptes), [comptes]);
  const groupesFiltres = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) {
      return groupes;
    }
    return groupes
      .map((groupe) => ({
        ...groupe,
        comptes: groupe.comptes.filter(
          (compte) =>
            compte.label.toLowerCase().includes(terme) ||
            compte.detail.toLowerCase().includes(terme) ||
            compte.email.toLowerCase().includes(terme),
        ),
      }))
      .filter((groupe) => groupe.comptes.length > 0);
  }, [groupes, recherche]);

  return (
    <section
      className="login-demo"
      aria-label="Comptes de démonstration"
      aria-busy={chargement}
    >
      <div className="login-demo__head">
        <span className="login-demo__title">Accès rapide</span>
        <span className="login-demo__meta">
          mot de passe <code>{DEMO_PASSWORD}</code>
        </span>
      </div>

      {chargement && (
        <div className="login-skeletons" aria-hidden="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="skeleton h-[88px] w-full" />
          ))}
        </div>
      )}

      {!chargement && erreur && (
        <div className="ui-alert ui-alert--danger" role="alert">
          <span className="ui-alert__icon" aria-hidden="true">
            <TriangleAlert size={13} />
          </span>
          <div className="ui-alert__body">{erreur}</div>
        </div>
      )}

      {!chargement && !erreur && enGrille && (
        <div className="login-demo__grid">
          {comptes.map((compte) => (
            <CarteCompte
              key={compte.utilisateur_id}
              compte={compte}
              actif={activeEmail === compte.email}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}

      {!chargement && !erreur && enGrille && (
        <p className="login-demo__hint">
          Un clic pré-remplit l'email et le mot de passe de démonstration.
        </p>
      )}

      {!chargement && !erreur && !enGrille && (
        <>
          <div className="login-demo__search">
            <Search
              size={14}
              className="login-demo__search-icon"
              aria-hidden="true"
            />
            <input
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Rechercher un compte…"
              aria-label="Rechercher un compte de démonstration"
              autoComplete="off"
            />
            {recherche && (
              <button
                type="button"
                onClick={() => setRecherche("")}
                aria-label="Effacer la recherche"
                className="login-demo__clear"
              >
                <X size={12} />
              </button>
            )}
          </div>
          <div className="login-demo__groups">
            {groupesFiltres.map((groupe) => (
              <div key={groupe.label} className="login-demo__group">
                <span className="login-demo__group-label">
                  <span
                    className="login-demo__group-dot"
                    style={{ background: groupe.color }}
                    aria-hidden="true"
                  />
                  {groupe.label}
                  <span className="login-demo__group-count">
                    {groupe.comptes.length}
                  </span>
                </span>
                {groupe.comptes.map((compte) => (
                  <LigneCompte
                    key={compte.utilisateur_id}
                    compte={compte}
                    actif={activeEmail === compte.email}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            ))}
            {groupesFiltres.length === 0 && (
              <p className="login-demo__empty">
                Aucun résultat pour «&nbsp;{recherche}&nbsp;»
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
};
