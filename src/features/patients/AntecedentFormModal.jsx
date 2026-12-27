import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import {
  Modal,
  modalPrimaryButton,
  modalSecondaryButton,
} from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { creerAntecedent } from "../../services/antecedentsApi.js";
import {
  dateDuJourIso,
  styleAide,
  styleChamp,
  styleErreur,
  styleLabel,
} from "./formFieldStyles.js";

const TYPES = [
  { value: "medical", label: "Médical — maladie, suivi au long cours" },
  { value: "chirurgical", label: "Chirurgical — intervention" },
  { value: "obstetrical", label: "Obstétrical — grossesses, accouchements" },
  { value: "familial", label: "Familial — antécédents de la famille" },
  { value: "habitudes", label: "Habitudes de vie — tabac, activité…" },
  { value: "vaccination", label: "Vaccination — vaccins reçus" },
  { value: "professionnel", label: "Professionnel — exposition au travail" },
  { value: "toxicologique", label: "Toxicologique — alcool, toxiques" },
];

const STATUTS = [
  { value: "actif", label: "Actif — toujours présent" },
  { value: "en_surveillance", label: "En surveillance — à suivre" },
  { value: "resolu", label: "Résolu — terminé" },
];

const GRAVITES = [
  { value: "faible", label: "Faible — sans retentissement" },
  { value: "modere", label: "Modéré — à connaître" },
  { value: "eleve", label: "Élevé — retentissement important" },
  { value: "critique", label: "Critique — engage le pronostic" },
];

/**
 * Saisie d'un antécédent : type, intitulé, description, période, statut et
 * gravité. Les allergies ne passent pas par ce formulaire (item dédié).
 */
export const AntecedentFormModal = ({
  isOpen,
  onClose,
  onSaved,
  isMobile = false,
  patientId = null,
  nomPatient = "",
  onBasculerVersAllergie,
}) => {
  const toast = useToast();
  const [type, setType] = useState("medical");
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [statut, setStatut] = useState("actif");
  const [gravite, setGravite] = useState("modere");
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setType("medical");
    setTitre("");
    setDescription("");
    setStatut("actif");
    setGravite("modere");
    setDateDebut("");
    setDateFin("");
    setErreurs({});
    setEnregistrement(false);
  }, [isOpen, patientId]);

  const optionsType = useMemo(() => TYPES, []);
  const resolu = statut === "resolu";

  const soumettre = useCallback(async () => {
    const prochaines = {};
    if (titre.trim().length < 2) {
      prochaines.titre = "Indiquez un intitulé d'au moins 2 caractères.";
    }
    if (dateDebut && dateDebut.slice(0, 10) > dateDuJourIso()) {
      prochaines.dateDebut = "La date de début ne peut pas être dans le futur.";
    }
    if (resolu && dateFin && dateDebut && dateFin < dateDebut) {
      prochaines.dateFin = "La date de fin doit suivre la date de début.";
    }
    if (resolu && !dateFin) {
      prochaines.dateFin = "Précisez la date de fin d'un antécédent résolu.";
    }
    setErreurs(prochaines);
    if (Object.keys(prochaines).length > 0) {
      return;
    }
    setEnregistrement(true);
    try {
      await creerAntecedent(patientId, {
        type_antecedent: type,
        titre: titre.trim(),
        description: description.trim() || null,
        statut,
        niveau_gravite: gravite,
        date_debut: dateDebut || null,
        date_fin: resolu ? dateFin || null : null,
      });
      toast.success(
        "Antécédent enregistré",
        `« ${titre.trim()} » est ajouté au dossier.`,
      );
      onSaved?.();
      onClose?.();
    } catch (error) {
      toast.error(
        "Antécédent",
        error instanceof Error ? error.message : "Enregistrement impossible",
      );
    } finally {
      setEnregistrement(false);
    }
  }, [
    patientId,
    type,
    titre,
    description,
    statut,
    gravite,
    dateDebut,
    dateFin,
    resolu,
    toast,
    onSaved,
    onClose,
  ]);

  return (
    <Modal
      variant="center"
      size="md"
      title="Ajouter un antécédent"
      subtitle={nomPatient || "Antécédent clinique du patient"}
      icon={<ClipboardList size={19} />}
      isOpen={isOpen}
      onClose={onClose}
      disableClose={enregistrement}
      isMobile={isMobile}
      as="form"
      onSubmit={(event) => {
        event.preventDefault();
        soumettre();
      }}
      footerAlign="end"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={enregistrement}
            style={modalSecondaryButton}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={enregistrement}
            style={{
              ...modalPrimaryButton,
              opacity: enregistrement ? 0.7 : 1,
              cursor: enregistrement ? "progress" : "pointer",
            }}
          >
            {enregistrement ? "Enregistrement…" : "Enregistrer l'antécédent"}
          </button>
        </>
      }
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-3)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="antecedent-type">
              Type
            </label>
            <Select
              id="antecedent-type"
              value={type}
              onChange={(valeur) => setType(valeur)}
              options={optionsType}
              isMobile={isMobile}
              ariaLabel="Type d'antécédent"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="antecedent-gravite">
              Gravité
            </label>
            <Select
              id="antecedent-gravite"
              value={gravite}
              onChange={(valeur) => setGravite(valeur)}
              options={GRAVITES}
              isMobile={isMobile}
              ariaLabel="Niveau de gravité de l'antécédent"
            />
          </div>
        </div>

        <div>
          <label style={styleLabel} htmlFor="antecedent-titre">
            Intitulé <span aria-hidden="true">*</span>
          </label>
          <input
            id="antecedent-titre"
            type="text"
            value={titre}
            onChange={(event) => setTitre(event.target.value)}
            placeholder="Ex. : appendicectomie, diabète de type 2"
            maxLength={120}
            data-modal-autofocus
            aria-invalid={Boolean(erreurs.titre)}
            aria-describedby={
              erreurs.titre ? "antecedent-titre-error" : "antecedent-titre-aide"
            }
            style={{
              ...styleChamp,
              borderColor: erreurs.titre
                ? "var(--color-danger)"
                : "var(--color-border)",
            }}
          />
          {erreurs.titre ? (
            <p id="antecedent-titre-error" style={styleErreur}>
              {erreurs.titre}
            </p>
          ) : (
            <p id="antecedent-titre-aide" style={styleAide}>
              Une formule courte et lisible en un coup d'œil dans la liste.
            </p>
          )}
        </div>

        <div>
          <label style={styleLabel} htmlFor="antecedent-description">
            Description <span style={{ fontWeight: 400 }}>(facultatif)</span>
          </label>
          <textarea
            id="antecedent-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="Précisions cliniques : traitement, retentissement, suites…"
            style={{ ...styleChamp, resize: "vertical", minHeight: 72 }}
          />
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="antecedent-statut">
              Statut
            </label>
            <Select
              id="antecedent-statut"
              value={statut}
              onChange={(valeur) => setStatut(valeur)}
              options={STATUTS}
              isMobile={isMobile}
              ariaLabel="Statut de l'antécédent"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <span style={styleLabel} id="antecedent-debut-label">
              Début
            </span>
            <DatePicker
              value={dateDebut}
              onChange={(valeur) => setDateDebut(valeur ?? "")}
              placeholder="jj/mm/aaaa"
              isMobile={isMobile}
              typedEntry
              max={dateDuJourIso()}
              label="Date de début de l'antécédent"
              error={erreurs.dateDebut}
              aria-labelledby="antecedent-debut-label"
            />
          </div>
        </div>

        {resolu && (
          <div>
            <span style={styleLabel} id="antecedent-fin-label">
              Fin <span aria-hidden="true">*</span>
            </span>
            <DatePicker
              value={dateFin}
              onChange={(valeur) => setDateFin(valeur ?? "")}
              placeholder="jj/mm/aaaa"
              isMobile={isMobile}
              typedEntry
              min={dateDebut || undefined}
              max={dateDuJourIso()}
              label="Date de fin de l'antécédent"
              error={erreurs.dateFin}
              aria-labelledby="antecedent-fin-label"
            />
            {!erreurs.dateFin && (
              <p style={styleAide}>
                Un antécédent résolu sort du suivi actif mais reste au dossier.
              </p>
            )}
          </div>
        )}

        {onBasculerVersAllergie && (
          <p
            style={{
              ...styleAide,
              marginTop: 0,
              paddingTop: "var(--spacing-2)",
              borderTop: "1px solid var(--color-border)",
            }}
          >
            Il s'agit d'une allergie médicamenteuse ?{" "}
            <button
              type="button"
              onClick={onBasculerVersAllergie}
              style={{
                border: "none",
                background: "none",
                padding: 0,
                font: "inherit",
                fontWeight: 700,
                color: "var(--color-primary)",
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Utilisez « Ajouter une allergie »
            </button>{" "}
            pour déclencher l'alerte de prescription.
          </p>
        )}
      </div>
    </Modal>
  );
};

export default AntecedentFormModal;
