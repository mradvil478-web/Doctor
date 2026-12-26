import { useEffect, useMemo, useState } from "react";
import { Search, Shield, TriangleAlert, X } from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { DEMO_PASSWORD } from "./authConstants.js";
import { describeCompte, groupComptesByRole } from "./authUtils.jsx";
import { authApi } from "../../services/authApi.js";

export const DemoAccounts = ({ activeEmail, onSelect }) => {
  const [valeur, setValeur] = useState([]);
  const [ariaBusy, setAriaBusy] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [recherche, setRecherche] = useState("");
  useEffect(() => {
    let actif = true;
    setAriaBusy(true);
    setErreur(null);
    authApi
      .getDemoComptes()
      .then((resultat) => {
        if (actif) {
          setValeur(resultat.map(describeCompte));
        }
      })
      .catch(() => {
        if (actif) {
          setErreur("Impossible de charger les comptes de démonstration.");
        }
      })
      .finally(() => {
        if (actif) {
          setAriaBusy(false);
        }
      });
    return () => {
      actif = false;
    };
  }, []);
  const resultat = useMemo(() => groupComptesByRole(valeur), [valeur]);
  const groupesFiltres = useMemo(() => {
    const recherche2 = recherche.trim().toLowerCase();
    return recherche2
      ? resultat
          .map((item) => ({
            ...item,
            comptes: item.comptes.filter(
              (compte) =>
                compte.label.toLowerCase().includes(recherche2) ||
                compte.detail.toLowerCase().includes(recherche2) ||
                compte.email.toLowerCase().includes(recherche2),
            ),
          }))
          .filter((item) => item.comptes.length > 0)
      : resultat;
  }, [resultat, recherche]);
  const total = groupesFiltres.reduce(
    (acc, item) => acc + item.comptes.length,
    0,
  );
  return (
    <div className="login-demo">
      <div className="mb-4">
        <h2
          className="font-extrabold tracking-tight mb-1"
          style={{
            fontSize: "14px",
            color: "var(--color-text)",
            fontFamily: "var(--font-heading)",
          }}
        >
          Comptes de démonstration
        </h2>
        <p
          className="leading-relaxed"
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
          }}
        >
          {ariaBusy
            ? "Chargement…"
            : erreur
              ? "Erreur de chargement"
              : `${valeur.length} compte${valeur.length !== 1 ? "s" : ""}`}
          {" · "}Mot de passe :{" "}
          <code className="font-mono">{DEMO_PASSWORD}</code>
        </p>
      </div>
      <div
        className="flex items-center gap-2 mb-3 transition-all"
        style={{
          minHeight: "var(--touch-target)",
          padding: "6px 12px",
          borderRadius: "var(--radius-md)",
          border: "1.5px solid var(--color-border)",
          background: "var(--color-white)",
        }}
      >
        <Search
          size={14}
          className="flex-shrink-0"
          style={{
            color: "var(--color-text-muted)",
          }}
          aria-hidden="true"
        />
        <input
          type="search"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          placeholder="Rechercher…"
          aria-label="Rechercher un compte de démonstration"
          disabled={ariaBusy || !!erreur}
          aria-disabled={ariaBusy || !!erreur}
          autoComplete="off"
          className="flex-1 border-none bg-transparent outline-none font-[inherit]"
          style={{
            fontSize: "var(--text-base)",
            color: "var(--color-text)",
          }}
        />
        {recherche && (
          <button
            type="button"
            onClick={() => setRecherche("")}
            aria-label="Effacer la recherche"
            className="flex items-center justify-center w-6 h-6 border-none cursor-pointer bg-transparent"
            style={{
              borderRadius: "var(--radius-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            <X size={12} />
          </button>
        )}
      </div>
      <hr />
      <div
        className="flex flex-col gap-1 flex-1 scroll-thin-auto pr-0.5"
        role="listbox"
        aria-label="Comptes de démonstration disponibles"
        aria-busy={ariaBusy}
        aria-live="polite"
      >
        {ariaBusy && (
          <div className="flex flex-col gap-2 py-2" aria-hidden="true">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="skeleton h-[52px] w-full"
                style={{
                  borderRadius: "var(--radius-lg)",
                }}
              />
            ))}
          </div>
        )}
        {!ariaBusy && erreur && (
          <div className="ui-alert ui-alert--danger" role="alert">
            <span className="ui-alert__icon" aria-hidden="true">
              <TriangleAlert size={13} />
            </span>
            <div className="ui-alert__body">{erreur}</div>
          </div>
        )}
        {!ariaBusy &&
          !erreur &&
          groupesFiltres.map((groupe) => (
            <div key={groupe.label}>
              <div
                className="flex items-center gap-1.5 px-1 py-2 font-extrabold uppercase tracking-widest"
                style={{
                  fontSize: "var(--text-xs)",
                  color: groupe.color,
                }}
                role="group"
                aria-label={groupe.label}
              >
                <span
                  className="inline-block w-[7px] h-[7px] rounded-full flex-shrink-0"
                  style={{
                    background: groupe.color,
                  }}
                  aria-hidden="true"
                />
                <span className="flex items-center gap-1" aria-hidden="true">
                  {groupe.icon}
                  {groupe.label}
                </span>
                <span
                  className="ml-auto font-semibold"
                  style={{
                    fontSize: "var(--text-xs)",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {groupe.comptes.length}
                </span>
              </div>
              {groupe.comptes.map((compte) => {
                const ariaSelected = activeEmail === compte.email;
                return (
                  <button
                    key={compte.utilisateur_id}
                    type="button"
                    role="option"
                    aria-selected={ariaSelected}
                    onClick={() => onSelect(compte)}
                    className="flex items-center gap-2.5 w-full text-left cursor-pointer font-[inherit] flex-shrink-0 transition-all"
                    style={{
                      minHeight: "var(--touch-target)",
                      padding: "8px 10px",
                      borderRadius: "var(--radius-lg)",
                      border: ariaSelected
                        ? "1.5px solid var(--color-primary)"
                        : "1.5px solid transparent",
                      background: ariaSelected
                        ? "var(--color-primary-light)"
                        : "transparent",
                    }}
                  >
                    <Avatar
                      seed={compte.utilisateur_id}
                      name={compte.label}
                      src={compte.raw?.photo_profil}
                      size={30}
                      alt={`Photo de ${compte.label}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div
                        className="font-bold truncate"
                        style={{
                          fontSize: "var(--text-sm)",
                          color: ariaSelected
                            ? "var(--color-primary)"
                            : "var(--color-text)",
                        }}
                      >
                        {compte.prenom} {compte.nom}
                      </div>
                      <div
                        className="mt-0.5 truncate"
                        style={{
                          fontSize: "var(--text-xs)",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {compte.detail || compte.raw.role}
                      </div>
                      <div
                        className="mt-0.5 font-mono truncate"
                        style={{
                          fontSize: "var(--text-xs)",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {compte.email}
                      </div>
                    </div>
                    {ariaSelected && (
                      <div
                        className="w-[7px] h-[7px] rounded-full flex-shrink-0"
                        style={{
                          background: "var(--color-success)",
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        {!ariaBusy && !erreur && total === 0 && valeur.length > 0 && (
          <div
            className="text-center py-6"
            style={{
              fontSize: "var(--text-base)",
              color: "var(--color-text-muted)",
            }}
          >
            {"Aucun résultat pour «\xA0"}
            {recherche}
            {"\xA0»"}
          </div>
        )}
      </div>
      <div
        className="mt-3 pt-2.5 text-center leading-relaxed"
        style={{
          borderTop: "1px solid var(--color-border)",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-faint)",
        }}
      >
        <Shield
          size={10}
          className="inline mr-1 align-middle"
          aria-hidden="true"
        />
        Comptes réels · Environnement de démonstration
      </div>
    </div>
  );
};
