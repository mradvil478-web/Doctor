import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import { Modal, modalPrimaryButton, modalSecondaryButton } from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import {
  createTachePatient,
  searchPatients,
} from "../../services/patientsApi.js";

const PRIORITES = [
  { value: "haute", label: "Haute — à traiter aujourd'hui" },
  { value: "moyenne", label: "Moyenne — cette semaine" },
  { value: "basse", label: "Basse — quand possible" },
];

const styleChamp = {
  width: "100%",
  boxSizing: "border-box",
  minHeight: "var(--btn-h-md)",
  padding: "var(--spacing-2) var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text)",
  fontFamily: "inherit",
  fontSize: "var(--text-md)",
  lineHeight: "var(--leading-normal)",
};

const styleLabel = {
  display: "block",
  marginBottom: "var(--spacing-1)",
  fontSize: "var(--text-sm)",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
};

const styleAide = {
  marginTop: 4,
  fontSize: "var(--text-xs)",
  color: "var(--color-text-muted)",
};

/**
 * Création d'une tâche manuelle dans l'onglet « Tâches à faire » : patient,
 * libellé, priorité, échéance et note libre.
 */
export const TacheFormModal = ({
  isOpen,
  onClose,
  onSaved,
  isMobile,
  patientIdParDefaut = null,
}) => {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(patientIdParDefaut ?? "");
  const [titre, setTitre] = useState("");
  const [priorite, setPriorite] = useState("moyenne");
  const [echeance, setEcheance] = useState("");
  const [notes, setNotes] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [enregistrement, setEnregistrement] = useState(false);

  // Réinitialisation à chaque ouverture.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setPatientId(patientIdParDefaut ?? "");
    setTitre("");
    setPriorite("moyenne");
    setEcheance("");
    setNotes("");
    setErreurs({});
    setEnregistrement(false);
  }, [isOpen, patientIdParDefaut]);

  useEffect(() => {
    if (!isOpen || patients.length > 0) {
      return undefined;
    }
    let annule = false;
    searchPatients({ limit: 100, statut: "actif" })
      .then((resultat) => {
        if (!annule) {
          setPatients(resultat?.rows ?? []);
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error("Tâches", "Impossible de charger la liste des patients");
        }
      });
    return () => {
      annule = true;
    };
  }, [isOpen, patients.length, toast]);

  const optionsPatients = useMemo(
    () =>
      patients.map((patient) => ({
        value: patient.patient_id,
        label: `${patient.nom} ${patient.prenom}`.trim(),
        sublabel: patient.numero_dossier ?? undefined,
      })),
    [patients],
  );

  const soumettre = useCallback(async () => {
    const prochaines = {};
    if (!patientId) {
      prochaines.patient = "Choisissez le patient concerné.";
    }
    if (!titre.trim()) {
      prochaines.titre = "Indiquez ce qu'il y a à faire.";
    }
    setErreurs(prochaines);
    if (Object.keys(prochaines).length > 0) {
      return;
    }
    setEnregistrement(true);
    try {
      await createTachePatient({
        patient_id: patientId,
        titre: titre.trim(),
        severite: priorite,
        echeance: echeance || null,
        notes: notes.trim() || null,
      });
      toast.success("Tâche ajoutée", "Elle apparaît dans l'onglet Tâches à faire.");
      onSaved?.();
      onClose?.();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Enregistrement impossible";
      toast.error("Tâche", message);
    } finally {
      setEnregistrement(false);
    }
  }, [
    patientId,
    titre,
    priorite,
    echeance,
    notes,
    toast,
    onSaved,
    onClose,
  ]);

  return (
    <Modal
      variant="center"
      size="md"
      title="Nouvelle tâche"
      subtitle="Un rappel à faire pour un patient — visible dans l'onglet Tâches à faire"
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
            {enregistrement ? "Enregistrement…" : "Créer la tâche"}
          </button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
        <div>
          <label style={styleLabel} htmlFor="tache-patient">
            Patient <span aria-hidden="true">*</span>
          </label>
          <Select
            id="tache-patient"
            value={patientId}
            onChange={(valeur) => setPatientId(valeur)}
            options={optionsPatients}
            placeholder="Choisir un patient…"
            hasError={Boolean(erreurs.patient)}
            error={erreurs.patient}
            required
            isMobile={isMobile}
            ariaLabel="Patient concerné par la tâche"
          />
        </div>
        <div>
          <label style={styleLabel} htmlFor="tache-titre">
            À faire <span aria-hidden="true">*</span>
          </label>
          <input
            id="tache-titre"
            type="text"
            value={titre}
            onChange={(event) => setTitre(event.target.value)}
            placeholder="Ex. : rappeler le patient pour les résultats du bilan"
            aria-invalid={Boolean(erreurs.titre)}
            aria-describedby={erreurs.titre ? "tache-titre-error" : undefined}
            data-modal-autofocus
            maxLength={120}
            style={{
              ...styleChamp,
              borderColor: erreurs.titre
                ? "var(--color-danger)"
                : "var(--color-border)",
            }}
          />
          {erreurs.titre ? (
            <p
              id="tache-titre-error"
              style={{ ...styleAide, color: "var(--color-danger)" }}
            >
              {erreurs.titre}
            </p>
          ) : (
            <p style={styleAide}>Une phrase courte, compréhensible au comptoir.</p>
          )}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-3)" }}>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="tache-priorite">
              Priorité
            </label>
            <Select
              id="tache-priorite"
              value={priorite}
              onChange={(valeur) => setPriorite(valeur)}
              options={PRIORITES}
              isMobile={isMobile}
              ariaLabel="Priorité de la tâche"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <span style={styleLabel} id="tache-echeance-label">
              Échéance
            </span>
            <DatePicker
              value={echeance}
              onChange={(valeur) => setEcheance(valeur ?? "")}
              placeholder="jj/mm/aaaa"
              isMobile={isMobile}
              typedEntry
              label="Échéance de la tâche"
              aria-labelledby="tache-echeance-label"
            />
          </div>
        </div>
        <div>
          <label style={styleLabel} htmlFor="tache-notes">
            Note <span style={{ fontWeight: 400 }}>(facultatif)</span>
          </label>
          <textarea
            id="tache-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Précisions utiles : qui appeler, quoi demander…"
            style={{ ...styleChamp, resize: "vertical", minHeight: 72 }}
          />
        </div>
      </div>
    </Modal>
  );
};

export default TacheFormModal;
