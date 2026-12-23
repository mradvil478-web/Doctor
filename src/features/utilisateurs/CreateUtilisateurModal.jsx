import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
  Stethoscope,
  User,
  Users,
  X,
} from "lucide-react";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { PasswordStrength, evaluerMotDePasse } from "./PasswordStrength.jsx";
import { FormField, getUserInputStyle } from "./UtilisateursFields.jsx";
import {
  OPTIONS_ROLE,
  OPTIONS_TITRE,
  Z_DRAWER,
  Z_DRAWER_OVERLAY,
  useBodyScrollLock,
  useOnEscape,
  userPrimaryButton,
  userSecondaryButton,
} from "./utilisateursUtils.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const CreateUtilisateurModal = ({
  isOpen,
  onClose,
  onCreated,
  specialites,
  isMobile,
}) => {
  const toast = useToast();
  const [role, setRole] = useState("medecin");
  const [titre, setTitre] = useState("Dr");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [specialiteId, setSpecialiteId] = useState("");
  const [nDOrdre, setNDOrdre] = useState("");
  const [poste, setPoste] = useState("secretaire");
  const [motDePasse, setMotDePasse] = useState("");
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);
  const [soumis, setSoumis] = useState(false);
  useBodyScrollLock(isOpen);
  useOnEscape(isOpen, onClose);
  const reinitialiser = useCallback(() => {
    setRole("medecin");
    setTitre("Dr");
    setNom("");
    setPrenom("");
    setEmail("");
    setTelephone("");
    setSpecialiteId("");
    setNDOrdre("");
    setPoste("secretaire");
    setMotDePasse("");
    setMotDePasseVisible(false);
    setSoumis(false);
  }, []);
  const handleClick = useCallback(() => {
    reinitialiser();
    onClose();
  }, [reinitialiser, onClose]);
  const options = useMemo(
    () =>
      specialites.map((specialite) => ({
        value: specialite.specialite_id,
        label: specialite.nom_specialite,
      })),
    [specialites],
  );
  const resultat = evaluerMotDePasse(motDePasse);
  const erreurNom = soumis && !nom.trim() ? "Nom requis" : "";
  const erreurPrenom = soumis && !prenom.trim() ? "Prénom requis" : "";
  const erreurEmail = soumis && !email.trim() ? "Email requis" : "";
  const erreurSpecialite =
    soumis && role === "medecin" && !specialiteId
      ? "Spécialité requise pour un médecin"
      : "";
  const erreurMotDePasse =
    soumis && resultat.score < 5 ? "Mot de passe insuffisant" : "";
  const nonEnregistrement = !enregistrement;
  const lancerCreate = async () => {
    setSoumis(true);
    if (
      !(!nom.trim() || !prenom.trim() || !email.trim() || resultat.score < 5) &&
      !(role === "medecin" && !specialiteId)
    ) {
      setEnregistrement(true);
      try {
        const objet = {
          nom: nom.trim(),
          prenom: prenom.trim(),
          email: email.trim().toLowerCase(),
          mot_de_passe: motDePasse,
          role,
          telephone: telephone.trim() || undefined,
          ...(role === "medecin"
            ? {
                specialite_id: specialiteId,
                titre,
                numero_ordre: nDOrdre.trim() || undefined,
              }
            : {
                poste: poste.trim() || "secretaire",
              }),
        };
        await utilisateursApi.create(objet);
        toast.success(
          "Utilisateur créé",
          `${titre} ${prenom.trim()} ${nom.trim()} a été créé.`,
          {
            duration: 4000,
          },
        );
        onCreated();
        handleClick();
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
            onClick={handleClick}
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
              aria-labelledby="user-create-title"
              onClick={(event) => event.stopPropagation()}
              style={{
                width: isMobile ? "100%" : 600,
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
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: "var(--radius-lg)",
                      background: "var(--color-primary-light)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Users
                      size={20}
                      style={{
                        color: "var(--color-primary)",
                      }}
                    />
                  </div>
                  <div>
                    <h2
                      id="user-create-title"
                      style={{
                        fontSize: "var(--text-xl)",
                        fontWeight: 800,
                        color: "var(--color-text)",
                        fontFamily: "var(--font-heading)",
                        margin: 0,
                      }}
                    >
                      Nouvel utilisateur
                    </h2>
                    <p
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-muted)",
                        margin: 0,
                        marginTop: 2,
                      }}
                    >
                      Médecin ou assistant
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClick}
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
                <FormField label="Rôle" required>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "var(--spacing-2)",
                    }}
                  >
                    {OPTIONS_ROLE.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setRole(item.value)}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "var(--spacing-1)",
                          padding: "var(--spacing-3)",
                          borderRadius: "var(--radius-md)",
                          cursor: "pointer",
                          border: `2px solid ${role === item.value ? "var(--color-primary)" : "var(--color-border)"}`,
                          background:
                            role === item.value
                              ? "var(--color-primary-light)"
                              : "transparent",
                          color:
                            role === item.value
                              ? "var(--color-primary)"
                              : "var(--color-text-secondary)",
                          fontFamily: "inherit",
                          transition: "all var(--duration-fast) var(--ease-ui)",
                        }}
                      >
                        {item.value === "medecin" ? (
                          <Stethoscope size={18} />
                        ) : (
                          <User size={18} />
                        )}
                        <span
                          style={{
                            fontSize: "var(--text-sm)",
                            fontWeight: 700,
                          }}
                        >
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </FormField>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isMobile
                      ? "1fr"
                      : role === "medecin"
                        ? "100px 1fr 1fr"
                        : "1fr 1fr",
                    gap: "var(--spacing-3)",
                  }}
                >
                  {role === "medecin" && (
                    <FormField label="Titre" required>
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
                      placeholder="Benali"
                      style={getUserInputStyle(!!erreurNom)}
                    />
                  </FormField>
                  <FormField label="Prénom" required error={erreurPrenom}>
                    <input
                      type="text"
                      value={prenom}
                      onChange={(event) => setPrenom(event.target.value)}
                      placeholder="Karim"
                      style={getUserInputStyle(!!erreurPrenom)}
                    />
                  </FormField>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
                    gap: "var(--spacing-3)",
                  }}
                >
                  <FormField label="Email" required error={erreurEmail}>
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="karim.benali@cabinet.dz"
                      style={getUserInputStyle(!!erreurEmail)}
                    />
                  </FormField>
                  <FormField label="Téléphone">
                    <input
                      type="tel"
                      value={telephone}
                      onChange={(event) => setTelephone(event.target.value)}
                      placeholder="+213 XX XX XX XX"
                      style={getUserInputStyle()}
                    />
                  </FormField>
                </div>
                {role === "medecin" && (
                  <>
                    <FormField
                      label="Spécialité"
                      required
                      error={erreurSpecialite}
                    >
                      <Select
                        value={specialiteId}
                        onChange={setSpecialiteId}
                        options={options}
                        placeholder="Sélectionner une spécialité"
                        hasError={!!erreurSpecialite}
                        isMobile={isMobile}
                        icon={<Stethoscope size={14} />}
                      />
                    </FormField>
                    <FormField label="N° d'ordre" hint="Optionnel">
                      <input
                        type="text"
                        value={nDOrdre}
                        onChange={(event) => setNDOrdre(event.target.value)}
                        placeholder="ex: 12345-ALG"
                        style={getUserInputStyle()}
                      />
                    </FormField>
                  </>
                )}
                {role === "assistant" && (
                  <FormField label="Poste">
                    <input
                      type="text"
                      value={poste}
                      onChange={(event) => setPoste(event.target.value)}
                      placeholder="Secrétaire médical(e)"
                      style={getUserInputStyle()}
                    />
                  </FormField>
                )}
                <FormField
                  label="Mot de passe"
                  required
                  error={erreurMotDePasse}
                  hint="Min. 12 caractères, majuscule, minuscule, chiffre, spécial"
                >
                  <div
                    style={{
                      position: "relative",
                    }}
                  >
                    <input
                      type={motDePasseVisible ? "text" : "password"}
                      value={motDePasse}
                      onChange={(event) => setMotDePasse(event.target.value)}
                      placeholder="••••••••••••"
                      style={{
                        ...getUserInputStyle(!!erreurMotDePasse),
                        paddingRight: 44,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setMotDePasseVisible((prev) => !prev)}
                      style={{
                        position: "absolute",
                        right: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--color-text-muted)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      {motDePasseVisible ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                  {motDePasse && <PasswordStrength password={motDePasse} />}
                </FormField>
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
                  onClick={handleClick}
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
                    lancerCreate();
                  }}
                  disabled={!nonEnregistrement}
                  style={{
                    ...userPrimaryButton,
                    opacity: nonEnregistrement ? 1 : 0.5,
                    cursor: nonEnregistrement ? "pointer" : "not-allowed",
                    gap: "var(--spacing-2)",
                  }}
                >
                  {enregistrement ? (
                    <>
                      <LoaderCircle size={14} className="u-spin" />
                      Création…
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      Créer l'utilisateur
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
