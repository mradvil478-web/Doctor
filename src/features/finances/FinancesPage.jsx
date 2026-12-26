import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, Plus, Scale, Wallet } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox } from "../../components/ui/Checkbox.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { SkeletonCards, SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { facturationApi } from "../../services/facturationApi.js";
import { getMedecins } from "../../services/medecinsApi.js";
import {
  equalExpenseShares,
  expenseAmount,
  expenseErrors,
  expenseValid,
} from "../../utils/expenses.js";

const fmtDA = (v) =>
  `${new Intl.NumberFormat("fr-FR").format(Number(v) || 0)} DA`;

const STATUT_DETAIL = {
  payee: ["Payée", "var(--color-success-bg, #e8f5e9)", "var(--color-success, #2e7d32)"],
  partielle: ["Partielle", "var(--color-warn-bg)", "var(--color-warn)"],
  en_attente: ["En attente", "var(--color-bg-subtle)", "var(--color-text-muted)"],
  en_retard: ["En retard", "var(--color-danger-bg, #fdecea)", "var(--color-danger)"],
  annulee: ["Annulée", "var(--color-bg-subtle)", "var(--color-text-muted)"],
  brouillon: ["Brouillon", "var(--color-bg-subtle)", "var(--color-text-muted)"],
};

const cardStyle = {
  background: "var(--color-white)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--spacing-4)",
  display: "flex",
  flexDirection: "column",
  gap: "var(--spacing-3)",
};

const inputStyle = {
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

const thStyle = {
  textAlign: "left",
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  color: "var(--color-text-muted)",
  padding: "8px",
  borderBottom: "1px solid var(--color-border-subtle)",
  whiteSpace: "nowrap",
};
const tdStyle = { padding: "8px", fontSize: "var(--text-sm)", verticalAlign: "top" };
const numStyle = { ...tdStyle, textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };

function badgeStatut(statut) {
  const [label, bg, fg] = STATUT_DETAIL[statut] ?? [statut ?? "—", "var(--color-bg-subtle)", "var(--color-text-muted)"];
  return (
    <span style={{
      display: "inline-flex", padding: "2px 8px", borderRadius: "var(--radius-full)",
      fontSize: "var(--text-xs)", fontWeight: 700, background: bg, color: fg, whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}

function DepenseModal({ isOpen, onClose, medecins, onCreated }) {
  const toast = useToast();
  const [libelle, setLibelle] = useState("");
  const [montantTxt, setMontantTxt] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [allocations, setAllocations] = useState({}); // medecin_id -> montant txt (présent = coché)
  const [saisie, setSaisie] = useState(false);
  const [erreursServeur, setErreursServeur] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setLibelle("");
      setMontantTxt("");
      setDate(new Date().toISOString().slice(0, 10));
      setNote("");
      setAllocations({});
      setErreursServeur(null);
    }
  }, [isOpen]);

  const montant = expenseAmount(montantTxt);
  const allocs = Object.entries(allocations).map(([medecin_id, txt]) => ({
    medecin_id,
    montant: expenseAmount(txt),
  }));
  // Même validation que le mock (src/utils/expenses.js, portage SmartClinic) :
  // la somme des parts doit égaler exactement le total, en dinars entiers.
  const erreurs = useMemo(
    () => expenseErrors(
      { libelle, date_depense: date, montant, note: note || undefined, allocations: allocs },
      medecins.map((m) => m.medecin_id),
    ),
    [libelle, date, montant, note, JSON.stringify(allocations), medecins],
  );
  const valide = expenseValid(erreurs);
  const sommeAllocs = allocs.reduce((acc, a) => acc + (a.montant ?? 0), 0);

  const repartirEgalement = () => {
    const parts = equalExpenseShares(montant, Object.keys(allocations).length);
    if (!parts) {
      toast.error("Dépense", "Saisissez d'abord un montant entier, puis cochez au moins un médecin.");
      return;
    }
    const next = {};
    Object.keys(allocations).forEach((id, i) => { next[id] = String(parts[i]); });
    setAllocations(next);
  };

  const submit = async () => {
    setSaisie(true);
    setErreursServeur(null);
    try {
      await facturationApi.creerDepense({
        libelle,
        montant,
        date_depense: date,
        note: note || null,
        allocations: allocs,
      });
      toast.success("Dépense enregistrée", `${libelle} — ${fmtDA(montant)}`);
      onCreated?.();
      onClose();
    } catch (error) {
      if (error?.details) setErreursServeur(error.details.allocations ?? error.message);
      toast.error("Dépense", error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setSaisie(false);
    }
  };

  return (
    <Modal
      variant="center"
      size="md"
      title="Nouvelle dépense"
      subtitle="Répartition par médecin : la somme des parts doit égaler le total (dinars entiers)."
      icon={<Wallet size={19} />}
      isOpen={isOpen}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button variant="primary" icon={<Plus size={14} />} loading={saisie} disabled={!valide} onClick={submit}>
            Enregistrer la dépense
          </Button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Libellé
          <input style={inputStyle} value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Ex. Loyer du cabinet — février 2026" />
          {erreurs.title && <span style={{ color: "var(--color-danger)", fontWeight: 500 }}>{erreurs.title}</span>}
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Montant total (DA)
            <input style={inputStyle} value={montantTxt} onChange={(e) => setMontantTxt(e.target.value)} placeholder="Ex. 12 000" inputMode="numeric" />
            {erreurs.amount && <span style={{ color: "var(--color-danger)", fontWeight: 500 }}>{erreurs.amount}</span>}
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Date
            <input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            {erreurs.date && <span style={{ color: "var(--color-danger)", fontWeight: 500 }}>{erreurs.date}</span>}
          </label>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Répartition entre médecins</span>
          {medecins.map((m) => {
            const checked = m.medecin_id in allocations;
            return (
              <div key={m.medecin_id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Checkbox
                  checked={checked}
                  onChange={(v) => setAllocations((prev) => {
                    const next = { ...prev };
                    if (v) next[m.medecin_id] = "";
                    else delete next[m.medecin_id];
                    return next;
                  })}
                  label={`${m.titre ?? "Dr"} ${m.prenom ?? ""} ${m.nom ?? ""}`.trim()}
                />
                <input
                  style={{ ...inputStyle, width: 140 }}
                  value={allocations[m.medecin_id] ?? ""}
                  disabled={!checked}
                  onChange={(e) => setAllocations((prev) => ({ ...prev, [m.medecin_id]: e.target.value }))}
                  placeholder="Montant (DA)"
                  inputMode="numeric"
                  aria-label={`Part de ${m.nom ?? m.medecin_id}`}
                />
              </div>
            );
          })}
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Button variant="secondary" size="sm" icon={<Scale size={13} />} onClick={repartirEgalement}>
              Répartir également
            </Button>
            <span style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}>
              Réparti : <strong>{fmtDA(sommeAllocs)}</strong>
              {montant != null && sommeAllocs !== montant
                ? ` — reste ${fmtDA(Math.abs(montant - sommeAllocs))} ${sommeAllocs < montant ? "à répartir" : "en trop"}`
                : montant != null ? " — total atteint" : ""}
            </span>
          </div>
          {(erreurs.allocations || erreursServeur) && (
            <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--color-danger)", fontSize: "var(--text-sm)", fontWeight: 600 }}>
              <CircleAlert size={14} /> {erreurs.allocations ?? erreursServeur}
            </span>
          )}
        </div>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Note (optionnel)
          <input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Précision libre" />
        </label>
      </div>
    </Modal>
  );
}

export const FinancesPage = ({ isMobile }) => {
  const toast = useToast();
  const [onglet, setOnglet] = useState("factures");
  const [resume, setResume] = useState(null);
  const [factures, setFactures] = useState([]);
  const [depenses, setDepenses] = useState([]);
  const [medecins, setMedecins] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [modalDepense, setModalDepense] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const [res, fac, dep, med] = await Promise.all([
        facturationApi.getResume(),
        facturationApi.getFactures(),
        facturationApi.getDepenses(),
        getMedecins(),
      ]);
      setResume(res);
      setFactures(Array.isArray(fac) ? fac : (fac?.rows ?? []));
      setDepenses(Array.isArray(dep) ? dep : (dep?.rows ?? []));
      setMedecins(Array.isArray(med) ? med : []);
    } catch (error) {
      toast.error("Finances", error instanceof Error ? error.message : "Chargement impossible.");
    } finally {
      setChargement(false);
    }
  }, []); // toast via contexte

  useEffect(() => { charger(); }, [charger]);

  if (chargement && !resume) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
        <SkeletonCards count={4} isMobile={isMobile} />
        <SkeletonTable rows={6} />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
      {resume && (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(${isMobile ? "150px" : "200px"}, 1fr))`, gap: 12 }}>
          <StatCard label="Total facturé" value={fmtDA(resume.total_facture)} icon={<Wallet size={16} />} />
          <StatCard label="Encaissé" value={fmtDA(resume.total_encaisse)} sub={`${resume.nb_factures} facture(s)`} icon={<Wallet size={16} />} />
          <StatCard label="Reste à payer" value={fmtDA(resume.total_reste)} warn={resume.total_reste > 0} icon={<Wallet size={16} />} />
          <StatCard label="Dépenses" value={fmtDA(resume.total_depenses)} sub={`Solde estimé : ${fmtDA(resume.solde_estime)}`} icon={<Wallet size={16} />} />
        </div>
      )}

      <Tabs
        variant="pills"
        activeId={onglet}
        onChange={setOnglet}
        tabs={[
          { id: "factures", label: "Factures" },
          { id: "depenses", label: "Dépenses" },
          { id: "medecins", label: "Par médecin" },
        ]}
      />

      {onglet === "factures" && (
        <section style={cardStyle} aria-label="Factures">
          {factures.length === 0 ? (
            <EmptyState icon={<Wallet size={22} />} title="Aucune facture" body="Aucune facture n'a encore été émise dans le cabinet." />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={thStyle}>N°</th><th style={thStyle}>Patient</th><th style={thStyle}>Médecin</th>
                    <th style={thStyle}>Date</th><th style={{ ...thStyle, textAlign: "right" }}>Total</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Payé</th><th style={{ ...thStyle, textAlign: "right" }}>Reste</th>
                    <th style={thStyle}>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {factures.map((f) => (
                    <tr key={f.facture_id}>
                      <td style={tdStyle}>{f.numero_facture}</td>
                      <td style={tdStyle}>{f.patient_prenom} {f.patient_nom}</td>
                      <td style={tdStyle}>{f.medecin_nom}</td>
                      <td style={tdStyle}>{String(f.date_facture ?? "").slice(0, 10)}</td>
                      <td style={numStyle}>{fmtDA(f.montant_total)}</td>
                      <td style={numStyle}>{fmtDA(f.montant_paye)}</td>
                      <td style={numStyle}>{fmtDA(f.reste_du)}</td>
                      <td style={tdStyle}>{badgeStatut(f.statut_detail ?? f.statut)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Chaque encaissement est attribué au médecin de la facture (revenu individuel, aucun transfert au remplaçant).
          </p>
        </section>
      )}

      {onglet === "depenses" && (
        <section style={cardStyle} aria-label="Dépenses">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: "var(--text-md)" }}>Journal des dépenses ({depenses.length})</h3>
            <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={() => setModalDepense(true)}>
              Nouvelle dépense
            </Button>
          </div>
          {depenses.length === 0 ? (
            <EmptyState icon={<Wallet size={22} />} title="Aucune dépense" body="Créez une première dépense avec sa répartition par médecin." size="sm" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {depenses.map((d, index) => (
                <div key={d.depense_id ?? index} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 4px", borderTop: index === 0 ? "none" : "1px solid var(--color-border-subtle)", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", minWidth: 92 }}>{String(d.date_depense ?? "").slice(0, 10)}</span>
                  <span style={{ flex: 1, minWidth: 220 }}>
                    <strong>{d.libelle}</strong>
                    {(d.allocations ?? []).length > 0 ? (
                      <span style={{ display: "block", fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
                        {(d.allocations ?? []).map((a) => `${a.medecin_nom ?? a.medecin_id} : ${fmtDA(a.montant)}`).join(" · ")}
                      </span>
                    ) : (
                      <span style={{ display: "block", fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>Non ventilée par médecin (ancienne dépense)</span>
                    )}
                  </span>
                  <strong style={{ fontVariantNumeric: "tabular-nums" }}>{fmtDA(d.montant)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {onglet === "medecins" && (
        <section style={cardStyle} aria-label="Revenus et charges par médecin">
          {!resume?.par_medecin?.length ? (
            <EmptyState icon={<Wallet size={22} />} title="Aucune donnée" body="Aucune facture ni dépense ventilée pour le moment." size="sm" />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Médecin</th><th style={{ ...thStyle, textAlign: "right" }}>Factures</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Facturé</th><th style={{ ...thStyle, textAlign: "right" }}>Encaissé</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Reste</th><th style={{ ...thStyle, textAlign: "right" }}>Charges (dépenses)</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Net estimé</th>
                  </tr>
                </thead>
                <tbody>
                  {resume.par_medecin.map((r) => (
                    <tr key={r.medecin_id}>
                      <td style={tdStyle}>{r.medecin_nom}</td>
                      <td style={numStyle}>{r.nb_factures}</td>
                      <td style={numStyle}>{fmtDA(r.total_facture)}</td>
                      <td style={numStyle}>{fmtDA(r.total_encaisse)}</td>
                      <td style={numStyle}>{fmtDA(r.total_reste)}</td>
                      <td style={numStyle}>{fmtDA(r.charges_depense)}</td>
                      <td style={numStyle}>{fmtDA(r.total_encaisse - r.charges_depense)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Charges = parts des dépenses ventilées par médecin (onglet Dépenses). Les anciennes dépenses non ventilées n&apos;apparaissent que dans le total du cabinet.
          </p>
        </section>
      )}

      <DepenseModal isOpen={modalDepense} onClose={() => setModalDepense(false)} medecins={medecins} onCreated={charger} />
    </div>
  );
};
