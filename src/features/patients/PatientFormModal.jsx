import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Building2,
  CircleAlert,
  Droplet,
  FileText,
  Mail,
  MapPin,
  Phone,
  Save,
  TriangleAlert,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { PhotoUpload } from "../../components/ui/PhotoUpload.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import {
  createPatient,
  searchPatients,
  updatePatient,
} from "../../services/patientsApi.js";
import {
  GROUPES_SANGUINS_RHESUS,
  SITUATIONS_FAMILIALES,
  SEXES,
  joindreGroupeRhesus,
  normaliserSituationFamiliale,
  separerGroupeRhesus,
} from "../../utils/patientDisplay.js";

const EMPTY_PATIENT_FORM = {
  photo: "",
  nom: "",
  prenom: "",
  date_naissance: "",
  // Aucun sexe par défaut : un défaut implicite fausse silencieusement le
  // dossier (l'ancien formulaire enregistrait « Masculin » sans le demander).
  sexe: "",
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

/** Ordre de validation — sert aussi à cibler le premier champ en erreur. */
const ORDRE_CHAMPS = [
  "nom",
  "prenom",
  "date_naissance",
  "sexe",
  "telephone",
  "email",
  "contact_urgence_telephone",
  "notes_administratives",
];

const LABELS_CHAMPS = {
  nom: "Nom",
  prenom: "Prénom",
  date_naissance: "Date de naissance",
  sexe: "Sexe",
  telephone: "Téléphone",
  email: "Email",
  contact_urgence_telephone: "Téléphone du contact",
  notes_administratives: "Notes",
};

const CLE_BROUILLON = "smart-clinic:brouillon-patient";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toDateInput(texte) {
  return texte
    ? texte.includes("T")
      ? texte.split("T")[0]
      : texte.trim()
    : "";
}

/** Date du jour en heure locale (pas en UTC : évite un décalage d'un jour). */
function aujourdhuiIso() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function normaliserTexte(texte) {
  return String(texte ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function chiffres(texte) {
  return String(texte ?? "").replace(/\D/g, "");
}

function patientToForm(patient) {
  return {
    photo: patient.photo ?? "",
    nom: patient.nom ?? "",
    prenom: patient.prenom ?? "",
    date_naissance: toDateInput(patient.date_naissance),
    sexe: patient.sexe ?? "",
    telephone: patient.telephone ?? "",
    email: patient.email ?? "",
    adresse: patient.adresse ?? "",
    profession: patient.profession ?? "",
    situation_familiale: normaliserSituationFamiliale(
      patient.situation_familiale,
    ),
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
    photo: patient.photo ?? null,
  };
}

/** Validation d'un champ unique : sert au `blur` comme à la soumission. */
function validerChamp(nom, valeurs) {
  const valeur = String(valeurs[nom] ?? "").trim();
  switch (nom) {
    case "nom":
      if (!valeur) {
        return "Le nom est requis.";
      }
      if (valeur.length < 2) {
        return "Le nom doit contenir au moins 2 caractères.";
      }
      return null;
    case "prenom":
      if (!valeur) {
        return "Le prénom est requis.";
      }
      if (valeur.length < 2) {
        return "Le prénom doit contenir au moins 2 caractères.";
      }
      return null;
    case "date_naissance": {
      if (!valeur) {
        return "La date de naissance est requise.";
      }
      const date = new Date(`${valeur}T00:00:00`);
      if (Number.isNaN(date.getTime())) {
        return "Date invalide.";
      }
      if (date.getTime() > Date.now()) {
        return "La date ne peut pas être dans le futur.";
      }
      const limite = new Date();
      limite.setFullYear(limite.getFullYear() - 130);
      if (date < limite) {
        return "Date de naissance improbable (plus de 130 ans).";
      }
      return null;
    }
    case "sexe":
      return valeur ? null : "Indiquez le sexe du patient.";
    case "telephone":
      if (!valeur) {
        return null;
      }
      if (!/^[0-9+().\s-]+$/.test(valeur)) {
        return "Chiffres, espaces et + uniquement.";
      }
      if (chiffres(valeur).length < 8 || chiffres(valeur).length > 15) {
        return "Numéro invalide — 10 chiffres attendus, ex. 0555 12 34 56.";
      }
      return null;
    case "contact_urgence_telephone":
      if (!valeur) {
        return null;
      }
      if (chiffres(valeur).length < 8 || chiffres(valeur).length > 15) {
        return "Numéro invalide — 10 chiffres attendus.";
      }
      return null;
    case "email":
      if (!valeur) {
        return null;
      }
      return EMAIL_REGEX.test(valeur) ? null : "Adresse email invalide.";
    case "notes_administratives":
      return valeur.length > 1000
        ? "1000 caractères maximum (actuellement " + valeur.length + ")."
        : null;
    default:
      return null;
  }
}

function validerFormulaire(valeurs) {
  const resultat = {};
  for (const nom of ORDRE_CHAMPS) {
    const message = validerChamp(nom, valeurs);
    if (message) {
      resultat[nom] = message;
    }
  }
  return resultat;
}

function formToPayload(patient) {
  const charge = {
    nom: patient.nom.trim(),
    prenom: patient.prenom.trim(),
    date_naissance: toDateInput(patient.date_naissance),
    sexe: patient.sexe,
  };
  const optionnels = [
    "telephone",
    "email",
    "adresse",
    "profession",
    "situation_familiale",
    "groupe_sanguin",
    "rhesus",
    "contact_urgence_nom",
    "contact_urgence_telephone",
    "notes_administratives",
  ];
  for (const cle of optionnels) {
    const valeur = String(patient[cle] ?? "").trim();
    if (valeur) {
      charge[cle] = valeur;
    }
  }
  // Toujours envoyé (null si aucune photo) pour permettre de retirer
  // une photo existante lors d'une modification.
  charge.photo = patient.photo || null;
  return charge;
}

function lireBrouillon() {
  try {
    const brut = sessionStorage.getItem(CLE_BROUILLON);
    if (!brut) {
      return null;
    }
    const analyse = JSON.parse(brut);
    return analyse && typeof analyse === "object"
      ? { ...EMPTY_PATIENT_FORM, ...analyse }
      : null;
  } catch {
    return null;
  }
}

const PatientField = ({ id, label, required, icon, error, help, span, children }) => (
  <div
    style={{
      gridColumn: span ? "1 / -1" : undefined,
      minWidth: 0,
    }}
  >
    <label className="field-label" htmlFor={id}>
      {icon}
      {label}
      {required && (
        <span className="field-label__required" aria-hidden="true">
          *
        </span>
      )}
    </label>
    {children({
      id,
      className: "field-control",
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${id}-error` : undefined,
      "aria-required": required || undefined,
    })}
    {error ? (
      <p className="field-error" id={`${id}-error`} role="alert">
        <CircleAlert size={12} style={{ flexShrink: 0, marginTop: 1 }} />
        {error}
      </p>
    ) : (
      help && <p className="field-help">{help}</p>
    )}
  </div>
);

const PatientFormSection = ({ title, description, children, action }) => (
  <section>
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "var(--spacing-3)",
        marginBottom: "var(--spacing-3)",
        paddingBottom: "var(--spacing-2)",
        borderBottom: "1px solid var(--color-border-subtle)",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h3
          style={{
            margin: 0,
            fontSize: "var(--text-sm)",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--color-primary)",
          }}
        >
          {title}
        </h3>
        {description && (
          <p
            style={{
              margin: "3px 0 0",
              fontSize: 12,
              lineHeight: 1.4,
              color: "var(--color-text-muted)",
            }}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const PatientFormModal = ({
  mode,
  patient,
  onClose,
  onSaved,
  onOpenDossier,
  isMobile,
}) => {
  const toast = useToast();
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  const idBase = useId();
  const estEdition = mode === "edit" && !!patient;

  const valeursInitiales = useMemo(() => {
    if (estEdition) {
      return patientToForm(patient);
    }
    return lireBrouillon() ?? EMPTY_PATIENT_FORM;
  }, [estEdition, patient]);

  const [valeurs, setValeurs] = useState(valeursInitiales);
  const [erreurs, setErreurs] = useState({});
  const [touched, setTouched] = useState({});
  const [disableClose, setDisableClose] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [abandonEnCours, setAbandonEnCours] = useState(false);
  const [doublons, setDoublons] = useState([]);
  const [doublonAccepte, setDoublonAccepte] = useState(false);
  const [brouillonRestaure, setBrouillonRestaure] = useState(
    () => !estEdition && !!lireBrouillon(),
  );
  const referenceInitiale = useRef(JSON.stringify(valeursInitiales));
  const enregistreRef = useRef(false);

  useEffect(() => {
    setIsOpen(true);
  }, []);

  const modifie = useMemo(
    () => JSON.stringify(valeurs) !== referenceInitiale.current,
    [valeurs],
  );

  // Brouillon : la saisie survit à une fermeture accidentelle (appel entrant,
  // rechargement), uniquement en création.
  useEffect(() => {
    if (estEdition) {
      return;
    }
    if (!modifie) {
      sessionStorage.removeItem(CLE_BROUILLON);
      return;
    }
    try {
      sessionStorage.setItem(CLE_BROUILLON, JSON.stringify(valeurs));
    } catch {
      // quota dépassé : le brouillon est un confort, jamais un blocage.
    }
  }, [valeurs, estEdition, modifie]);

  const tenterFermeture = useCallback(() => {
    if (disableClose) {
      return;
    }
    if (enregistreRef.current || !modifie) {
      onClose();
      return;
    }
    setAbandonEnCours(true);
  }, [disableClose, modifie, onClose]);

  const confirmerAbandon = useCallback(() => {
    sessionStorage.removeItem(CLE_BROUILLON);
    setAbandonEnCours(false);
    onClose();
  }, [onClose]);

  const changerChamp = useCallback((nom, valeur) => {
    setValeurs((precedent) => ({ ...precedent, [nom]: valeur }));
    setErreurs((precedent) => {
      if (!precedent[nom]) {
        return precedent;
      }
      const suivant = { ...precedent };
      delete suivant[nom];
      return suivant;
    });
    if (["nom", "prenom", "date_naissance"].includes(nom)) {
      setDoublonAccepte(false);
    }
  }, []);

  const verifierChamp = useCallback(
    (nom) => {
      setTouched((precedent) => ({ ...precedent, [nom]: true }));
      setErreurs((precedent) => {
        const message = validerChamp(nom, valeurs);
        if (!message) {
          if (!precedent[nom]) {
            return precedent;
          }
          const suivant = { ...precedent };
          delete suivant[nom];
          return suivant;
        }
        return { ...precedent, [nom]: message };
      });
    },
    [valeurs],
  );

  const changerGroupeRhesus = useCallback((valeur) => {
    const { groupe_sanguin, rhesus } = separerGroupeRhesus(valeur);
    setValeurs((precedent) => ({ ...precedent, groupe_sanguin, rhesus }));
  }, []);

  // Détection de doublon : nom + prénom + date de naissance identiques.
  useEffect(() => {
    if (estEdition) {
      return;
    }
    const nom = valeurs.nom.trim();
    const prenom = valeurs.prenom.trim();
    const date = valeurs.date_naissance;
    if (nom.length < 2 || prenom.length < 2 || !date) {
      setDoublons([]);
      return;
    }
    let annule = false;
    const minuteur = setTimeout(async () => {
      try {
        const { rows } = await searchPatients({ q: nom, limit: 50 });
        if (annule) {
          return;
        }
        const cible = {
          nom: normaliserTexte(nom),
          prenom: normaliserTexte(prenom),
          date: date.slice(0, 10),
        };
        const trouves = rows.filter(
          (ligne) =>
            normaliserTexte(ligne.nom) === cible.nom &&
            normaliserTexte(ligne.prenom) === cible.prenom &&
            String(ligne.date_naissance ?? "").slice(0, 10) === cible.date,
        );
        setDoublons(trouves.slice(0, 3));
      } catch {
        if (!annule) {
          setDoublons([]);
        }
      }
    }, 450);
    return () => {
      annule = true;
      clearTimeout(minuteur);
    };
  }, [
    estEdition,
    valeurs.nom,
    valeurs.prenom,
    valeurs.date_naissance,
  ]);

  const valeurGroupeRhesus = joindreGroupeRhesus(
    valeurs.groupe_sanguin,
    valeurs.rhesus,
  );

  const optionsGroupeRhesus = useMemo(() => {
    const base = GROUPES_SANGUINS_RHESUS.map((item) => ({
      value: item,
      label: item,
    }));
    // Ancienne valeur sans rhésus (ex. « A » seul) : la conserver visible.
    return valeurGroupeRhesus &&
      !GROUPES_SANGUINS_RHESUS.includes(valeurGroupeRhesus)
      ? [{ value: valeurGroupeRhesus, label: valeurGroupeRhesus }, ...base]
      : base;
  }, [valeurGroupeRhesus]);

  const optionsSituations = useMemo(() => {
    const base = SITUATIONS_FAMILIALES.map((item) => ({
      value: item,
      label: item,
    }));
    const actuelle = valeurs.situation_familiale;
    // Valeur libre historique inconnue : la garder affichée plutôt que la perdre.
    return actuelle && !SITUATIONS_FAMILIALES.includes(actuelle)
      ? [...base, { value: actuelle, label: actuelle }]
      : base;
  }, [valeurs.situation_familiale]);

  const resumeErreurs = useMemo(
    () => ORDRE_CHAMPS.filter((nom) => erreurs[nom]),
    [erreurs],
  );

  const ciblerPremierErreur = useCallback((noms) => {
    const premier = noms[0];
    if (!premier) {
      return;
    }
    const element = document.getElementById(premier);
    if (element) {
      element.focus();
      element.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, []);

  const lancerEnregistrement = useCallback(
    async (event) => {
      event.preventDefault();
      const resultat = validerFormulaire(valeurs);
      setErreurs(resultat);
      setTouched(
        ORDRE_CHAMPS.reduce((acc, nom) => ({ ...acc, [nom]: true }), {}),
      );
      const champsEnErreur = ORDRE_CHAMPS.filter((nom) => resultat[nom]);
      if (champsEnErreur.length > 0) {
        ciblerPremierErreur(champsEnErreur);
        return;
      }
      if (doublons.length > 0 && !doublonAccepte) {
        document
          .getElementById("patient-doublons")
          ?.scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
      setDisableClose(true);
      try {
        const charge = formToPayload(valeurs);
        if (mode === "create") {
          const cree = await createPatient(charge);
          enregistreRef.current = true;
          sessionStorage.removeItem(CLE_BROUILLON);
          toast.success(
            "Patient créé",
            `${cree.prenom} ${cree.nom} · dossier ${cree.numero_dossier}`,
            {
              duration: 6000,
              actions: onOpenDossier
                ? [
                    {
                      label: "Ouvrir le dossier",
                      onClick: () => onOpenDossier(cree.patient_id),
                    },
                  ]
                : [],
            },
          );
          onSaved(patientToSummary(cree));
        } else {
          if (!patient) {
            throw new Error("Patient manquant pour la modification.");
          }
          const misAJour = await updatePatient(patient.patient_id, charge);
          enregistreRef.current = true;
          toast.success(
            "Patient modifié",
            `${misAJour.prenom} ${misAJour.nom} a été mis à jour.`,
            { duration: 4000 },
          );
          onSaved(patientToSummary(misAJour));
        }
        // `disableClose` protège l'envoi en cours : on le relâche avec le
        // drapeau d'enregistrement pour que la fermeture aboutisse une fois.
        setIsOpen(false);
        setDisableClose(false);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Enregistrement impossible.";
        toast.error("Échec de l'enregistrement", message);
        setDisableClose(false);
      }
    },
    [
      valeurs,
      doublons.length,
      doublonAccepte,
      mode,
      patient,
      toast,
      onSaved,
      onOpenDossier,
      onClose,
      ciblerPremierErreur,
    ],
  );

  const titre = mode === "create" ? "Nouveau patient" : "Modifier le patient";
  const subtitle =
    estEdition && patient
      ? `${patient.nom} ${patient.prenom} · ${patient.numero_dossier}`
      : "Créer un nouveau dossier patient";

  const grilleStyle = useMemo(
    () => ({
      display: "grid",
      gridTemplateColumns: isMobile3 ? "1fr" : "1fr 1fr",
      gap: "var(--spacing-4) var(--spacing-4)",
    }),
    [isMobile3],
  );

  const idSexe = `${idBase}-sexe`;
  const gererClavierSexe = useCallback(
    (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
        return;
      }
      event.preventDefault();
      const suivant = valeurs.sexe === "M" ? "F" : "M";
      changerChamp("sexe", suivant);
      setErreurs((precedent) => {
        if (!precedent.sexe) {
          return precedent;
        }
        const copie = { ...precedent };
        delete copie.sexe;
        return copie;
      });
      requestAnimationFrame(() => {
        document.getElementById(`sexe-${suivant}`)?.focus();
      });
    },
    [valeurs.sexe, changerChamp],
  );

  return (
    <>
      <Modal
        variant="center"
        size="md"
        title={titre}
        subtitle={subtitle}
        icon={mode === "create" ? <UserPlus size={19} /> : <UserCog size={19} />}
        isOpen={isOpen}
        onClose={tenterFermeture}
        disableClose={disableClose}
        isMobile={isMobile3}
        as="form"
        onSubmit={lancerEnregistrement}
        footerAlign="end"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={tenterFermeture}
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
          <p
            className="field-help"
            style={{ margin: 0 }}
          >
            Les champs marqués <span aria-hidden="true">*</span>
            <span className="sr-only"> d&apos;un astérisque </span>
            sont obligatoires.
          </p>

          {resumeErreurs.length > 0 && (
            <div
              role="alert"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--spacing-2)",
                padding: "var(--spacing-3)",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--color-danger)",
                background: "var(--color-danger-tint)",
                color: "var(--color-danger)",
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              <CircleAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>
                  {resumeErreurs.length} champ
                  {resumeErreurs.length > 1 ? "s" : ""} à corriger
                </strong>
                <ul style={{ margin: "4px 0 0", padding: 0 }}>
                  {resumeErreurs.map((nom) => (
                    <li key={nom}>
                      <button
                        type="button"
                        onClick={() => ciblerPremierErreur([nom])}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          font: "inherit",
                          color: "inherit",
                          textDecoration: "underline",
                          cursor: "pointer",
                        }}
                      >
                        {LABELS_CHAMPS[nom] ?? nom}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {brouillonRestaure && (
            <div
              role="status"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--spacing-2)",
                padding: "var(--spacing-2) var(--spacing-3)",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-raised)",
                border: "1px solid var(--color-border)",
                fontSize: 12,
                color: "var(--color-text-muted)",
              }}
            >
              <span>Brouillon de la dernière saisie restauré.</span>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem(CLE_BROUILLON);
                  setValeurs({ ...EMPTY_PATIENT_FORM });
                  setErreurs({});
                  setBrouillonRestaure(false);
                }}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  font: "inherit",
                  fontWeight: 700,
                  color: "var(--color-primary)",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Repartir de zéro
              </button>
            </div>
          )}

          {doublons.length > 0 && (
            <div
              id="patient-doublons"
              role="status"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--spacing-2)",
                padding: "var(--spacing-3)",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--color-warn-border)",
                background: "var(--color-warn-bg)",
                color: "var(--color-warn)",
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              <TriangleAlert
                size={16}
                style={{ flexShrink: 0, marginTop: 1 }}
              />
              <div>
                <strong>
                  Un dossier identique existe déjà (nom, prénom et date de
                  naissance)
                </strong>
                <ul style={{ margin: "6px 0", padding: 0 }}>
                  {doublons.map((ligne) => (
                    <li
                      key={ligne.patient_id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>
                        {ligne.prenom} {ligne.nom} · {ligne.numero_dossier}
                      </span>
                      {onOpenDossier && (
                        <button
                          type="button"
                          onClick={() => onOpenDossier(ligne.patient_id)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            font: "inherit",
                            fontWeight: 700,
                            color: "inherit",
                            textDecoration: "underline",
                            cursor: "pointer",
                          }}
                        >
                          Ouvrir ce dossier
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={doublonAccepte}
                    onChange={(event) =>
                      setDoublonAccepte(event.target.checked)
                    }
                    style={{ width: 16, height: 16 }}
                  />
                  Créer un nouveau dossier malgré tout
                </label>
              </div>
            </div>
          )}

          <PatientFormSection
            title="Identité"
            description="Nom, prénom, date de naissance et sexe suffisent pour ouvrir un dossier."
          >
            <div style={grilleStyle}>
              <PatientField
                id="nom"
                label="Nom"
                required
                error={touched.nom ? erreurs.nom : undefined}
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="text"
                    autoComplete="family-name"
                    data-modal-autofocus={!isMobile3 ? "" : undefined}
                    value={valeurs.nom}
                    onChange={(event) => changerChamp("nom", event.target.value)}
                    onBlur={() => verifierChamp("nom")}
                    placeholder="Benali"
                  />
                )}
              </PatientField>
              <PatientField
                id="prenom"
                label="Prénom"
                required
                error={touched.prenom ? erreurs.prenom : undefined}
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="text"
                    autoComplete="given-name"
                    value={valeurs.prenom}
                    onChange={(event) =>
                      changerChamp("prenom", event.target.value)
                    }
                    onBlur={() => verifierChamp("prenom")}
                    placeholder="Karim"
                  />
                )}
              </PatientField>
              <PatientField
                id="date_naissance"
                label="Date de naissance"
                required
                error={touched.date_naissance ? erreurs.date_naissance : undefined}
              >
                {() => (
                  <DatePicker
                    id="date_naissance"
                    label={null}
                    required
                    typedEntry
                    value={valeurs.date_naissance}
                    onChange={(valeur) =>
                      changerChamp("date_naissance", valeur)
                    }
                    error={
                      touched.date_naissance ? erreurs.date_naissance : undefined
                    }
                    max={aujourdhuiIso()}
                    showAge
                    isMobile={isMobile3}
                  />
                )}
              </PatientField>
              <div style={{ minWidth: 0 }}>
                <span className="field-label" id={idSexe}>
                  Sexe
                  <span className="field-label__required" aria-hidden="true">
                    *
                  </span>
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby={idSexe}
                  aria-required="true"
                  aria-invalid={erreurs.sexe ? true : undefined}
                  aria-describedby={erreurs.sexe ? "sexe-error" : undefined}
                  style={{ display: "flex", gap: "var(--spacing-2)" }}
                >
                  {["M", "F"].map((item) => {
                    const selectionne = valeurs.sexe === item;
                    return (
                      <button
                        key={item}
                        id={`sexe-${item}`}
                        type="button"
                        role="radio"
                        aria-checked={selectionne}
                        tabIndex={
                          selectionne || (!valeurs.sexe && item === "M")
                            ? 0
                            : -1
                        }
                        onClick={() => changerChamp("sexe", item)}
                        onKeyDown={gererClavierSexe}
                        className="field-control"
                        style={{
                          flex: 1,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          cursor: "pointer",
                          fontWeight: 700,
                          borderColor: selectionne
                            ? "var(--color-primary)"
                            : erreurs.sexe
                              ? "var(--color-danger)"
                              : undefined,
                          background: selectionne
                            ? "var(--color-primary-light)"
                            : "var(--color-white)",
                          color: selectionne
                            ? "var(--color-primary)"
                            : "var(--color-text-secondary)",
                        }}
                      >
                        {SEXES[item]}
                      </button>
                    );
                  })}
                </div>
                {erreurs.sexe && (
                  <p className="field-error" id="sexe-error" role="alert">
                    <CircleAlert
                      size={12}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    {erreurs.sexe}
                  </p>
                )}
              </div>
              <PatientField
                id="groupe_sanguin"
                label="Groupe sanguin"
                icon={<Droplet size={11} />}
                help="Facultatif — utile en urgence."
              >
                {() => (
                  <Select
                    id="groupe_sanguin"
                    ariaLabel="Groupe sanguin"
                    value={valeurGroupeRhesus}
                    onChange={changerGroupeRhesus}
                    options={optionsGroupeRhesus}
                    placeholder="Non renseigné"
                    isMobile={isMobile3}
                  />
                )}
              </PatientField>
              <PatientField
                id="situation_familiale"
                label="Situation familiale"
                icon={<Users size={11} />}
              >
                {() => (
                  <Select
                    id="situation_familiale"
                    ariaLabel="Situation familiale"
                    value={valeurs.situation_familiale}
                    onChange={(valeur) =>
                      changerChamp("situation_familiale", valeur)
                    }
                    options={optionsSituations}
                    placeholder="Non renseigné"
                    isMobile={isMobile3}
                  />
                )}
              </PatientField>
              <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
                <PhotoUpload
                  value={valeurs.photo || ""}
                  onChange={(valeur) => changerChamp("photo", valeur || "")}
                  name={`${valeurs.prenom} ${valeurs.nom}`.trim()}
                  disabled={disableClose}
                />
                <p className="field-help">
                  Facultatif. La photo apparaît dans la liste, le dossier et la
                  consultation ; sans photo, les initiales sont affichées.
                </p>
              </div>
            </div>
          </PatientFormSection>

          <PatientFormSection
            title="Coordonnées"
            description="Facultatif — pour joindre le patient."
          >
            <div style={grilleStyle}>
              <PatientField
                id="telephone"
                label="Téléphone"
                icon={<Phone size={11} />}
                error={touched.telephone ? erreurs.telephone : undefined}
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="tel"
                    autoComplete="tel"
                    value={valeurs.telephone}
                    onChange={(event) =>
                      changerChamp("telephone", event.target.value)
                    }
                    onBlur={() => verifierChamp("telephone")}
                    placeholder="0555 12 34 56"
                  />
                )}
              </PatientField>
              <PatientField
                id="email"
                label="Email"
                icon={<Mail size={11} />}
                error={touched.email ? erreurs.email : undefined}
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="email"
                    autoComplete="email"
                    value={valeurs.email}
                    onChange={(event) =>
                      changerChamp("email", event.target.value)
                    }
                    onBlur={() => verifierChamp("email")}
                    placeholder="nom@exemple.com"
                  />
                )}
              </PatientField>
              <PatientField
                id="adresse"
                label="Adresse"
                icon={<MapPin size={11} />}
                span
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="text"
                    autoComplete="street-address"
                    value={valeurs.adresse}
                    onChange={(event) =>
                      changerChamp("adresse", event.target.value)
                    }
                    placeholder="Rue, quartier, ville, wilaya"
                  />
                )}
              </PatientField>
              <PatientField
                id="profession"
                label="Profession"
                icon={<Building2 size={11} />}
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="text"
                    autoComplete="organization-title"
                    value={valeurs.profession}
                    onChange={(event) =>
                      changerChamp("profession", event.target.value)
                    }
                  />
                )}
              </PatientField>
            </div>
          </PatientFormSection>

          <PatientFormSection
            title="Contact d'urgence"
            description="Facultatif — une personne à joindre en cas de besoin."
          >
            <div style={grilleStyle}>
              <PatientField id="contact_urgence_nom" label="Nom du contact">
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="text"
                    autoComplete="name"
                    value={valeurs.contact_urgence_nom}
                    onChange={(event) =>
                      changerChamp("contact_urgence_nom", event.target.value)
                    }
                  />
                )}
              </PatientField>
              <PatientField
                id="contact_urgence_telephone"
                label="Téléphone du contact"
                icon={<Phone size={11} />}
                error={
                  touched.contact_urgence_telephone
                    ? erreurs.contact_urgence_telephone
                    : undefined
                }
              >
                {(accessibilite) => (
                  <input
                    {...accessibilite}
                    type="tel"
                    autoComplete="tel"
                    value={valeurs.contact_urgence_telephone}
                    onChange={(event) =>
                      changerChamp(
                        "contact_urgence_telephone",
                        event.target.value,
                      )
                    }
                    onBlur={() => verifierChamp("contact_urgence_telephone")}
                  />
                )}
              </PatientField>
            </div>
          </PatientFormSection>

          <PatientFormSection
            title="Notes administratives"
            description="Facultatif — visible par l'accueil uniquement."
          >
            <PatientField
              id="notes_administratives"
              label="Notes"
              icon={<FileText size={11} />}
              error={
                touched.notes_administratives
                  ? erreurs.notes_administratives
                  : undefined
              }
              help={`${String(valeurs.notes_administratives ?? "").length}/1000 caractères`}
            >
              {(accessibilite) => (
                <textarea
                  {...accessibilite}
                  rows={3}
                  value={valeurs.notes_administratives}
                  onChange={(event) =>
                    changerChamp("notes_administratives", event.target.value)
                  }
                  onBlur={() => verifierChamp("notes_administratives")}
                  placeholder="Informations utiles à l'accueil…"
                />
              )}
            </PatientField>
          </PatientFormSection>
        </div>
      </Modal>

      {abandonEnCours && (
        <ConfirmDialog
          title="Abandonner la saisie ?"
          message="Les informations déjà saisies pour ce patient seront perdues."
          confirmLabel="Abandonner"
          cancelLabel="Continuer la saisie"
          variant="warn"
          onConfirm={confirmerAbandon}
          onCancel={() => setAbandonEnCours(false)}
        />
      )}
    </>
  );
};
