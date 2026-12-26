import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, LoaderCircle, X } from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { FormField, getUserInputStyle } from "./UtilisateursFields.jsx";
import {
  OPTIONS_TITRE,
  Z_DRAWER,
  Z_DRAWER_OVERLAY,
  formatNomUtilisateur,
  useBodyScrollLock,
  useOnEscape,
  userPrimaryButton,
  userSecondaryButton,
} from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const EditUtilisateurModal = ({
  user,
  isOpen,
  onClose,
  onSaved,
  isMobile,
}) => {
  const toast = useToast();
  const [nom, setNom] = useState(user.nom);
  const [prenom, setPrenom] = useState(user.prenom);
  const [telephone, setTelephone] = useState(user.telephone ?? "");
  const [titre, setTitre] = useState(user.titre ?? "Dr");
  const [nDOrdre, setNDOrdre] = useState(user.numero_ordre ?? "");
  const [poste, setPoste] = useState(user.poste ?? "secretaire");
  const [enregistrement, setEnregistrement] = useState(false);
  const [soumis, setSoumis] = useState(false);
  useBodyScrollLock(isOpen);
  useOnEscape(isOpen, onClose);
  useEffect(() => {
    if (isOpen) {
      setNom(user.nom);
      setPrenom(user.prenom);
      setTelephone(user.telephone ?? "");
      setTitre(user.titre ?? "Dr");
      setNDOrdre(user.numero_ordre ?? "");
      setPoste(user.poste ?? "secretaire");
      setSoumis(false);
    }
  }, [isOpen, user]);
  const erreurNom = soumis && !nom.trim() ? "Nom requis" : "";
  const erreurPrenom = soumis && !prenom.trim() ? "Prénom requis" : "";
  const estMedecin = user.role === "medecin";
  const lancerUpdate = async () => {
    setSoumis(true);
    if (!(!nom.trim() || !prenom.trim())) {
      setEnregistrement(true);
      try {
        const objet = {
          nom: nom.trim(),
          prenom: prenom.trim(),
          telephone: telephone.trim() || undefined,
          ...(estMedecin
            ? {
                titre,
                numero_ordre: nDOrdre.trim() || undefined,
              }
            : {
                poste: poste.trim() || "secretaire",
              }),
        };
        await utilisateursApi.update(user.utilisateur_id, objet);
        toast.success("Profil mis à jour", `${prenom.trim()} ${nom.trim()}`, {
          duration: 4000,
        });
        onSaved();
        onClose();
      } catch (error) {
        toast.error("Échec", error instanceof Error ? error.message : "Erreur");
      } finally {
        setEnregistrement(false);
      }
    }
  };
  return isOpen
    ? createPortal(
        <>
          <div
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              background: "var(--color-overlay)",
              zIndex: Z_DRAWER_OVERLAY,
              animation: "anim-overlay-in 0.2s var(--ease-out) both",
            }}
          />
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: Z_DRAWER,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: isMobile ? 12 : 24,
              pointerEvents: "none",
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="user-edit-title"
              onClick={(event) => event.stopPropagation()}
              style={{
                width: isMobile ? "100%" : 540,
                maxWidth: "100%",
                maxHeight: "100%",
                background: "var(--color-white)",
                borderRadius: "var(--radius-xl)",
                boxShadow: "var(--shadow-2xl)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                animation: "anim-scale-in 0.2s var(--ease-spring) both",
                pointerEvents: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-5) var(--spacing-6)",
                  borderBottom: "1px solid var(--color-border)",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-3)",
                  }}
                >
                  <Avatar
                    seed={user.utilisateur_id}
                    name={formatNomUtilisateur(user)}
                    src={user.photo_profil}
                    size={40}
                    alt={formatNomUtilisateur(user)}
                  />
                  <div>
                    <h2
                      id="user-edit-title"
                      style={{
                        fontSize: "var(--text-xl)",
                        fontWeight: 800,
                        color: "var(--color-text)",
                        fontFamily: "var(--font-heading)",
                        margin: 0,
                      }}
                    >
                      Modifier le profil
                    </h2>
                    <p
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-muted)",
                        margin: 0,
                        marginTop: 2,
                      }}
                    >
                      {formatNomUtilisateur(user)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer"
                  style={{
                    width: isMobile ? "var(--touch-target)" : 36,
                    height: isMobile ? "var(--touch-target)" : 36,
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              <div
                className="scroll-thin-auto"
                style={{
                  flex: 1,
                  overflowY: "auto",
                  minHeight: 0,
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-5) var(--spacing-6)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--spacing-4)",
                }}
              >
                <FormField label="Email">
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    style={getUserInputStyle(false, true)}
                  />
                </FormField>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isMobile
                      ? "1fr"
                      : estMedecin
                        ? "100px 1fr 1fr"
                        : "1fr 1fr",
                    gap: "var(--spacing-3)",
                  }}
                >
                  {estMedecin && (
                    <FormField label="Titre">
                      <Select
                        value={titre}
                        onChange={(valeur) => setTitre(valeur)}
                        options={OPTIONS_TITRE}
                        isMobile={isMobile}
                      />
                    </FormField>
                  )}
                  <FormField label="Nom" required error={erreurNom}>
                    <input
                      type="text"
                      value={nom}
                      onChange={(event) => setNom(event.target.value)}
                      style={getUserInputStyle(!!erreurNom)}
                    />
                  </FormField>
                  <FormField label="Prénom" required error={erreurPrenom}>
                    <input
                      type="text"
                      value={prenom}
                      onChange={(event) => setPrenom(event.target.value)}
                      style={getUserInputStyle(!!erreurPrenom)}
                    />
                  </FormField>
                </div>
                <FormField label="Téléphone">
                  <input
                    type="tel"
                    value={telephone}
                    onChange={(event) => setTelephone(event.target.value)}
                    placeholder="+213 XX XX XX XX"
                    style={getUserInputStyle()}
                  />
                </FormField>
                {estMedecin && (
                  <FormField label="N° d'ordre">
                    <input
                      type="text"
                      value={nDOrdre}
                      onChange={(event) => setNDOrdre(event.target.value)}
                      placeholder="12345-ALG"
                      style={getUserInputStyle()}
                    />
                  </FormField>
                )}
                {!estMedecin && (
                  <FormField label="Poste">
                    <input
                      type="text"
                      value={poste}
                      onChange={(event) => setPoste(event.target.value)}
                      style={getUserInputStyle()}
                    />
                  </FormField>
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: isMobile
                    ? "var(--spacing-4)"
                    : "var(--spacing-4) var(--spacing-6)",
                  borderTop: "1px solid var(--color-border)",
                  flexShrink: 0,
                  background: "var(--color-surface-raised)",
                }}
              >
                <button
                  type="button"
                  onClick={onClose}
                  disabled={enregistrement}
                  style={{
                    ...userSecondaryButton,
                    opacity: enregistrement ? 0.5 : 1,
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    lancerUpdate();
                  }}
                  disabled={enregistrement}
                  style={{
                    ...userPrimaryButton,
                    opacity: enregistrement ? 0.5 : 1,
                    gap: "var(--spacing-2)",
                  }}
                >
                  {enregistrement ? (
                    <>
                      <LoaderCircle size={14} className="u-spin" />
                      Enregistrement…
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      Enregistrer
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body,
      )
    : null;
};
