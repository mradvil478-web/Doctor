import { useState } from "react";
import { LoaderCircle, Wallet, X } from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { paiementsApi } from "../../services/paiementsApi.js";
import {
  MODES_PAIEMENT,
  MODES_PAIEMENT_ACTIFS,
  formatMontant,
} from "../../utils/facturation.js";

const reglementInputStyle = {
  width: "100%",
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  fontFamily: "inherit",
  fontSize: "var(--text-base)",
  color: "var(--color-text)",
  background: "var(--color-white)",
  boxSizing: "border-box",
};

const reglementButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  height: "var(--btn-h-md)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
};

const reglementPrimaryButton = {
  ...reglementButtonBase,
  padding: "0 var(--spacing-4)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

const reglementSecondaryButton = {
  ...reglementButtonBase,
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

const reglementLabelStyle = {
  display: "block",
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "var(--color-text-muted)",
  marginBottom: 4,
};

export const ReglementModal = ({ facture, patientNom, onClose, onRegle }) => {
  const toast = useToast();
  const resteDu = Math.max(0, Number(facture.reste_du) || 0);
  const [reglementMontant, setReglementMontant] = useState(String(resteDu));
  const [modePaiement, setModePaiement] = useState("especes");
  const [enregistrement, setEnregistrement] = useState(false);
  const reglementMontant2 = Number(reglementMontant);
  const resteDu2 = Number.isFinite(reglementMontant2)
    ? Math.max(0, resteDu - reglementMontant2)
    : resteDu;
  const lancerEnregistrerPaiement = async () => {
    if (!Number.isFinite(reglementMontant2) || reglementMontant2 <= 0) {
      toast.error(
        "Montant invalide",
        "Le montant du règlement doit être positif.",
      );
      return;
    }
    if (reglementMontant2 > resteDu) {
      toast.error(
        "Montant invalide",
        `Le règlement ne peut pas dépasser le reste dû (${formatMontant(resteDu)}).`,
      );
      return;
    }
    setEnregistrement(true);
    try {
      await paiementsApi.enregistrerPaiement({
        facture_id: facture.facture_id,
        patient_id: facture.patient_id,
        montant_paye: reglementMontant2,
        mode_paiement: modePaiement,
        reference_paiement: undefined,
      });
      toast.success(
        resteDu2 === 0 ? "Facture soldée" : "Règlement enregistré",
        `${facture.numero_facture} — ${formatMontant(reglementMontant2)} (${MODES_PAIEMENT[modePaiement].label})` +
          (resteDu2 > 0 ? ` — reste dû ${formatMontant(resteDu2)}.` : "."),
      );
      onRegle();
    } catch (error) {
      toast.error(
        "Règlement impossible",
        error instanceof Error ? error.message : "Erreur inconnue.",
      );
    } finally {
      setEnregistrement(false);
    }
  };
  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (!enregistrement && event.target === event.currentTarget) {
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        padding: "var(--spacing-4)",
        background: "rgba(15,23,42,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={`Régler le reste dû de ${facture.numero_facture}`}
        onSubmit={(event) => {
          event.preventDefault();
          lancerEnregistrerPaiement();
        }}
        style={{
          width: "100%",
          maxWidth: 500,
          background: "var(--color-white)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-xl)",
          padding: "var(--spacing-5)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-3)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
          }}
        >
          <Wallet
            size={18}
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
            Régler le reste dû
          </strong>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            disabled={enregistrement}
            style={{
              border: "none",
              background: "none",
              cursor: "pointer",
              color: "var(--color-text-muted)",
              display: "flex",
            }}
          >
            <X size={17} />
          </button>
        </div>
        <div
          style={{
            padding: "var(--spacing-3)",
            borderRadius: "var(--radius-md)",
            background: "var(--color-surface)",
            fontSize: "var(--text-sm)",
            color: "var(--color-text-secondary)",
          }}
        >
          <strong
            style={{
              color: "var(--color-text)",
            }}
          >
            {facture.numero_facture}
          </strong>
          {" · "}
          {patientNom}
          <br />
          {"Total "}
          {formatMontant(facture.montant_total_ttc)}
          {" · déjà payé "}
          {formatMontant(facture.montant_paye)}
          {" · reste dû "}
          <strong
            style={{
              color: "var(--color-danger)",
            }}
          >
            {formatMontant(resteDu)}
          </strong>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--spacing-3)",
          }}
        >
          <div>
            <label style={reglementLabelStyle} htmlFor="reglement-montant">
              Montant réglé (DZD)
            </label>
            <input
              id="reglement-montant"
              type="number"
              min={0.01}
              max={resteDu}
              step="0.01"
              value={reglementMontant}
              onChange={(event) => setReglementMontant(event.target.value)}
              style={reglementInputStyle}
              autoFocus
            />
          </div>
          <div>
            <label style={reglementLabelStyle} htmlFor="reglement-mode">
              Mode de paiement
            </label>
            <select
              id="reglement-mode"
              value={modePaiement}
              onChange={(event) => setModePaiement(event.target.value)}
              style={{
                ...reglementInputStyle,
                cursor: "pointer",
              }}
            >
              {MODES_PAIEMENT_ACTIFS.map((item) => (
                <option key={item} value={item}>
                  {MODES_PAIEMENT[item].label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: 700,
            color: resteDu2 > 0 ? "var(--color-warn)" : "var(--color-success)",
          }}
        >
          {resteDu2 > 0
            ? `Reste dû après ce règlement : ${formatMontant(resteDu2)}`
            : "Cette facture sera entièrement soldée."}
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
            onClick={onClose}
            disabled={enregistrement}
            style={reglementSecondaryButton}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={enregistrement}
            style={{
              ...reglementPrimaryButton,
              opacity: enregistrement ? 0.6 : 1,
            }}
          >
            {enregistrement ? (
              <LoaderCircle size={14} className="u-spin" />
            ) : (
              <Wallet size={14} />
            )}
            {" Enregistrer le règlement"}
          </button>
        </div>
      </form>
    </div>
  );
};
