import { useCallback, useEffect, useMemo, useState } from "react";
import { FileWarning } from "lucide-react";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import {
  Modal,
  modalPrimaryButton,
  modalSecondaryButton,
} from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { MALADIES_MDO } from "../../data/mock/declarations.js";
import {
  createDeclarationMdo,
  searchPatients,
} from "../../services/patientsApi.js";
import {
  dateDuJourIso,
  styleAide,
  styleChamp,
  styleErreur,
  styleLabel,
} from "./formFieldStyles.js";

const OPTIONS_MALADIES = MALADIES_MDO.map((item) => ({
  value: item.code,
  label: item.maladie,
  sublabel:
    item.delai_heures >= 24
      ? `Délai ${Math.round(item.delai_heures / 24)} j · ${item.destinataire}`
      : `Délai ${item.delai_heures} h · ${item.destinataire}`,
}));

const format = (iso) => {
  const [annee, mois, jour] = String(iso ?? "").split("-");
  return jour && mois && annee ? `${jour}/${mois}/${annee}` : "—";
};

/**
 * Déclaration d'une maladie à déclaration obligatoire : la maladie choisie
 * fixe le délai légal, donc l'échéance est annoncée en direct — y compris
 * lorsqu'elle est déjà dépassée.
 */
export const DeclarationMdoModal = ({
  isOpen,
  onClose,
  onSaved,
  isMobile = false,
  patientIdParDefaut = null,
}) => {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(patientIdParDefaut ?? "");
  const [maladieCode, setMaladieCode] = useState("");
  const [dateDiagnostic, setDateDiagnostic] = useState("");
  const [destinataire, setDestinataire] = useState("");
  const [observations, setObservations] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setPatientId(patientIdParDefaut ?? "");
    setMaladieCode("");
    setDateDiagnostic(dateDuJourIso());
    setDestinataire("");
    setObservations("");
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
          toast.error("Déclarations MDO", "Patients indisponibles");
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

  const maladie = MALADIES_MDO.find((item) => item.code === maladieCode);

  const echeance = useMemo(() => {
    if (!maladie || !dateDiagnostic) {
      return null;
    }
    const fin = new Date(`${dateDiagnostic}T00:00:00`).getTime();
    if (Number.isNaN(fin)) {
      return null;
    }
    const limite = new Date(fin + maladie.delai_heures * 3600000);
    return {
      iso: limite.toISOString().slice(0, 10),
      depassee: limite.getTime() < Date.now(),
    };
  }, [maladie, dateDiagnostic]);

  const soumettre = useCallback(async () => {
    const prochaines = {};
    if (!patientId) {
      prochaines.patient = "Choisissez le patient concerné.";
    }
    if (!maladieCode) {
      prochaines.maladie = "Choisissez la maladie à déclarer.";
    }
    if (!dateDiagnostic) {
      prochaines.date = "Indiquez la date du diagnostic.";
    } else if (dateDiagnostic > dateDuJourIso()) {
      prochaines.date = "La date du diagnostic ne peut pas être dans le futur.";
    }
    setErreurs(prochaines);
    if (Object.keys(prochaines).length > 0) {
      return;
    }
    setEnregistrement(true);
    try {
      await createDeclarationMdo({
        patient_id: patientId,
        maladie_code: maladieCode,
        date_diagnostic: dateDiagnostic,
        destinataire: destinataire.trim() || null,
        observations: observations.trim() || null,
      });
      toast.success(
        "Déclaration enregistrée",
        `${maladie?.maladie ?? "MDO"} — à transmettre à ${destinataire.trim() || maladie?.destinataire}.`,
      );
      onSaved?.();
      onClose?.();
    } catch (error) {
      toast.error(
        "Déclaration MDO",
        error instanceof Error ? error.message : "Enregistrement impossible",
      );
    } finally {
      setEnregistrement(false);
    }
  }, [
    patientId,
    maladieCode,
    dateDiagnostic,
    destinataire,
    observations,
    maladie,
    toast,
    onSaved,
    onClose,
  ]);

  return (
    <Modal
      variant="center"
      size="md"
      title="Nouvelle déclaration MDO"
      subtitle="Maladie à déclaration obligatoire — délai légal opposable"
      icon={<FileWarning size={19} />}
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
            {enregistrement ? "Enregistrement…" : "Enregistrer la déclaration"}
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
        <div>
          <label style={styleLabel} htmlFor="mdo-patient">
            Patient <span aria-hidden="true">*</span>
          </label>
          <Select
            id="mdo-patient"
            value={patientId}
            onChange={(valeur) => setPatientId(valeur)}
            options={optionsPatients}
            placeholder="Choisir un patient…"
            hasError={Boolean(erreurs.patient)}
            error={erreurs.patient}
            isMobile={isMobile}
            ariaLabel="Patient concerné par la déclaration"
          />
        </div>

        <div>
          <label style={styleLabel} htmlFor="mdo-maladie">
            Maladie <span aria-hidden="true">*</span>
          </label>
          <Select
            id="mdo-maladie"
            value={maladieCode}
            onChange={(valeur) => {
              setMaladieCode(valeur);
              const choisie = MALADIES_MDO.find((item) => item.code === valeur);
              setDestinataire(choisie?.destinataire ?? "");
            }}
            options={OPTIONS_MALADIES}
            placeholder="Choisir la maladie déclarée…"
            hasError={Boolean(erreurs.maladie)}
            error={erreurs.maladie}
            isMobile={isMobile}
            ariaLabel="Maladie à déclaration obligatoire"
          />
          {maladie && (
            <p style={styleAide}>
              {maladie.note} Délai légal :{" "}
              <strong>
                {maladie.delai_heures >= 24
                  ? `${Math.round(maladie.delai_heures / 24)} jour${maladie.delai_heures > 24 ? "s" : ""}`
                  : `${maladie.delai_heures} heures`}
              </strong>
              .
            </p>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <span style={styleLabel} id="mdo-date-label">
              Date du diagnostic <span aria-hidden="true">*</span>
            </span>
            <DatePicker
              value={dateDiagnostic}
              onChange={(valeur) => setDateDiagnostic(valeur ?? "")}
              placeholder="jj/mm/aaaa"
              isMobile={isMobile}
              typedEntry
              max={dateDuJourIso()}
              label="Date du diagnostic"
              error={erreurs.date}
              aria-labelledby="mdo-date-label"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="mdo-destinataire">
              Destinataire
            </label>
            <input
              id="mdo-destinataire"
              type="text"
              value={destinataire}
              onChange={(event) => setDestinataire(event.target.value)}
              placeholder="DSP — veille épidémiologique"
              maxLength={80}
              style={styleChamp}
            />
          </div>
        </div>

        {echeance && (
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-2)",
              padding: "var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              border: `1px solid ${echeance.depassee ? "var(--color-danger-border)" : "var(--color-warn-border, var(--color-border))"}`,
              background: echeance.depassee
                ? "var(--color-danger-bg)"
                : "var(--color-surface)",
            }}
          >
            <FileWarning
              size={16}
              aria-hidden="true"
              style={{
                color: echeance.depassee
                  ? "var(--color-danger)"
                  : "var(--color-text-secondary)",
                flexShrink: 0,
                marginTop: 1,
              }}
            />
            <p
              style={{
                margin: 0,
                fontSize: "var(--text-sm)",
                color: "var(--color-text-secondary)",
                lineHeight: "var(--leading-normal)",
              }}
            >
              {echeance.depassee ? (
                <>
                  <strong style={{ color: "var(--color-danger)" }}>
                    Délai légal déjà dépassé.
                  </strong>{" "}
                  Déclaration attendue avant le {format(echeance.iso)} — à
                  régulariser sans attendre.
                </>
              ) : (
                <>
                  Déclaration attendue{" "}
                  <strong>avant le {format(echeance.iso)}</strong> pour rester
                  dans le délai légal.
                </>
              )}
            </p>
          </div>
        )}

        <div>
          <label style={styleLabel} htmlFor="mdo-observations">
            Observations <span style={{ fontWeight: 400 }}>(facultatif)</span>
          </label>
          <textarea
            id="mdo-observations"
            value={observations}
            onChange={(event) => setObservations(event.target.value)}
            rows={3}
            placeholder="Contexte, confirmations biologiques, entourage à enquêter…"
            style={{ ...styleChamp, resize: "vertical", minHeight: 72 }}
          />
          {erreurs.maladie && <p style={styleErreur}>{erreurs.maladie}</p>}
        </div>
      </div>
    </Modal>
  );
};

export default DeclarationMdoModal;
