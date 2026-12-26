import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CircleAlert,
  Clock,
  Key,
  LoaderCircle,
  Lock,
  LockOpen,
  Mail,
  Monitor,
  PenLine,
  Phone,
  Shield,
  Stethoscope,
  Trash2,
  User,
  UserCheck,
  UserX,
  X,
  Zap,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { PermissionsPanel } from "./PermissionsPanel.jsx";
import { SessionsPanel } from "./SessionsPanel.jsx";
import { SuppressionConfirm } from "./SuppressionConfirm.jsx";
import {
  ActionTile,
  InfoRow,
  RoleBadge,
  SectionDivider,
  UtilisateurStatutBadge,
} from "./UtilisateursFields.jsx";
import {
  DRAWER_WIDTH,
  FADE_MS,
  SLIDE_MS,
  STATUTS_UTILISATEUR,
  TABLE_MIN_WIDTH,
  formatDateHeure,
  formatDateSimple,
  formatNomUtilisateur,
  useBodyScrollLock,
  userButtonBase,
  userSecondaryButton,
} from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const UtilisateurDrawer = ({
  userId,
  isOpen,
  onClose,
  onUpdated,
  isMobile,
  onEditRequest,
  onResetPwdRequest,
}) => {
  const toast = useToast();
  const [valeur, setValeur] = useState(false);
  const [fermeture, setFermeture] = useState(false);
  const [activeId, setActiveId] = useState("details");
  const [personne, setPersonne] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suppressionDemandee, setSuppressionDemandee] = useState(false);
  const [statut, setStatut] = useState(null);
  const timerRef = useRef(null);
  useBodyScrollLock(valeur && !fermeture);
  useEffect(() => {
    if (isOpen) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setFermeture(false);
      setValeur(true);
    } else {
      if (valeur) {
        setFermeture(true);
        timerRef.current = setTimeout(() => {
          setValeur(false);
          setFermeture(false);
        }, SLIDE_MS);
      }
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isOpen, valeur]);
  useEffect(() => {
    if (isOpen) {
      setActiveId("details");
      setPersonne(null);
      setSuppressionDemandee(false);
      setStatut(null);
    }
  }, [userId, isOpen]);
  useEffect(() => {
    if (!isOpen || !userId) {
      return;
    }
    let annule = false;
    setChargement(true);
    utilisateursApi
      .getById(userId)
      .then((resultat) => {
        if (!annule) {
          setPersonne(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error("Erreur", "Impossible de charger l'utilisateur");
        }
      })
      .finally(() => {
        if (!annule) {
          setChargement(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [isOpen, userId, toast]);
  useEffect(() => {
    if (!valeur) {
      return;
    }
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        if (suppressionDemandee) {
          setSuppressionDemandee(false);
          return;
        }
        if (statut) {
          setStatut(null);
          return;
        }
        handleClick();
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [valeur, suppressionDemandee, statut]);
  const handleClick = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setFermeture(true);
    timerRef.current = setTimeout(() => {
      setValeur(false);
      setFermeture(false);
      onClose();
    }, SLIDE_MS);
  }, [onClose]);
  const handleClick2 = useCallback(() => {
    if (!personne) {
      return;
    }
    const personne2 = personne;
    handleClick();
    setTimeout(() => onEditRequest(personne2), SLIDE_MS + 50);
  }, [personne, handleClick, onEditRequest]);
  const handleClick3 = useCallback(() => {
    if (!personne) {
      return;
    }
    const personne2 = personne;
    handleClick();
    setTimeout(() => onResetPwdRequest(personne2), SLIDE_MS + 50);
  }, [personne, handleClick, onResetPwdRequest]);
  const lancerUpdateStatut = async (statut) => {
    if (personne) {
      setBusy(true);
      try {
        await utilisateursApi.updateStatut(personne.utilisateur_id, {
          statut,
        });
        setStatut(null);
        toast.success("Statut mis à jour", STATUTS_UTILISATEUR[statut].label, {
          duration: 3000,
        });
        onUpdated();
        handleClick();
      } catch (error) {
        toast.error("Échec", error instanceof Error ? error.message : "Erreur");
        setStatut(null);
      } finally {
        setBusy(false);
      }
    }
  };
  const lancerDelete = async () => {
    if (personne) {
      setBusy(true);
      try {
        await utilisateursApi.delete(personne.utilisateur_id);
        toast.success("Utilisateur supprimé", formatNomUtilisateur(personne), {
          duration: 3000,
        });
        onUpdated();
        handleClick();
      } catch (error) {
        toast.error("Échec", error instanceof Error ? error.message : "Erreur");
        setSuppressionDemandee(false);
      } finally {
        setBusy(false);
      }
    }
  };
  const tabs = useMemo(
    () => [
      {
        id: "details",
        label: "Profil",
        icon: User,
      },
      {
        id: "permissions",
        label: "Permissions",
        icon: Shield,
      },
      {
        id: "sessions",
        label: "Sessions",
        icon: Monitor,
      },
      {
        id: "actions",
        label: "Actions",
        icon: Zap,
      },
    ],
    [],
  );
  if (!valeur) {
    return null;
  }
  const personne2 = personne;
  const largeurPanneau = isMobile ? "100vw" : `${DRAWER_WIDTH}px`;
  const decalagePanneau = isMobile ? "100vw" : `${DRAWER_WIDTH}px`;
  return createPortal(
    <>
      <div
        onClick={handleClick}
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: FADE_MS,
          background: fermeture ? "transparent" : "var(--color-overlay)",
          transition: `background ${SLIDE_MS}ms var(--ease-ui)`,
          pointerEvents: fermeture ? "none" : "auto",
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          personne2
            ? `Utilisateur ${formatNomUtilisateur(personne2)}`
            : "Détail utilisateur"
        }
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: largeurPanneau,
          zIndex: TABLE_MIN_WIDTH,
          background: "var(--color-white)",
          borderLeft: isMobile ? "none" : "1px solid var(--color-border)",
          boxShadow: "var(--shadow-xl)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transform: fermeture
            ? `translateX(${decalagePanneau})`
            : "translateX(0)",
          transition: `transform ${SLIDE_MS}ms cubic-bezier(0.32,0,0.15,1)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "var(--spacing-3)",
            padding: isMobile
              ? "var(--spacing-4) var(--spacing-3)"
              : "var(--spacing-4) var(--spacing-5)",
            borderBottom: personne2
              ? "none"
              : "1px solid var(--color-border-subtle)",
            flexShrink: 0,
          }}
        >
          {chargement || !personne2 ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                color: "var(--color-text-muted)",
                minHeight: 52,
                flex: 1,
              }}
            >
              <LoaderCircle
                size={16}
                className="u-spin"
                style={{
                  color: "var(--color-primary)",
                }}
              />
              <span
                style={{
                  fontSize: "var(--text-md)",
                }}
              >
                Chargement…
              </span>
            </div>
          ) : (
            <>
              <Avatar
                seed={personne2.utilisateur_id}
                name={formatNomUtilisateur(personne2)}
                src={personne2.photo_profil}
                size={48}
                alt={formatNomUtilisateur(personne2)}
              />
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 800,
                    color: "var(--color-text)",
                    lineHeight: "var(--leading-tight)",
                  }}
                >
                  {formatNomUtilisateur(personne2)}
                </div>
                <div
                  style={{
                    fontSize: "var(--text-sm)",
                    color: "var(--color-text-muted)",
                    marginTop: 2,
                  }}
                >
                  {personne2.email}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                    flexWrap: "wrap",
                    marginTop: "var(--spacing-2)",
                  }}
                >
                  <RoleBadge
                    role={personne2.role}
                    estProprietaire={personne2.est_proprietaire}
                  />
                  <UtilisateurStatutBadge statut={personne2.statut} />
                </div>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={handleClick}
            aria-label="Fermer"
            style={{
              width: isMobile ? "var(--touch-target)" : 32,
              height: isMobile ? "var(--touch-target)" : 32,
              minWidth: isMobile ? "var(--touch-target)" : 32,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface)",
              color: "var(--color-text-muted)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <X size={14} />
          </button>
        </div>
        {personne2 && (
          <Tabs
            tabs={tabs}
            activeId={activeId}
            onChange={(valeur) => {
              setActiveId(valeur);
              setSuppressionDemandee(false);
              setStatut(null);
            }}
            variant="folder"
            padded
            isMobile={isMobile}
          />
        )}
        <div
          className="scroll-thin-auto"
          style={{
            flex: 1,
            minHeight: 0,
            padding: isMobile
              ? "var(--spacing-3)"
              : "var(--spacing-4) var(--spacing-5)",
            overflowY: "auto",
          }}
        >
          {chargement && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: "var(--spacing-3)",
                paddingTop: "var(--spacing-10)",
              }}
            >
              <LoaderCircle
                size={28}
                className="u-spin"
                style={{
                  color: "var(--color-primary)",
                }}
              />
              <p
                style={{
                  fontSize: "var(--text-base)",
                  color: "var(--color-text-muted)",
                }}
              >
                Chargement…
              </p>
            </div>
          )}
          {!chargement && personne2 && activeId === "details" && (
            <div>
              {personne2.tentatives_connexion >= 3 && (
                <div
                  className="ui-alert ui-alert--warn"
                  style={{
                    marginBottom: "var(--spacing-3)",
                  }}
                >
                  <span className="ui-alert__icon">
                    <CircleAlert size={14} />
                  </span>
                  <div className="ui-alert__body">
                    <div className="ui-alert__title">
                      {personne2.tentatives_connexion}
                      {" tentative(s) de connexion échouée(s)"}
                    </div>
                    {personne2.bloque_jusqu_a && (
                      <div>
                        {"Bloqué jusqu'à : "}
                        {formatDateHeure(personne2.bloque_jusqu_a)}
                      </div>
                    )}
                  </div>
                </div>
              )}
              <InfoRow
                label="Email"
                value={personne2.email}
                icon={<Mail size={13} />}
              />
              <InfoRow
                label="Téléphone"
                value={personne2.telephone}
                icon={<Phone size={13} />}
              />
              <InfoRow
                label="Rôle"
                value={
                  <RoleBadge
                    role={personne2.role}
                    estProprietaire={personne2.est_proprietaire}
                  />
                }
              />
              <InfoRow
                label="Statut"
                value={<UtilisateurStatutBadge statut={personne2.statut} />}
              />
              <InfoRow
                label="Créé le"
                value={formatDateSimple(personne2.date_creation)}
                icon={<Clock size={13} />}
              />
              <InfoRow
                label="Dernière connexion"
                value={formatDateHeure(personne2.derniere_connexion)}
                icon={<Clock size={13} />}
              />
              {personne2.role === "medecin" && (
                <>
                  <InfoRow
                    label="Spécialité"
                    value={personne2.nom_specialite}
                    icon={<Stethoscope size={13} />}
                  />
                  <InfoRow label="N° d'ordre" value={personne2.numero_ordre} />
                  <InfoRow
                    label="Tarif consultation"
                    value={
                      personne2.tarif_consultation != null
                        ? `${personne2.tarif_consultation.toLocaleString("fr-DZ")} DA`
                        : "—"
                    }
                  />
                </>
              )}
              {personne2.role === "assistant" && (
                <InfoRow label="Poste" value={personne2.poste} />
              )}
            </div>
          )}
          {!chargement &&
            personne2 &&
            activeId === "permissions" &&
            (personne2.est_proprietaire ? (
              <div
                style={{
                  padding: "var(--spacing-4)",
                  borderRadius: "var(--radius-lg)",
                  background: "var(--color-primary-light)",
                  border: "1.5px solid var(--color-primary-xl)",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-3)",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "var(--radius-lg)",
                    background: "var(--color-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Shield
                    size={20}
                    style={{
                      color: "#fff",
                    }}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "var(--text-md)",
                      fontWeight: 800,
                      color: "var(--color-primary)",
                    }}
                  >
                    Accès total
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    Le propriétaire a toutes les permissions. Elles ne peuvent
                    pas être restreintes.
                  </div>
                </div>
              </div>
            ) : (
              <PermissionsPanel
                userId={personne2.utilisateur_id}
                isMobile={isMobile}
              />
            ))}
          {!chargement && personne2 && activeId === "sessions" && (
            <SessionsPanel
              userId={personne2.utilisateur_id}
              onRevoke={onUpdated}
              isMobile={isMobile}
            />
          )}
          {!chargement && personne2 && activeId === "actions" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-2)",
              }}
            >
              <ActionTile
                color="var(--color-warn)"
                bg="var(--color-warn-bg)"
                border="var(--color-warn-border)"
                icon={<PenLine size={16} />}
                label="Modifier le profil"
                sublabel="Nom, prénom, téléphone, spécialité, tarif"
                onClick={handleClick2}
                disabled={busy}
              />
              <ActionTile
                color="var(--color-primary)"
                bg="var(--color-primary-light)"
                border="var(--color-primary-xl)"
                icon={<Key size={16} />}
                label="Réinitialiser le mot de passe"
                sublabel="Révoque toutes les sessions actives"
                onClick={handleClick3}
                disabled={busy}
              />
              <SectionDivider label="Statut" />
              {personne2.statut !== "actif" && (
                <ActionTile
                  color="var(--color-success)"
                  bg="var(--color-success-bg)"
                  border="var(--color-success-border)"
                  icon={
                    busy ? (
                      <LoaderCircle size={16} className="u-spin" />
                    ) : (
                      <LockOpen size={16} />
                    )
                  }
                  label="Activer le compte"
                  sublabel="Permet à l'utilisateur de se connecter"
                  onClick={() => {
                    lancerUpdateStatut("actif");
                  }}
                  disabled={busy}
                />
              )}
              {personne2.statut === "actif" && !personne2.est_proprietaire && (
                <ActionTile
                  color="var(--color-warn)"
                  bg="var(--color-warn-bg)"
                  border="var(--color-warn-border)"
                  icon={
                    busy ? (
                      <LoaderCircle size={16} className="u-spin" />
                    ) : (
                      <UserX size={16} />
                    )
                  }
                  label="Désactiver le compte"
                  sublabel="Révoque les sessions et bloque l'accès"
                  onClick={() => setStatut("inactif")}
                  disabled={busy}
                />
              )}
              {personne2.statut !== "bloque" && !personne2.est_proprietaire && (
                <ActionTile
                  color="var(--color-danger)"
                  bg="var(--color-danger-bg)"
                  border="var(--color-danger-border)"
                  icon={
                    busy ? (
                      <LoaderCircle size={16} className="u-spin" />
                    ) : (
                      <Lock size={16} />
                    )
                  }
                  label="Bloquer le compte"
                  sublabel="Accès immédiatement refusé"
                  onClick={() => setStatut("bloque")}
                  disabled={busy}
                />
              )}
              {!personne2.est_proprietaire && (
                <>
                  <SectionDivider label="Zone de danger" />
                  {suppressionDemandee ? (
                    <SuppressionConfirm
                      nom={formatNomUtilisateur(personne2)}
                      loading={busy}
                      onConfirm={() => {
                        lancerDelete();
                      }}
                      onCancel={() => setSuppressionDemandee(false)}
                    />
                  ) : (
                    <ActionTile
                      color="var(--color-danger)"
                      bg="var(--color-danger-bg)"
                      border="var(--color-danger-border)"
                      icon={<Trash2 size={16} />}
                      label="Supprimer l'utilisateur"
                      sublabel="Soft delete irréversible"
                      onClick={() => setSuppressionDemandee(true)}
                      disabled={busy}
                    />
                  )}
                </>
              )}
              {personne2.est_proprietaire && (
                <div
                  style={{
                    padding: "var(--spacing-3)",
                    borderRadius: "var(--radius-md)",
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    fontSize: "var(--text-sm)",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                  }}
                >
                  <UserCheck
                    size={14}
                    style={{
                      color: "var(--color-primary)",
                      flexShrink: 0,
                    }}
                  />
                  Le propriétaire du cabinet ne peut pas être supprimé ni
                  désactivé.
                </div>
              )}
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--spacing-2)",
            padding: isMobile
              ? "var(--spacing-3)"
              : "var(--spacing-3) var(--spacing-5)",
            borderTop: "1px solid var(--color-border-subtle)",
            flexShrink: 0,
            background: "var(--color-surface-raised)",
          }}
        >
          <button
            type="button"
            onClick={handleClick}
            style={userSecondaryButton}
          >
            Fermer
          </button>
          {personne2 && (
            <div
              style={{
                display: "flex",
                gap: "var(--spacing-2)",
              }}
            >
              <button
                type="button"
                onClick={handleClick2}
                disabled={busy}
                style={{
                  ...userButtonBase,
                  height: "var(--btn-h-md)",
                  padding: "0 var(--spacing-3)",
                  background: "var(--color-warn-bg)",
                  color: "var(--color-warn)",
                  border: "1px solid var(--color-warn-border)",
                  opacity: busy ? 0.6 : 1,
                  gap: "var(--spacing-1)",
                }}
              >
                <PenLine size={13} />
                Modifier
              </button>
            </div>
          )}
        </div>
      </div>
      {statut && personne2 && (
        <ConfirmDialog
          title={
            statut === "bloque"
              ? "Bloquer ce compte ?"
              : "Désactiver ce compte ?"
          }
          message={
            <>
              <strong>{formatNomUtilisateur(personne2)}</strong>{" "}
              {statut === "bloque"
                ? "ne pourra plus se connecter. Toutes ses sessions actives seront immédiatement révoquées."
                : "perdra l’accès à la plateforme jusqu’à sa réactivation. Toutes ses sessions actives seront révoquées."}
            </>
          }
          confirmLabel={statut === "bloque" ? "Bloquer" : "Désactiver"}
          cancelLabel="Annuler"
          variant={statut === "bloque" ? "danger" : "warn"}
          busy={busy}
          onConfirm={() => {
            lancerUpdateStatut(statut);
          }}
          onCancel={() => {
            if (!busy) {
              setStatut(null);
            }
          }}
        />
      )}
    </>,
    document.body,
  );
};
