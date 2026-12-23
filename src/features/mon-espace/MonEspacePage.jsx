import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCcw,
  Save,
  Settings2,
  ShieldCheck,
  Stethoscope,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { ReglagesDocuments } from "./ReglagesDocuments.jsx";
import {
  espaceCardStyle,
  espaceCardTitleStyle,
  espaceInputStyle,
  espaceLabelStyle,
  espacePrimaryButton,
  espaceSecondaryButton,
  getPreferencesKey,
  lirePreferences,
} from "./monEspaceUtils.js";
import { facturationApi } from "../../services/facturationApi.js";
import { formatMontant } from "../../utils/facturation.js";

export const MonEspacePage = ({
  utilisateurId,
  medecinId,
  nomComplet,
  email,
  roleLabel,
  nomSpecialite,
  estProprietaire = false,
  isMobile = false,
  onOpenParametres,
}) => {
  const toast = useToast();
  const [actesMedecinFiltres, setActesMedecinFiltres] = useState([]);
  const [chargement, setChargement] = useState(!!medecinId);
  const [erreur, setErreur] = useState(null);
  const [acte, setActe] = useState(null);
  const [acte2, setActe2] = useState(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [acteNom, setActeNom] = useState("");
  const [codeActe, setCodeActe] = useState("");
  const [acteTarif, setActeTarif] = useState("");
  const [acteDuree, setActeDuree] = useState("");
  const [preferences, setPreferences] = useState(() =>
    lirePreferences(utilisateurId),
  );
  const [preferencesEnregistrees, setPreferencesEnregistrees] = useState(false);
  const handleClick = useCallback(async () => {
    if (!medecinId) {
      setChargement(false);
      return;
    }
    setChargement(true);
    setErreur(null);
    try {
      const actesMedecin = await facturationApi.getActesMedecin(medecinId);
      setActesMedecinFiltres(
        actesMedecin.filter(
          (medecin) => medecin.personnel && medecin.medecin_id === medecinId,
        ),
      );
    } catch {
      setErreur("Impossible de charger vos actes à facturer.");
    } finally {
      setChargement(false);
    }
  }, [medecinId]);
  useEffect(() => {
    handleClick();
  }, [handleClick]);
  useEffect(() => {
    setPreferences(lirePreferences(utilisateurId));
  }, [utilisateurId]);
  const [activeId, setActiveId] = useState("profil");
  const tabs = useMemo(
    () => [
      {
        id: "profil",
        label: "Mon profil",
        icon: UserRound,
      },
      ...(medecinId
        ? [
            {
              id: "actes",
              label: "Mes actes à facturer",
              icon: Stethoscope,
            },
          ]
        : []),
      {
        id: "preferences",
        label: "Mes préférences",
        icon: Settings2,
      },
      {
        id: "compte",
        label: "Mon compte",
        icon: ShieldCheck,
      },
    ],
    [medecinId],
  );
  const ouvrirFormulaireActe = (acte) => {
    setActe(acte);
    setActeNom(acte === "new" ? "" : acte.nom_acte);
    setCodeActe(acte === "new" ? "" : (acte.code_acte ?? ""));
    setActeTarif(acte === "new" ? "" : String(acte.tarif_base));
    setActeDuree(
      acte === "new"
        ? ""
        : acte.duree_estimee_min != null
          ? String(acte.duree_estimee_min)
          : "",
    );
  };
  const lancerCreerActe = async () => {
    if (!medecinId) {
      return;
    }
    const acteNom2 = acteNom.trim();
    const acteTarif2 = parseFloat(acteTarif);
    if (!acteNom2) {
      toast.error("Acte", "Le nom de l’acte est requis.");
      return;
    }
    if (!(acteTarif2 >= 0)) {
      toast.error("Acte", "Le tarif doit être positif ou nul.");
      return;
    }
    const objet = {
      nom_acte: acteNom2,
      code_acte: codeActe.trim() || undefined,
      tarif_base: Math.round(acteTarif2 * 100) / 100,
      medecin_id: medecinId,
      duree_estimee_min: acteDuree ? parseInt(acteDuree, 10) : undefined,
    };
    setEnregistrement(true);
    try {
      if (acte === "new") {
        await facturationApi.creerActe(objet);
      } else {
        if (acte) {
          await facturationApi.modifierActe(acte.acte_id, objet);
        }
      }
      toast.success(
        "Mes actes",
        acte === "new" ? "Acte ajouté à votre liste." : "Acte mis à jour.",
      );
      setActe(null);
      await handleClick();
    } catch (error) {
      toast.error(
        "Mes actes",
        error instanceof Error ? error.message : "Enregistrement impossible.",
      );
    } finally {
      setEnregistrement(false);
    }
  };
  const supprimerActe = async () => {
    if (acte2) {
      setEnregistrement(true);
      try {
        await facturationApi.supprimerActe(acte2.acte_id);
        toast.success("Mes actes", "Acte retiré de votre liste.");
        setActe2(null);
        await handleClick();
      } catch (error) {
        toast.error(
          "Mes actes",
          error instanceof Error ? error.message : "Suppression impossible.",
        );
      } finally {
        setEnregistrement(false);
      }
    }
  };
  const handleClick2 = () => {
    try {
      localStorage.setItem(
        getPreferencesKey(utilisateurId),
        JSON.stringify(preferences),
      );
      setPreferencesEnregistrees(true);
      toast.success(
        "Préférences",
        "Vos préférences personnelles ont été enregistrées.",
      );
    } catch {
      toast.error("Préférences", "Enregistrement impossible sur cet appareil.");
    }
  };
  const objet = {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background: "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "var(--spacing-4)",
  };
  const objet2 = {
    width: "100%",
    maxWidth: 440,
    background: "var(--color-white)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "var(--shadow-xl, 0 20px 50px rgba(0,0,0,0.35))",
    padding: "var(--spacing-5)",
    display: "flex",
    flexDirection: "column",
    gap: "var(--spacing-3)",
  };
  return (
    <div
      className="scroll-thin-auto"
      style={{
        height: "100%",
        overflowY: "auto",
        boxSizing: "border-box",
        padding: isMobile
          ? "var(--spacing-4)"
          : "var(--spacing-5) var(--spacing-6)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-4)",
        width: "100%",
      }}
    >
      <Tabs
        tabs={tabs}
        activeId={activeId}
        onChange={(valeur) => {
          setActiveId(valeur);
        }}
        variant="folder"
        padded={!isMobile}
        isMobile={isMobile}
      />
      {activeId === "profil" && (
        <section style={espaceCardStyle} aria-label="Mon profil">
          <h2 style={espaceCardTitleStyle}>
            <UserRound
              size={16}
              style={{
                color: "var(--color-primary)",
              }}
            />
            {" Mon profil"}
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
              gap: "var(--spacing-3)",
            }}
          >
            <div>
              <span style={espaceLabelStyle}>Nom complet</span>
              <div
                style={{
                  fontWeight: 700,
                  color: "var(--color-text)",
                }}
              >
                {nomComplet}
              </div>
            </div>
            <div>
              <span style={espaceLabelStyle}>E-mail de connexion</span>
              <div
                style={{
                  color: "var(--color-text)",
                }}
              >
                {email}
              </div>
            </div>
            <div>
              <span style={espaceLabelStyle}>Rôle</span>
              <div
                style={{
                  color: "var(--color-text)",
                }}
              >
                {roleLabel}
                {estProprietaire ? " · Propriétaire du cabinet" : ""}
              </div>
            </div>
            {nomSpecialite && (
              <div>
                <span style={espaceLabelStyle}>Spécialité</span>
                <div
                  style={{
                    color: "var(--color-text)",
                  }}
                >
                  {nomSpecialite}
                </div>
              </div>
            )}
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            L’identité du compte, le rôle et les permissions sont gérés par le
            médecin propriétaire depuis la page Utilisateurs. Cet espace ne
            contient que ce qui vous est propre.
          </p>
        </section>
      )}
      {activeId === "actes" && medecinId && (
        <section style={espaceCardStyle} aria-label="Mes actes à facturer">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              flexWrap: "wrap",
            }}
          >
            <h2
              style={{
                ...espaceCardTitleStyle,
                flex: 1,
              }}
            >
              <Stethoscope
                size={16}
                style={{
                  color: "var(--color-primary)",
                }}
              />
              {" Mes actes à facturer"}
            </h2>
            <button
              type="button"
              onClick={handleClick}
              disabled={chargement}
              style={{
                ...espaceSecondaryButton,
                opacity: chargement ? 0.6 : 1,
              }}
            >
              {chargement ? (
                <LoaderCircle size={14} className="u-spin" />
              ) : (
                <RefreshCcw size={14} />
              )}
              {" Actualiser"}
            </button>
            <button
              type="button"
              onClick={() => ouvrirFormulaireActe("new")}
              style={espacePrimaryButton}
            >
              <Plus size={14} />
              {" Nouvel acte"}
            </button>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            Cette liste est la vôtre : elle s’ajoute au catalogue du cabinet et
            n’apparaît que dans vos facturations. Chaque médecin définit ses
            propres actes et tarifs.
          </p>
          {chargement && actesMedecinFiltres.length === 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-2)",
              }}
            >
              {[0, 1].map((item) => (
                <Skeleton
                  key={item}
                  variant="text"
                  width="100%"
                  height={52}
                  subtle
                />
              ))}
            </div>
          )}
          {!chargement && erreur && (
            <EmptyState
              icon={<TriangleAlert size={22} />}
              title="Chargement impossible"
              body={erreur}
              size="sm"
            />
          )}
          {!chargement && !erreur && actesMedecinFiltres.length === 0 && (
            <EmptyState
              icon={<Stethoscope size={22} />}
              title="Aucun acte personnel"
              body="Ajoutez vos actes (consultation, ECG, pansement…) avec vos tarifs : ils seront proposés lors de la facturation de vos consultations."
              size="sm"
            />
          )}
          {actesMedecinFiltres.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
              }}
            >
              {actesMedecinFiltres.map((acte) => (
                <div
                  key={acte.acte_id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-3)",
                    padding: "var(--spacing-2) 0",
                    borderBottom: "1px solid var(--color-border-subtle)",
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "var(--text-sm)",
                        fontWeight: 700,
                        color: "var(--color-text)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {acte.nom_acte}
                      {acte.code_acte ? (
                        <span
                          style={{
                            fontWeight: 500,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {" · "}
                          {acte.code_acte}
                        </span>
                      ) : null}
                    </div>
                    <div
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "var(--color-text-faint)",
                      }}
                    >
                      {acte.duree_estimee_min
                        ? `${acte.duree_estimee_min} min`
                        : "Durée non renseignée"}
                    </div>
                  </div>
                  <span
                    style={{
                      fontWeight: 800,
                      color: "var(--color-text)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatMontant(acte.tarif_base)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Modifier ${acte.nom_acte}`}
                    onClick={() => ouvrirFormulaireActe(acte)}
                    style={{
                      ...espaceSecondaryButton,
                      padding: "0 var(--spacing-2)",
                      height: "var(--btn-h-sm, 30px)",
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Supprimer ${acte.nom_acte}`}
                    onClick={() => setActe2(acte)}
                    style={{
                      ...espaceSecondaryButton,
                      padding: "0 var(--spacing-2)",
                      height: "var(--btn-h-sm, 30px)",
                      color: "var(--color-danger)",
                      borderColor:
                        "var(--color-danger-border, var(--color-border))",
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {activeId === "preferences" && (
        <>
          <section style={espaceCardStyle} aria-label="Mes préférences">
            <h2 style={espaceCardTitleStyle}>
              <Settings2
                size={16}
                style={{
                  color: "var(--color-primary)",
                }}
              />
              {" Mes préférences"}
            </h2>
            {[
              {
                key: "alerteBilansAnciens",
                label:
                  "Mettre en avant les bilans en attente depuis 7 jours ou plus",
                desc: "Renforce la visibilité des demandes anciennes dans la file des bilans.",
              },
            ].map((item) => (
              <label
                key={item.key}
                style={{
                  display: "flex",
                  gap: "var(--spacing-3)",
                  alignItems: "flex-start",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={preferences[item.key]}
                  onChange={(event) => {
                    setPreferences((prev) => ({
                      ...prev,
                      [item.key]: event.target.checked,
                    }));
                    setPreferencesEnregistrees(false);
                  }}
                  style={{
                    marginTop: 3,
                    width: 16,
                    height: 16,
                    accentColor: "var(--color-primary)",
                    flexShrink: 0,
                  }}
                />
                <span>
                  <span
                    style={{
                      display: "block",
                      fontSize: "var(--text-base)",
                      fontWeight: 600,
                      color: "var(--color-text)",
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    {item.desc}
                  </span>
                </span>
              </label>
            ))}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
              }}
            >
              <button
                type="button"
                onClick={handleClick2}
                style={espacePrimaryButton}
              >
                <Save size={14} />
                {" Enregistrer mes préférences"}
              </button>
              {preferencesEnregistrees && (
                <span
                  style={{
                    fontSize: "var(--text-sm)",
                    fontWeight: 700,
                    color: "var(--color-success)",
                  }}
                >
                  Enregistrées
                </span>
              )}
            </div>
          </section>
          <ReglagesDocuments isMobile={isMobile} />
        </>
      )}
      {activeId === "compte" && (
        <section style={espaceCardStyle} aria-label="Mon compte">
          <h2 style={espaceCardTitleStyle}>
            <ShieldCheck
              size={16}
              style={{
                color: "var(--color-primary)",
              }}
            />
            {" Mon compte"}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            Les sessions simultanées limitent le nombre de connexions actives
            avec le même compte (par défaut 2 pour un médecin, 3 pour le
            propriétaire) afin qu’un compte ne soit pas partagé entre plusieurs
            personnes. Le plafond se règle par le propriétaire dans Paramètres →
            Sessions.
          </p>
          {estProprietaire && onOpenParametres && (
            <div>
              <button
                type="button"
                onClick={onOpenParametres}
                style={espaceSecondaryButton}
              >
                <Settings2 size={14} />
                {" Ouvrir les paramètres du cabinet"}
              </button>
            </div>
          )}
        </section>
      )}
      {acte && (
        <div
          style={objet}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setActe(null);
            }
          }}
        >
          <div
            style={objet2}
            role="dialog"
            aria-label={acte === "new" ? "Nouvel acte" : "Modifier l’acte"}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
              }}
            >
              <Stethoscope
                size={17}
                style={{
                  color: "var(--color-primary)",
                }}
              />
              <strong
                style={{
                  flex: 1,
                  fontSize: "var(--text-md)",
                  color: "var(--color-text)",
                }}
              >
                {acte === "new" ? "Nouvel acte à facturer" : "Modifier l’acte"}
              </strong>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setActe(null)}
                style={{
                  border: "none",
                  background: "none",
                  cursor: "pointer",
                  color: "var(--color-text-muted)",
                  display: "flex",
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label style={espaceLabelStyle} htmlFor="acte-nom">
                Nom de l’acte *
              </label>
              <input
                id="acte-nom"
                value={acteNom}
                onChange={(event) => setActeNom(event.target.value)}
                placeholder="Ex : Consultation, ECG, Pansement…"
                style={espaceInputStyle}
              />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "var(--spacing-2)",
              }}
            >
              <div>
                <label style={espaceLabelStyle} htmlFor="acte-tarif">
                  Tarif (DA) *
                </label>
                <input
                  id="acte-tarif"
                  type="number"
                  min={0}
                  step="50"
                  value={acteTarif}
                  onChange={(event) => setActeTarif(event.target.value)}
                  placeholder="Ex : 2000"
                  style={espaceInputStyle}
                />
              </div>
              <div>
                <label style={espaceLabelStyle} htmlFor="acte-code">
                  Code (optionnel)
                </label>
                <input
                  id="acte-code"
                  value={codeActe}
                  onChange={(event) => setCodeActe(event.target.value)}
                  placeholder="Ex : CS"
                  style={espaceInputStyle}
                />
              </div>
            </div>
            <div>
              <label style={espaceLabelStyle} htmlFor="acte-duree">
                Durée estimée (min, optionnel)
              </label>
              <input
                id="acte-duree"
                type="number"
                min={0}
                step="5"
                value={acteDuree}
                onChange={(event) => setActeDuree(event.target.value)}
                placeholder="Ex : 20"
                style={espaceInputStyle}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "var(--spacing-2)",
              }}
            >
              <button
                type="button"
                onClick={() => setActe(null)}
                style={espaceSecondaryButton}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void lancerCreerActe()}
                disabled={enregistrement}
                style={{
                  ...espacePrimaryButton,
                  opacity: enregistrement ? 0.6 : 1,
                }}
              >
                {enregistrement ? (
                  <LoaderCircle size={14} className="u-spin" />
                ) : (
                  <Save size={14} />
                )}
                {" Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}
      {acte2 && (
        <div
          style={objet}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setActe2(null);
            }
          }}
        >
          <div style={objet2} role="alertdialog" aria-label="Supprimer l’acte">
            <strong
              style={{
                fontSize: "var(--text-md)",
                color: "var(--color-text)",
              }}
            >
              {"Retirer « "}
              {acte2.nom_acte}
              {" » ?"}
            </strong>
            <p
              style={{
                margin: 0,
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
              }}
            >
              L’acte ne sera plus proposé dans vos facturations. Les factures
              déjà émises ne sont pas modifiées.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "var(--spacing-2)",
              }}
            >
              <button
                type="button"
                onClick={() => setActe2(null)}
                style={espaceSecondaryButton}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void supprimerActe()}
                disabled={enregistrement}
                style={{
                  ...espacePrimaryButton,
                  background: "var(--color-danger)",
                  opacity: enregistrement ? 0.6 : 1,
                }}
              >
                {enregistrement ? (
                  <LoaderCircle size={14} className="u-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                {" Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
