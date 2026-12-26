import { useCallback, useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { DatePicker } from "../../components/ui/DatePicker.jsx";
import {
  Modal,
  modalPrimaryButton,
  modalSecondaryButton,
} from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { creerAllergie } from "../../services/antecedentsApi.js";
import {
  dateDuJourIso,
  styleAide,
  styleChamp,
  styleErreur,
  styleLabel,
} from "./formFieldStyles.js";

const SEVERITES = [
  { value: "legere", label: "Légère — gêne sans traitement" },
  { value: "moderee", label: "Modérée — traitement nécessaire" },
  { value: "severe", label: "Sévère — urgence, hospitalisation" },
  { value: "anaphylaxie", label: "Anaphylaxie — pronostic vital engagé" },
];

const REACTIONS = [
  { value: "cutanee", label: "Cutanée — éruption, urticaire, œdème" },
  { value: "respiratoire", label: "Respiratoire — bronchospasme, dyspnée" },
  { value: "digestive", label: "Digestive — vomissements, diarrhée" },
  { value: "systemique", label: "Systémique — malaise, hypotension" },
  { value: "anaphylaxie", label: "Anaphylaxie — choc anaphylactique" },
];

const CERTITUDES = [
  { value: "confirmee", label: "Confirmée — test ou réaction documentée" },
  { value: "probable", label: "Probable — forte présomption clinique" },
  { value: "suspectee", label: "Suspectée — à confirmer" },
];

const STATUTS = [
  { value: "active", label: "Active — alerte à la prescription" },
  { value: "inactive", label: "Inactive — historique seulement" },
];

const libelleDe = (options, valeur) =>
  options.find((option) => option.value === valeur)?.label.split(" — ")[0] ??
  valeur;

/**
 * Déclaration d'une allergie médicamenteuse : substance, réaction, sévérité,
 * certitude et statut. Les sévérités hautes annoncent l'alerte de prescription.
 */
export const AllergieFormModal = ({
  isOpen,
  onClose,
  onSaved,
  isMobile = false,
  patientId = null,
  nomPatient = "",
}) => {
  const toast = useToast();
  const [dci, setDci] = useState("");
  const [classe, setClasse] = useState("");
  const [reaction, setReaction] = useState("cutanee");
  const [severite, setSeverite] = useState("moderee");
  const [certitude, setCertitude] = useState("confirmee");
  const [statut, setStatut] = useState("active");
  const [dateDecouverte, setDateDecouverte] = useState("");
  const [commentaire, setCommentaire] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setDci("");
    setClasse("");
    setReaction("cutanee");
    setSeverite("moderee");
    setCertitude("confirmee");
    setStatut("active");
    setDateDecouverte("");
    setCommentaire("");
    setErreurs({});
    setEnregistrement(false);
  }, [isOpen, patientId]);

  const alertePrescription =
    statut === "active" && ["severe", "anaphylaxie"].includes(severite);

  const soumettre = useCallback(async () => {
    const prochaines = {};
    if (!dci.trim() && !classe.trim()) {
      prochaines.substance =
        "Indiquez la substance (DCI) ou, à défaut, la classe thérapeutique.";
    }
    if (dateDecouverte && dateDecouverte.slice(0, 10) > dateDuJourIso()) {
      prochaines.date = "La date de découverte ne peut pas être dans le futur.";
    }
    setErreurs(prochaines);
    if (Object.keys(prochaines).length > 0) {
      return;
    }
    setEnregistrement(true);
    try {
      await creerAllergie(patientId, {
        dci: dci.trim() || null,
        classe_therapeutique: classe.trim() || null,
        type_reaction: reaction,
        severite,
        certitude,
        statut_allergie: statut,
        date_decouverte: dateDecouverte || null,
        commentaire: commentaire.trim() || null,
      });
      toast.success(
        "Allergie enregistrée",
        `${dci.trim() || classe.trim()} — ${libelleDe(SEVERITES, severite)}${
          alertePrescription ? " · alerte active à la prescription" : ""
        }`,
      );
      onSaved?.();
      onClose?.();
    } catch (error) {
      toast.error(
        "Allergie",
        error instanceof Error ? error.message : "Enregistrement impossible",
      );
    } finally {
      setEnregistrement(false);
    }
  }, [
    patientId,
    dci,
    classe,
    reaction,
    severite,
    certitude,
    statut,
    dateDecouverte,
    commentaire,
    alertePrescription,
    toast,
    onSaved,
    onClose,
  ]);

  return (
    <Modal
      variant="center"
      size="md"
      title="Ajouter une allergie"
      subtitle={nomPatient || "Allergie médicamenteuse documentée au dossier"}
      icon={<ShieldAlert size={19} />}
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
            {enregistrement ? "Enregistrement…" : "Enregistrer l'allergie"}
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
            <label style={styleLabel} htmlFor="allergie-dci">
              Substance (DCI) <span aria-hidden="true">*</span>
            </label>
            <input
              id="allergie-dci"
              type="text"
              value={dci}
              onChange={(event) => setDci(event.target.value)}
              placeholder="Ex. : amoxicilline"
              maxLength={80}
              data-modal-autofocus
              aria-invalid={Boolean(erreurs.substance)}
              aria-describedby={
                erreurs.substance ? "allergie-substance-error" : "allergie-dci-aide"
              }
              style={{
                ...styleChamp,
                borderColor: erreurs.substance
                  ? "var(--color-danger)"
                  : "var(--color-border)",
              }}
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="allergie-classe">
              Classe thérapeutique
            </label>
            <input
              id="allergie-classe"
              type="text"
              value={classe}
              onChange={(event) => setClasse(event.target.value)}
              placeholder="Ex. : pénicillines"
              maxLength={80}
              style={styleChamp}
            />
          </div>
        </div>
        {erreurs.substance ? (
          <p id="allergie-substance-error" style={styleErreur}>
            {erreurs.substance}
          </p>
        ) : (
          <p id="allergie-dci-aide" style={{ ...styleAide, marginTop: 0 }}>
            La substance guide l'alerte automatique à la prescription ; la classe
            couvre les apparentés (pénicillines, AINS…).
          </p>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="allergie-reaction">
              Type de réaction
            </label>
            <Select
              id="allergie-reaction"
              value={reaction}
              onChange={(valeur) => setReaction(valeur)}
              options={REACTIONS}
              isMobile={isMobile}
              ariaLabel="Type de réaction allergique"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="allergie-severite">
              Sévérité
            </label>
            <Select
              id="allergie-severite"
              value={severite}
              onChange={(valeur) => setSeverite(valeur)}
              options={SEVERITES}
              isMobile={isMobile}
              ariaLabel="Sévérité de l'allergie"
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="allergie-certitude">
              Certitude
            </label>
            <Select
              id="allergie-certitude"
              value={certitude}
              onChange={(valeur) => setCertitude(valeur)}
              options={CERTITUDES}
              isMobile={isMobile}
              ariaLabel="Certitude de l'allergie"
            />
          </div>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <label style={styleLabel} htmlFor="allergie-statut">
              Statut
            </label>
            <Select
              id="allergie-statut"
              value={statut}
              onChange={(valeur) => setStatut(valeur)}
              options={STATUTS}
              isMobile={isMobile}
              ariaLabel="Statut de l'allergie"
            />
          </div>
        </div>

        <div>
          <span style={styleLabel} id="allergie-date-label">
            Date de découverte
          </span>
          <DatePicker
            value={dateDecouverte}
            onChange={(valeur) => setDateDecouverte(valeur ?? "")}
            placeholder="jj/mm/aaaa"
            isMobile={isMobile}
            typedEntry
            max={dateDuJourIso()}
            label="Date de découverte de l'allergie"
            error={erreurs.date}
            aria-labelledby="allergie-date-label"
          />
          {!erreurs.date && (
            <p style={styleAide}>Laissez vide si la date est inconnue.</p>
          )}
        </div>

        <div>
          <label style={styleLabel} htmlFor="allergie-commentaire">
            Commentaire <span style={{ fontWeight: 400 }}>(facultatif)</span>
          </label>
          <textarea
            id="allergie-commentaire"
            value={commentaire}
            onChange={(event) => setCommentaire(event.target.value)}
            rows={3}
            placeholder="Circonstances, traitement reçu, conduite à tenir…"
            style={{ ...styleChamp, resize: "vertical", minHeight: 72 }}
          />
        </div>

        {alertePrescription && (
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-2)",
              padding: "var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-danger-border)",
              background: "var(--color-danger-bg)",
            }}
          >
            <ShieldAlert
              size={16}
              aria-hidden="true"
              style={{
                color: "var(--color-danger)",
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
              <strong style={{ color: "var(--color-danger)" }}>
                Alerte de prescription.
              </strong>{" "}
              Cette allergie sera signalée en rouge avant toute prescription du
              produit et de sa classe.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AllergieFormModal;
