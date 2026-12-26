import { useCallback, useEffect, useRef, useState } from "react";
import {
  Armchair,
  Megaphone,
  Plus,
  Stethoscope,
  TriangleAlert,
} from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox } from "../../components/ui/Checkbox.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import {
  addAttente,
  getAttente,
  updateAttenteStatut,
} from "../../services/agendaApi.js";
import { getMedecins } from "../../services/medecinsApi.js";
import { searchPatients } from "../../services/patientsApi.js";

const STATUT_LABELS = {
  en_attente: "En attente",
  appele: "Appelé",
  en_consultation: "En consultation",
  termine: "Terminé",
  annule: "Annulé",
  rdv_attribue: "RDV attribué",
};

const RANG_STATUT = { en_attente: 0, appele: 1, en_consultation: 2, rdv_attribue: 3, termine: 4, annule: 5 };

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

const cardStyle = {
  background: "var(--color-white)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--spacing-4)",
  display: "flex",
  flexDirection: "column",
  gap: "var(--spacing-3)",
};

const badgeStyle = (bg, fg) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "2px 8px",
  borderRadius: "var(--radius-full)",
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  background: bg,
  color: fg,
  whiteSpace: "nowrap",
});

export const SalleAttentePage = ({ onNavigate, isMobile }) => {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [medecins, setMedecins] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState("");
  const [resultats, setResultats] = useState([]);
  const [patient, setPatient] = useState(null);
  const [medecinId, setMedecinId] = useState("");
  const [motif, setMotif] = useState("");
  const [urgence, setUrgence] = useState(false);
  const [saisie, setSaisie] = useState(false);
  const timerRef = useRef(null);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const [attente, medResp] = await Promise.all([getAttente(), getMedecins()]);
      setRows(attente);
      setMedecins(Array.isArray(medResp) ? medResp : []);
    } catch (error) {
      toast.error("Salle d'attente", error instanceof Error ? error.message : "Chargement impossible.");
    } finally {
      setChargement(false);
    }
  }, []); // toast via contexte

  useEffect(() => { charger(); }, [charger]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (recherche.trim().length < 2) {
      setResultats([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const res = await searchPatients({ q: recherche.trim(), limit: 8 });
        setResultats(res.rows ?? []);
      } catch {
        setResultats([]);
      }
    }, 350);
    return () => clearTimeout(timerRef.current);
  }, [recherche]);

  const changerStatut = async (item, statut, apres) => {
    try {
      await updateAttenteStatut(item.attente_id, statut);
      if (apres === "visite") {
        onNavigate?.({ route: "Visite", patientId: item.patient_id });
        return;
      }
      toast.success("Salle d'attente", `${item.patient_prenom ?? ""} ${item.patient_nom ?? ""} → ${STATUT_LABELS[statut] ?? statut}`);
      charger();
    } catch (error) {
      toast.error("Salle d'attente", error instanceof Error ? error.message : "Mise à jour impossible.");
    }
  };

  const inscrire = async () => {
    if (!patient || !medecinId) {
      toast.error("Inscription", "Sélectionnez un patient et un médecin.");
      return;
    }
    setSaisie(true);
    try {
      await addAttente({
        patient_id: patient.patient_id,
        medecin_id: medecinId,
        specialite_id: medecins.find((m) => m.medecin_id === medecinId)?.specialite_id ?? null,
        motif: motif || null,
        urgence,
      });
      toast.success("Salle d'attente", "Patient inscrit dans la file.");
      setPatient(null);
      setRecherche("");
      setMotif("");
      setUrgence(false);
      charger();
    } catch (error) {
      toast.error("Inscription", error instanceof Error ? error.message : "Inscription impossible.");
    } finally {
      setSaisie(false);
    }
  };

  const triees = [...rows].sort((a, b) => {
    const rang = (RANG_STATUT[a.statut] ?? 9) - (RANG_STATUT[b.statut] ?? 9);
    if (rang !== 0) return rang;
    if (!!a.urgence !== !!b.urgence) return a.urgence ? -1 : 1;
    return String(a.date_inscription ?? "").localeCompare(String(b.date_inscription ?? ""));
  });
  const actives = triees.filter((r) => ["en_attente", "appele", "en_consultation", "rdv_attribue"].includes(r.statut));
  const cloturees = triees.filter((r) => !actives.includes(r));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
      <section style={cardStyle} aria-label="Inscrire un patient sans rendez-vous">
        <h3 style={{ margin: 0, fontSize: "var(--text-md)", display: "flex", alignItems: "center", gap: 8 }}>
          <Plus size={16} /> Inscrire un patient dans la file
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "2fr 1fr 2fr", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Patient
            <input style={inputStyle} value={recherche} onChange={(e) => { setRecherche(e.target.value); setPatient(null); }} placeholder="Rechercher un patient…" />
            {resultats.length > 0 && (
              <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {resultats.map((p) => (
                  <button
                    key={p.patient_id}
                    type="button"
                    onClick={() => setPatient(p)}
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: "var(--radius-md)",
                      border: `1px solid ${patient?.patient_id === p.patient_id ? "var(--color-primary)" : "var(--color-border-subtle)"}`,
                      background: patient?.patient_id === p.patient_id ? "var(--color-primary-bg, #e8eefc)" : "var(--color-white)",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      fontSize: "var(--text-sm)",
                    }}
                  >
                    {(p.prenom ?? "")} {(p.nom ?? "")}{p.numero_dossier ? ` · ${p.numero_dossier}` : ""}
                  </button>
                ))}
              </span>
            )}
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Médecin
            <Select
              value={medecinId}
              onChange={setMedecinId}
              placeholder="Médecin"
              options={medecins.map((m) => ({
                value: m.medecin_id,
                label: `${m.titre ?? "Dr"} ${m.prenom ?? ""} ${m.nom ?? ""}`.trim(),
                sublabel: m.nom_specialite ?? m.specialite_id ?? undefined,
              }))}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Motif
            <input style={inputStyle} value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Motif de la visite" />
          </label>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <Checkbox checked={urgence} onChange={setUrgence} label="Urgence — passe en tête de file" />
          <Button variant="primary" icon={<Plus size={14} />} loading={saisie} onClick={inscrire}>
            Inscrire dans la file
          </Button>
        </div>
      </section>

      {chargement ? (
        <SkeletonTable rows={5} />
      ) : actives.length === 0 ? (
        <EmptyState icon={<Armchair size={22} />} title="File vide" body="Aucun patient en attente. Inscrivez un patient ci-dessus ou faites arriver un rendez-vous depuis l'agenda." />
      ) : (
        <section style={cardStyle} aria-label="File d'attente">
          <h3 style={{ margin: 0, fontSize: "var(--text-md)" }}>File d&apos;attente ({actives.length})</h3>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {actives.map((item, index) => (
              <div
                key={item.attente_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 4px",
                  borderTop: index === 0 ? "none" : "1px solid var(--color-border-subtle)",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontWeight: 800, fontVariantNumeric: "tabular-nums", minWidth: 28 }}>#{index + 1}</span>
                <span style={{ flex: 1, minWidth: 200 }}>
                  <strong>{item.patient_prenom} {item.patient_nom}</strong>
                  {item.medecin_nom ? <span style={{ color: "var(--color-text-muted)" }}> · {item.medecin_nom}</span> : null}
                  {item.motif ? <span style={{ display: "block", fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>{item.motif}</span> : null}
                </span>
                {item.urgence && (
                  <span style={badgeStyle("var(--color-danger-bg, #fdecea)", "var(--color-danger)")}>
                    <TriangleAlert size={12} /> Urgence
                  </span>
                )}
                <span style={badgeStyle(
                  item.statut === "appele" ? "var(--color-warn-bg)" : item.statut === "en_consultation" ? "var(--color-primary)" : "var(--color-bg-subtle)",
                  item.statut === "appele" ? "var(--color-warn)" : item.statut === "en_consultation" ? "var(--color-white)" : "var(--color-text-muted)",
                )}>
                  {STATUT_LABELS[item.statut] ?? item.statut}
                </span>
                {item.statut === "en_attente" && (
                  <Button variant="secondary" size="sm" icon={<Megaphone size={13} />} onClick={() => changerStatut(item, "appele")}>Appeler</Button>
                )}
                {(item.statut === "en_attente" || item.statut === "appele") && (
                  <Button variant="primary" size="sm" icon={<Stethoscope size={13} />} onClick={() => changerStatut(item, "en_consultation", "visite")}>
                    Consultation
                  </Button>
                )}
                {item.statut === "en_consultation" && (
                  <Button variant="secondary" size="sm" onClick={() => changerStatut(item, "termine")}>Terminer</Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => changerStatut(item, "annule")}>Retirer</Button>
              </div>
            ))}
          </div>
          {cloturees.length > 0 && (
            <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
              {cloturees.length} entrée(s) clôturée(s) (terminée ou retirée).
            </p>
          )}
        </section>
      )}
    </div>
  );
};
