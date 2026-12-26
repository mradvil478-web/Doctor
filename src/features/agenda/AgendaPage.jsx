import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Stethoscope,
} from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import {
  createRdv,
  getCreneaux,
  rdvAction,
} from "../../services/agendaApi.js";
import { getMedecins } from "../../services/medecinsApi.js";
import { searchPatients } from "../../services/patientsApi.js";
import { addDays, clockOf, minutesOf } from "../../utils/agendaSlots.js";

const aujourdhuiISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const STATUT_LABELS = {
  planifie: "Planifié",
  en_salle: "En salle",
  en_cours: "En consultation",
  termine: "Terminé",
  annule: "Annulé",
  absent: "Absent",
};

const inputStyle = {
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  fontFamily: "inherit",
  fontSize: "var(--text-base)",
  color: "var(--color-text)",
  background: "var(--color-white)",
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

function StatutBadge({ statut }) {
  const styles = {
    planifie: ["var(--color-info-bg, #e3f2fd)", "var(--color-primary)"],
    en_salle: ["var(--color-warn-bg)", "var(--color-warn)"],
    en_cours: ["var(--color-primary)", "var(--color-white)"],
    termine: ["var(--color-success-bg, #e8f5e9)", "var(--color-success, #2e7d32)"],
    annule: ["var(--color-bg-subtle)", "var(--color-text-muted)"],
    absent: ["var(--color-danger-bg, #fdecea)", "var(--color-danger)"],
  }[statut] ?? ["var(--color-bg-subtle)", "var(--color-text-muted)"];
  return <span style={badgeStyle(styles[0], styles[1])}>{STATUT_LABELS[statut] ?? statut}</span>;
}

function NouveauRdvModal({ isOpen, onClose, date, medecins, creneaux, medecinInitial, heureInitiale, onCreated }) {
  const toast = useToast();
  const [recherche, setRecherche] = useState("");
  const [patients, setPatients] = useState([]);
  const [patient, setPatient] = useState(null);
  const [medecinId, setMedecinId] = useState(medecinInitial ?? "");
  const [heure, setHeure] = useState(heureInitiale ?? "");
  const [motif, setMotif] = useState("");
  const [saisie, setSaisie] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMedecinId(medecinInitial ?? "");
      setHeure(heureInitiale ?? "");
      setPatient(null);
      setRecherche("");
      setPatients([]);
      setMotif("");
    }
  }, [isOpen, medecinInitial, heureInitiale]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (recherche.trim().length < 2) {
      setPatients([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const res = await searchPatients({ q: recherche.trim(), limit: 8 });
        setPatients(res.rows ?? []);
      } catch {
        setPatients([]);
      }
    }, 350);
    return () => clearTimeout(timerRef.current);
  }, [recherche]);

  const heuresLibres = useMemo(
    () =>
      [...new Set(
        (creneaux ?? [])
          .filter((c) => c.statut === "libre" && (!medecinId || c.medecin_id === medecinId))
          .map((c) => c.heure_debut),
      )].sort(),
    [creneaux, medecinId],
  );

  const submit = async () => {
    if (!patient || !medecinId || !heure) {
      toast.error("Nouveau rendez-vous", "Sélectionnez un patient, un médecin et un horaire libre.");
      return;
    }
    setSaisie(true);
    try {
      await createRdv({
        patient_id: patient.patient_id,
        medecin_id: medecinId,
        date_rdv: date,
        heure_debut: heure,
        heure_fin: clockOf(minutesOf(heure) + 20),
        motif: motif || null,
        type_rdv: "standard",
      });
      toast.success("Rendez-vous créé", `${patient.prenom ?? ""} ${patient.nom ?? ""} — ${heure}`);
      onCreated?.();
      onClose();
    } catch (error) {
      toast.error("Nouveau rendez-vous", error instanceof Error ? error.message : "Échec de la création.");
    } finally {
      setSaisie(false);
    }
  };

  return (
    <Modal
      variant="center"
      size="md"
      title="Nouveau rendez-vous"
      subtitle={`Créneaux générés depuis les horaires du cabinet — ${date}`}
      icon={<CalendarDays size={19} />}
      isOpen={isOpen}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button variant="primary" icon={<Plus size={14} />} loading={saisie} onClick={submit}>
            Créer le rendez-vous
          </Button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Patient
          <input
            style={inputStyle}
            value={recherche}
            onChange={(e) => { setRecherche(e.target.value); setPatient(null); }}
            placeholder="Recherche par nom, prénom ou n° de dossier (2 caractères min.)"
          />
        </label>
        {patients.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {patients.map((p) => (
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
                {(p.prenom ?? "")} {(p.nom ?? "")}
                {p.numero_dossier ? ` · ${p.numero_dossier}` : ""}
              </button>
            ))}
          </div>
        )}
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Médecin
          <Select
            value={medecinId}
            onChange={setMedecinId}
            placeholder="Sélectionner un médecin"
            options={medecins.map((m) => ({
              value: m.medecin_id,
              label: `${m.titre ?? "Dr"} ${m.prenom ?? ""} ${m.nom ?? ""}`.trim(),
              sublabel: m.nom_specialite ?? m.specialite_id ?? undefined,
            }))}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Horaire libre
          <Select
            value={heure}
            onChange={setHeure}
            placeholder={medecinId ? "Choisir un créneau libre" : "Choisir d'abord le médecin"}
            options={heuresLibres.map((h) => ({ value: h, label: h }))}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "var(--text-sm)", fontWeight: 600 }}>
          Motif (optionnel)
          <input style={inputStyle} value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Motif du rendez-vous" />
        </label>
      </div>
    </Modal>
  );
}

export const AgendaPage = ({ medecinId: medecinSession, onNavigate, isMobile }) => {
  const toast = useToast();
  const [date, setDate] = useState(aujourdhuiISO());
  const [filtreMedecin, setFiltreMedecin] = useState(medecinSession ?? "");
  const [medecins, setMedecins] = useState([]);
  const [data, setData] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [modalRdv, setModalRdv] = useState(null);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const [medResp, crResp] = await Promise.all([
        getMedecins(),
        getCreneaux(date, filtreMedecin || undefined),
      ]);
      setMedecins(Array.isArray(medResp) ? medResp : []);
      setData(crResp);
    } catch (error) {
      toast.error("Agenda", error instanceof Error ? error.message : "Chargement impossible.");
    } finally {
      setChargement(false);
    }
  }, [date, filtreMedecin]); // toast stable via contexte

  useEffect(() => { charger(); }, [charger]);

  const parMedecin = useMemo(() => {
    const groupes = new Map();
    for (const c of data?.creneaux ?? []) {
      if (!groupes.has(c.medecin_id)) groupes.set(c.medecin_id, []);
      groupes.get(c.medecin_id).push(c);
    }
    return [...groupes.entries()];
  }, [data]);

  const nomMedecin = useCallback((medecinId) => {
    const m = medecins.find((item) => item.medecin_id === medecinId);
    return m ? `${m.titre ?? "Dr"} ${m.prenom ?? ""} ${m.nom ?? ""}`.trim() : medecinId;
  }, [medecins]);

  const agir = async (rdvId, action) => {
    try {
      await rdvAction(rdvId, action);
      toast.success("Agenda", "Statut du rendez-vous mis à jour.");
      charger();
    } catch (error) {
      toast.error("Agenda", error instanceof Error ? error.message : "Action impossible.");
    }
  };

  const nbReserves = (data?.creneaux ?? []).filter((c) => c.statut === "reserve").length;
  const nbLibres = (data?.creneaux ?? []).filter((c) => c.statut === "libre").length;
  const ferme = data && data.horaires && !data.horaires.on;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
      <div style={{ ...cardStyle, flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Button variant="secondary" size="sm" icon={<ChevronLeft size={14} />} onClick={() => setDate(addDays(date, -1))}>Jour préc.</Button>
          <input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date de l'agenda" />
          <Button variant="secondary" size="sm" icon={<ChevronRight size={14} />} iconPosition="right" onClick={() => setDate(addDays(date, 1))}>Jour suiv.</Button>
          <Button variant="ghost" size="sm" onClick={() => setDate(aujourdhuiISO())}>Aujourd&apos;hui</Button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: isMobile ? undefined : 320, flex: 1 }}>
          <Select
            value={filtreMedecin}
            onChange={setFiltreMedecin}
            placeholder="Tous les médecins"
            options={[
              { value: "", label: "Tous les médecins" },
              ...medecins.map((m) => ({
                value: m.medecin_id,
                label: `${m.titre ?? "Dr"} ${m.prenom ?? ""} ${m.nom ?? ""}`.trim(),
                sublabel: m.nom_specialite ?? m.specialite_id ?? undefined,
              })),
            ]}
          />
        </div>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setModalRdv({})}>
          Nouveau RDV
        </Button>
      </div>

      {data && !ferme && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={badgeStyle("var(--color-primary-bg, #e8eefc)", "var(--color-primary)")}>{nbReserves} rendez-vous</span>
          <span style={badgeStyle("var(--color-success-bg, #e8f5e9)", "var(--color-success, #2e7d32)")}>{nbLibres} créneaux libres</span>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Horaires : {data.horaires?.open} – {data.horaires?.close} · créneau de {data.slot_minutes} min
          </span>
        </div>
      )}

      {data?.plages_libres?.length > 0 && (
        <div style={cardStyle}>
          <h3 style={{ margin: 0, fontSize: "var(--text-md)", display: "flex", alignItems: "center", gap: 8 }}>
            <Clock size={16} /> Plages libres résumées
          </h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {data.plages_libres.map((plage, index) => (
              <button
                key={`${plage.medecin_id}-${plage.heure_debut}-${index}`}
                type="button"
                onClick={() => setModalRdv({ medecinId: plage.medecin_id, heure: plage.heure_debut })}
                style={{
                  ...badgeStyle("var(--color-success-bg, #e8f5e9)", "var(--color-success, #2e7d32)"),
                  cursor: "pointer",
                  border: "1px solid var(--color-success, #2e7d32)",
                  fontFamily: "inherit",
                  fontSize: "var(--text-sm)",
                  padding: "6px 12px",
                }}
                title="Réserver sur cette plage"
              >
                {nomMedecin(plage.medecin_id)} · {plage.nb_creneaux} créneaux · {plage.heure_debut} – {plage.heure_fin}
              </button>
            ))}
          </div>
        </div>
      )}

      {chargement ? (
        <SkeletonTable rows={6} />
      ) : ferme ? (
        <EmptyState icon={<CalendarDays size={22} />} title="Cabinet fermé ce jour" body="Les horaires du cabinet prévoient une fermeture ce jour-là : aucun créneau n'est généré." />
      ) : parMedecin.length === 0 ? (
        <EmptyState icon={<CalendarDays size={22} />} title="Aucun créneau" body="Aucun médecin ne travaille selon les horaires configurés pour cette date." />
      ) : (
        parMedecin.map(([medecinId, creneaux]) => (
          <section key={medecinId} style={cardStyle} aria-label={`Agenda de ${nomMedecin(medecinId)}`}>
            <h3 style={{ margin: 0, fontSize: "var(--text-md)" }}>{nomMedecin(medecinId)}</h3>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {creneaux.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 4px",
                    borderTop: "1px solid var(--color-border-subtle)",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, minWidth: 110 }}>
                    {c.heure_debut} – {c.heure_fin}
                  </span>
                  {c.statut === "reserve" ? (
                    <>
                      <span style={{ flex: 1, minWidth: 180 }}>
                        <strong>{c.patient_prenom} {c.patient_nom}</strong>
                        {c.motif ? <span style={{ color: "var(--color-text-muted)" }}> — {c.motif}</span> : null}
                      </span>
                      <StatutBadge statut={c.statut_rdv} />
                      {c.statut_rdv === "planifie" && (
                        <>
                          <Button variant="secondary" size="sm" onClick={() => agir(c.rdv_id, "arrivee")}>Arrivée</Button>
                          <Button variant="ghost" size="sm" onClick={() => agir(c.rdv_id, "absent")}>Absent</Button>
                        </>
                      )}
                      {(c.statut_rdv === "en_salle" || c.statut_rdv === "en_cours" || c.statut_rdv === "planifie") && c.patient_id && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<Stethoscope size={13} />}
                          onClick={() => onNavigate?.({ route: "Visite", patientId: c.patient_id })}
                        >
                          Consultation
                        </Button>
                      )}
                      {(c.statut_rdv === "planifie" || c.statut_rdv === "en_salle") && (
                        <Button variant="ghost" size="sm" onClick={() => agir(c.rdv_id, "annuler")}>Annuler</Button>
                      )}
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1, color: "var(--color-text-muted)" }}>Créneau libre</span>
                      <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={() => setModalRdv({ medecinId: c.medecin_id, heure: c.heure_debut })}>
                        Réserver
                      </Button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <NouveauRdvModal
        isOpen={modalRdv !== null}
        onClose={() => setModalRdv(null)}
        date={date}
        medecins={medecins}
        creneaux={data?.creneaux ?? []}
        medecinInitial={modalRdv?.medecinId}
        heureInitiale={modalRdv?.heure}
        onCreated={charger}
      />
    </div>
  );
};
