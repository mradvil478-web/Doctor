import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CircleAlert,
  Droplet,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import { createPatient, updatePatient } from "../../services/patientsApi.js";
import { GROUPES_SANGUINS, RHESUS, SEXES } from "../../utils/patientDisplay.js";

const EMPTY_PATIENT_FORM = {
  avatar_seed: "",
  nom: "",
  prenom: "",
  date_naissance: "",
  sexe: "M",
  telephone: "",
  email: "",
  adresse: "",
  profession: "",
  situation_familiale: "",
  groupe_sanguin: "",
  rhesus: "",
  contact_urgence_nom: "",
  contact_urgence_telephone: "",
  notes_administratives: "",
};

function toDateInput(texte) {
  return texte
    ? texte.includes("T")
      ? texte.split("T")[0]
      : texte.trim()
    : "";
}

function patientToForm(patient) {
  return {
    avatar_seed: patient.avatar_seed ?? "",
    nom: patient.nom ?? "",
    prenom: patient.prenom ?? "",
    date_naissance: toDateInput(patient.date_naissance),
    sexe: patient.sexe,
    telephone: patient.telephone ?? "",
    email: patient.email ?? "",
    adresse: patient.adresse ?? "",
    profession: patient.profession ?? "",
    situation_familiale: patient.situation_familiale ?? "",
    groupe_sanguin: patient.groupe_sanguin ?? "",
    rhesus: patient.rhesus ?? "",
    contact_urgence_nom: patient.contact_urgence_nom ?? "",
    contact_urgence_telephone: patient.contact_urgence_telephone ?? "",
    notes_administratives: patient.notes_administratives ?? "",
  };
}

function patientToSummary(patient) {
  return {
    patient_id: patient.patient_id,
    numero_dossier: patient.numero_dossier,
    nom: patient.nom,
    prenom: patient.prenom,
    date_naissance: patient.date_naissance,
    sexe: patient.sexe,
    telephone: patient.telephone,
    statut: patient.statut,
    date_creation: patient.date_creation,
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateDateNaissance(texte) {
  if (!texte) {
    return null;
  }
  const party = texte.includes("T") ? texte.split("T")[0] : texte.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(party)) {
    return null;
  }
  const date = new Date(`${party}T00:00:00`);
  return isNaN(date.getTime()) ? null : date;
}

function validatePatientForm(patient) {
  const patient2 = {};
  if (!patient.nom.trim()) {
    patient2.nom = "Le nom est requis.";
  }
  if (!patient.prenom.trim()) {
    patient2.prenom = "Le prénom est requis.";
  }
  if (!patient.date_naissance) {
    patient2.date_naissance = "La date de naissance est requise.";
  } else {
    const resultat = validateDateNaissance(patient.date_naissance);
    if (resultat) {
      if (resultat.getTime() > Date.now()) {
        patient2.date_naissance = "La date ne peut pas être dans le futur.";
      }
    } else {
      patient2.date_naissance = "Date invalide.";
    }
  }
  if (patient.email.trim() && !EMAIL_REGEX.test(patient.email.trim())) {
    patient2.email = "Adresse email invalide.";
  }
  if (
    patient.telephone.trim() &&
    patient.telephone.trim().replace(/[\s.\-+]/g, "").length < 8
  ) {
    patient2.telephone = "Numéro de téléphone trop court.";
  }
  return patient2;
}

function formToPayload(patient) {
  const patient2 = {
    nom: patient.nom.trim(),
    prenom: patient.prenom.trim(),
    date_naissance: toDateInput(patient.date_naissance),
    sexe: patient.sexe,
  };
  if (patient.telephone.trim()) {
    patient2.telephone = patient.telephone.trim();
  }
  if (patient.email.trim()) {
    patient2.email = patient.email.trim();
  }
  if (patient.adresse.trim()) {
    patient2.adresse = patient.adresse.trim();
  }
  if (patient.profession.trim()) {
    patient2.profession = patient.profession.trim();
  }
  if (patient.situation_familiale.trim()) {
    patient2.situation_familiale = patient.situation_familiale.trim();
  }
  if (patient.groupe_sanguin) {
    patient2.groupe_sanguin = patient.groupe_sanguin;
  }
  if (patient.rhesus) {
    patient2.rhesus = patient.rhesus;
  }
  if (patient.contact_urgence_nom.trim()) {
    patient2.contact_urgence_nom = patient.contact_urgence_nom.trim();
  }
  if (patient.contact_urgence_telephone.trim()) {
    patient2.contact_urgence_telephone =
      patient.contact_urgence_telephone.trim();
  }
  if (patient.notes_administratives.trim()) {
    patient2.notes_administratives = patient.notes_administratives.trim();
  }
  if (patient.avatar_seed) {
    patient2.avatar_seed = patient.avatar_seed;
  }
  return patient2;
}

const fieldLabelStyle = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  color: "var(--color-text-faint)",
  marginBottom: 5,
};

const fieldInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text)",
  fontSize: "var(--text-md)",
  fontFamily: "inherit",
  outline: "none",
  transition:
    "border-color var(--duration-fast) var(--ease-ui), box-shadow var(--duration-fast) var(--ease-ui)",
};

const fieldErrorStyle = {
  borderColor: "var(--color-danger)",
};

const PatientField = ({ label, required, icon, error, children, span }) => (
  <div
    style={{
      gridColumn: span ? "1 / -1" : undefined,
      minWidth: 0,
    }}
  >
    <label style={fieldLabelStyle}>
      {icon}
      {label}
      {required && (
        <span
          style={{
            color: "var(--color-danger)",
          }}
        >
          *
        </span>
      )}
    </label>
    {children}
    {error && (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          marginTop: 4,
          fontSize: "var(--text-xs)",
          color: "var(--color-danger)",
        }}
      >
        <CircleAlert
          size={11}
          style={{
            flexShrink: 0,
          }}
        />
        {error}
      </div>
    )}
  </div>
);

const PatientFormSection = ({ children }) => (
  <div
    style={{
      fontSize: "var(--text-sm)",
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "0.06em",
      color: "var(--color-primary)",
      marginBottom: "var(--spacing-3)",
      paddingBottom: "var(--spacing-2)",
      borderBottom: "1px solid var(--color-border-subtle)",
    }}
  >
    {children}
  </div>
);

export const PatientFormModal = ({
  mode,
  patient,
  onClose,
  onSaved,
  isMobile,
}) => {
  const toast = useToast();
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  const [patient2, setPatient] = useState(() =>
    mode === "edit" && patient ? patientToForm(patient) : EMPTY_PATIENT_FORM,
  );
  const [erreurs, setErreurs] = useState({});
  const [disableClose, setDisableClose] = useState(false);
  const [lotAvatars, setLotAvatars] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    setIsOpen(true);
  }, []);
  const handleClick = useCallback(() => {
    if (!disableClose) {
      setIsOpen(false);
    }
  }, [disableClose]);
  const changerChamp = useCallback((valeur, valeur2) => {
    setPatient((prev) => ({
      ...prev,
      [valeur]: valeur2,
    }));
    setErreurs((prev) =>
      prev[valeur]
        ? {
            ...prev,
            [valeur]: undefined,
          }
        : prev,
    );
  }, []);
  const titre = mode === "create" ? "Nouveau patient" : "Modifier le patient";
  const subtitle =
    mode === "edit" && patient
      ? `${patient.nom} ${patient.prenom} · ${patient.numero_dossier}`
      : "Créer un nouveau dossier patient";
  const lancerCreatePatient = useCallback(
    async (event) => {
      event.preventDefault();
      const resultat = validatePatientForm(patient2);
      setErreurs(resultat);
      if (Object.keys(resultat).length > 0) {
        toast.error(
          "Formulaire incomplet",
          "Veuillez corriger les champs en erreur.",
        );
        return;
      }
      setDisableClose(true);
      try {
        const valeur = formToPayload(patient2);
        let patient3;
        if (mode === "create") {
          patient3 = await createPatient(valeur);
          toast.success(
            "Patient créé",
            `${patient3.nom} ${patient3.prenom} a été ajouté.`,
            {
              duration: 4000,
            },
          );
        } else {
          if (!patient) {
            throw new Error("Patient manquant pour la modification.");
          }
          patient3 = await updatePatient(patient.patient_id, valeur);
          toast.success(
            "Patient modifié",
            `${patient3.nom} ${patient3.prenom} a été mis à jour.`,
            {
              duration: 4000,
            },
          );
        }
        onSaved(patientToSummary(patient3));
        handleClick();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement.";
        toast.error("Erreur", message);
      } finally {
        setDisableClose(false);
      }
    },
    [patient2, mode, patient, onSaved, handleClick, toast],
  );
  const styleChamp = useCallback(
    (valeur) =>
      erreurs[valeur]
        ? {
            ...fieldInputStyle,
            ...fieldErrorStyle,
          }
        : fieldInputStyle,
    [erreurs],
  );
  const grilleStyle = useMemo(
    () => ({
      display: "grid",
      gridTemplateColumns: isMobile3 ? "1fr" : "1fr 1fr",
      gap: "var(--spacing-3) var(--spacing-4)",
    }),
    [isMobile3],
  );
  const options = useMemo(
    () =>
      GROUPES_SANGUINS.map((item) => ({
        value: item,
        label: item,
      })),
    [],
  );
  const options2 = useMemo(
    () =>
      RHESUS.map((item) => ({
        value: item,
        label: item,
      })),
    [],
  );
  return (
    <Modal
      variant="center"
      size="md"
      title={titre}
      subtitle={subtitle}
      icon={mode === "create" ? <UserPlus size={19} /> : <UserCog size={19} />}
      isOpen={isOpen}
      onClose={onClose}
      disableClose={disableClose}
      isMobile={isMobile3}
      as="form"
      onSubmit={(valeur) => {
        lancerCreatePatient(valeur);
      }}
      footerAlign="end"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={handleClick}
            disabled={disableClose}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            variant="primary"
            icon={<Save size={13} />}
            loading={disableClose}
            loadingLabel="Enregistrement…"
          >
            {mode === "create" ? "Créer le patient" : "Enregistrer"}
          </Button>
        </>
      }
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-6)",
        }}
      >
        <div>
          <PatientFormSection>Avatar du patient</PatientFormSection>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              flexWrap: "wrap",
              marginBottom: "var(--spacing-2)",
            }}
          >
            <span
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-muted)",
                flex: 1,
                minWidth: 180,
              }}
            >
              Choisissez un avatar DiceBear — il s'affichera dans la journée, la
              liste des patients et le dossier.
            </span>
            <button
              type="button"
              onClick={() => setLotAvatars((prev) => prev + 1)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                height: "var(--btn-h-sm, 28px)",
                padding: "0 var(--spacing-2)",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-border)",
                background: "var(--color-white)",
                color: "var(--color-text-secondary)",
                fontFamily: "inherit",
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <RefreshCw size={12} />
              {" Autres propositions"}
            </button>
          </div>
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-2)",
              flexWrap: "wrap",
            }}
            role="radiogroup"
            aria-label="Choisir un avatar DiceBear"
          >
            {Array.from(
              {
                length: 8,
              },
              (_, index) => {
                const seed = `${`${patient2.nom.trim() || patient?.nom || "Nouveau"}-${patient2.prenom.trim() || patient?.prenom || "Patient"}`}-${lotAvatars * 8 + index}`;
                const ariaChecked = patient2.avatar_seed === seed;
                return (
                  <button
                    key={seed}
                    type="button"
                    role="radio"
                    aria-checked={ariaChecked}
                    aria-label={`Avatar ${index + 1}`}
                    onClick={() => changerChamp("avatar_seed", seed)}
                    style={{
                      padding: 3,
                      borderRadius: "var(--radius-full)",
                      cursor: "pointer",
                      border: `2px solid ${ariaChecked ? "var(--color-primary)" : "var(--color-border-subtle)"}`,
                      background: ariaChecked
                        ? "var(--color-primary-light)"
                        : "var(--color-white)",
                      lineHeight: 0,
                    }}
                  >
                    <Avatar
                      seed={seed}
                      size={44}
                      bg={patient2.sexe === "F" ? "fce7f3" : "dbeafe"}
                      alt=""
                    />
                  </button>
                );
              },
            )}
          </div>
        </div>
        <div>
          <PatientFormSection>Identité</PatientFormSection>
          <div style={grilleStyle}>
            <PatientField label="Nom" required error={erreurs.nom}>
              <input
                type="text"
                value={patient2.nom}
                onChange={(event) => changerChamp("nom", event.target.value)}
                style={styleChamp("nom")}
                autoFocus={mode === "create"}
                placeholder="Benali"
              />
            </PatientField>
            <PatientField label="Prénom" required error={erreurs.prenom}>
              <input
                type="text"
                value={patient2.prenom}
                onChange={(event) => changerChamp("prenom", event.target.value)}
                style={styleChamp("prenom")}
                placeholder="Karim"
              />
            </PatientField>
            <DatePicker
              label="Date de naissance"
              required
              value={patient2.date_naissance}
              onChange={(valeur) => changerChamp("date_naissance", valeur)}
              error={erreurs.date_naissance}
              max={new Date().toISOString().slice(0, 10)}
              showAge
              isMobile={isMobile3}
            />
            <PatientField label="Sexe" required>
              <div
                style={{
                  display: "flex",
                  gap: "var(--spacing-2)",
                }}
              >
                {["M", "F"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => changerChamp("sexe", item)}
                    style={{
                      flex: 1,
                      height: "var(--btn-h-md)",
                      borderRadius: "var(--radius-md)",
                      border:
                        patient2.sexe === item
                          ? "1.5px solid var(--color-primary)"
                          : "1.5px solid var(--color-border)",
                      background:
                        patient2.sexe === item
                          ? "var(--color-primary-light)"
                          : "var(--color-white)",
                      color:
                        patient2.sexe === item
                          ? "var(--color-primary)"
                          : "var(--color-text-secondary)",
                      fontWeight: 700,
                      fontSize: "var(--text-md)",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {SEXES[item]}
                  </button>
                ))}
              </div>
            </PatientField>
          </div>
        </div>
        <div>
          <PatientFormSection>Coordonnées</PatientFormSection>
          <div style={grilleStyle}>
            <PatientField
              label="Téléphone"
              icon={<Phone size={11} />}
              error={erreurs.telephone}
            >
              <input
                type="tel"
                value={patient2.telephone}
                onChange={(event) =>
                  changerChamp("telephone", event.target.value)
                }
                style={styleChamp("telephone")}
                placeholder="0555 12 34 56"
              />
            </PatientField>
            <PatientField
              label="Email"
              icon={<Mail size={11} />}
              error={erreurs.email}
            >
              <input
                type="email"
                value={patient2.email}
                onChange={(event) => changerChamp("email", event.target.value)}
                style={styleChamp("email")}
                placeholder="nom@exemple.com"
              />
            </PatientField>
            <PatientField label="Adresse" icon={<MapPin size={11} />} span>
              <input
                type="text"
                value={patient2.adresse}
                onChange={(event) =>
                  changerChamp("adresse", event.target.value)
                }
                style={styleChamp("adresse")}
                placeholder="Rue, ville, wilaya"
              />
            </PatientField>
            <PatientField label="Profession" icon={<Building2 size={11} />}>
              <input
                type="text"
                value={patient2.profession}
                onChange={(event) =>
                  changerChamp("profession", event.target.value)
                }
                style={styleChamp("profession")}
              />
            </PatientField>
            <PatientField
              label="Situation familiale"
              icon={<Users size={11} />}
            >
              <input
                type="text"
                value={patient2.situation_familiale}
                onChange={(event) =>
                  changerChamp("situation_familiale", event.target.value)
                }
                style={styleChamp("situation_familiale")}
                placeholder="Célibataire, Marié(e)…"
              />
            </PatientField>
          </div>
        </div>
        <div>
          <PatientFormSection>Informations médicales</PatientFormSection>
          <div style={grilleStyle}>
            <Select
              label="Groupe sanguin"
              icon={<Droplet size={11} />}
              value={patient2.groupe_sanguin}
              onChange={(valeur) => changerChamp("groupe_sanguin", valeur)}
              options={options}
              placeholder="—"
              isMobile={isMobile3}
            />
            <Select
              label="Rhésus"
              value={patient2.rhesus}
              onChange={(valeur) => changerChamp("rhesus", valeur)}
              options={options2}
              placeholder="—"
              isMobile={isMobile3}
            />
          </div>
        </div>
        <div>
          <PatientFormSection>Contact d'urgence</PatientFormSection>
          <div style={grilleStyle}>
            <PatientField label="Nom du contact">
              <input
                type="text"
                value={patient2.contact_urgence_nom}
                onChange={(event) =>
                  changerChamp("contact_urgence_nom", event.target.value)
                }
                style={styleChamp("contact_urgence_nom")}
              />
            </PatientField>
            <PatientField
              label="Téléphone du contact"
              icon={<Phone size={11} />}
            >
              <input
                type="tel"
                value={patient2.contact_urgence_telephone}
                onChange={(event) =>
                  changerChamp("contact_urgence_telephone", event.target.value)
                }
                style={styleChamp("contact_urgence_telephone")}
              />
            </PatientField>
          </div>
        </div>
        <div>
          <PatientFormSection>Notes administratives</PatientFormSection>
          <PatientField label="Notes" icon={<FileText size={11} />}>
            <textarea
              value={patient2.notes_administratives}
              onChange={(event) =>
                changerChamp("notes_administratives", event.target.value)
              }
              rows={3}
              style={{
                ...styleChamp("notes_administratives"),
                height: "auto",
                padding: "var(--spacing-2) var(--spacing-3)",
                resize: "vertical",
                lineHeight: "var(--leading-normal)",
              }}
              placeholder="Informations complémentaires…"
            />
          </PatientField>
        </div>
      </div>
    </Modal>
  );
};
