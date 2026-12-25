import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  CircleAlert,
  LoaderCircle,
  RotateCcw,
  Save,
  Search,
  Stethoscope,
  UserRoundX,
} from "lucide-react";
import { Checkbox } from "../../components/ui/Checkbox.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import {
  getListesConsultation,
  updateListesConsultation,
} from "../../services/listesConsultationApi.js";
import {
  getMotifs,
  getMotifsSpecialite,
  searchDiagnostics,
} from "../../services/motifsApi.js";

const listeButtonBase = {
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

const listePrimaryButton = {
  ...listeButtonBase,
  padding: "0 var(--spacing-4)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

const listeSecondaryButton = {
  ...listeButtonBase,
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

const listeSmallButton = {
  ...listeButtonBase,
  height: "var(--btn-h-sm, 30px)",
  padding: "0 var(--spacing-2)",
  background: "transparent",
  color: "var(--color-text-muted)",
  fontSize: "var(--text-sm)",
  fontWeight: 700,
};

const listeSearchInputStyle = {
  width: "100%",
  height: "var(--btn-h-md)",
  padding: "0 var(--spacing-3) 0 32px",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border)",
  fontFamily: "inherit",
  fontSize: "var(--text-base)",
  color: "var(--color-text)",
  background: "var(--color-white)",
  boxSizing: "border-box",
};

const listeCardStyle = {
  background: "var(--color-white)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--spacing-4)",
  display: "flex",
  flexDirection: "column",
  gap: "var(--spacing-3)",
  minWidth: 0,
};

const listeCardTitleStyle = {
  display: "flex",
  alignItems: "center",
  gap: "var(--spacing-2)",
  fontSize: "var(--text-md)",
  fontWeight: 800,
  color: "var(--color-text)",
  margin: 0,
};

const listeBadgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "2px 8px",
  borderRadius: "var(--radius-full)",
  fontSize: "var(--text-xs)",
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const groupeTitreStyle = {
  padding: "8px 6px 2px",
  fontSize: "var(--text-xs)",
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  color: "var(--color-text-muted)",
};

// Regroupe les éléments par spécialité (ordre de première apparition conservé).
const grouperParSpecialite = (items) => {
  const groupes = [];
  const index = new Map();
  for (const item of items) {
    const nom = item.nom_specialite ?? "Sans spécialité";
    if (!index.has(nom)) {
      const groupe = { nom, items: [] };
      index.set(nom, groupe);
      groupes.push(groupe);
    }
    index.get(nom).items.push(item);
  }
  return groupes;
};

const ListeSelection = ({
  titre,
  icon: Icon,
  total,
  selection,
  query,
  onQuery,
  placeholder,
  vide,
  busy = false,
  children,
  onTout,
  onRien,
}) => {
  const aSelection = selection.length > 0;
  return (
    <section style={listeCardStyle} aria-labelledby={`panneau-${titre}`}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 28,
            height: 28,
            borderRadius: "var(--radius-md)",
            flexShrink: 0,
            background: "var(--color-primary-light)",
            color: "var(--color-primary)",
          }}
        >
          <Icon size={15} />
        </span>
        <h2 id={`panneau-${titre}`} style={listeCardTitleStyle}>
          {titre}
        </h2>
        <span
          style={{
            ...listeBadgeStyle,
            background: aSelection
              ? "var(--color-primary-light)"
              : "var(--color-surface)",
            color: aSelection
              ? "var(--color-primary)"
              : "var(--color-text-muted)",
            border: `1px solid ${aSelection ? "var(--color-primary-mid)" : "var(--color-border-subtle)"}`,
          }}
        >
          {aSelection
            ? `${selection.length} / ${total} utilisés`
            : "Tout proposé"}
        </span>
        <span
          style={{
            flex: 1,
          }}
        />
        <button
          type="button"
          onClick={onTout}
          disabled={busy || total === 0}
          style={{
            ...listeSmallButton,
            opacity: busy || total === 0 ? 0.5 : 1,
          }}
        >
          <Check size={12} />
          Tout utiliser
        </button>
        <button
          type="button"
          onClick={onRien}
          disabled={busy || selection.length === 0}
          style={{
            ...listeSmallButton,
            opacity: busy || selection.length === 0 ? 0.5 : 1,
          }}
        >
          <RotateCcw size={12} />
          Tout retirer
        </button>
      </div>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
        }}
      >
        <span
          style={{
            position: "absolute",
            left: 10,
            display: "flex",
            color: "var(--color-text-faint)",
            pointerEvents: "none",
          }}
        >
          <Search size={14} />
        </span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          style={listeSearchInputStyle}
        />
      </div>
      {/* Pas de défilement interne : la liste se déploie en entier et
          seule la page défile (une seule barre de défilement). */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          flex: 1,
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "var(--radius-md)",
          padding: "var(--spacing-2)",
        }}
      >
        {total === 0 ? (
          <div
            style={{
              padding: "var(--spacing-4)",
              textAlign: "center",
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            {vide}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
};

// Les listes sont chargées pour la spécialité du médecin connecté :
// motifs de sa spécialité (+ motifs communs) et diagnostics de sa spécialité.
export const ListesConsultationPage = ({
  medecinId,
  specialiteId = null,
  nomSpecialite = null,
  isMobile,
}) => {
  const toast = useToast();
  const [chargement, setChargement] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [motifs, setMotifs] = useState([]);
  const [lignes, setLignes] = useState([]);
  const [motifIds, setMotifIds] = useState([]);
  const [diagnosticIds, setDiagnosticIds] = useState([]);
  const [selectionInitiale, setSelectionInitiale] = useState({
    m: [],
    c: [],
  });
  const [query, setQuery] = useState("");
  const [query2, setQuery2] = useState("");
  const actifRef = useRef(false);
  const chargerListes = useCallback(async () => {
    if (!medecinId) {
      setChargement(false);
      return;
    }
    setChargement(true);
    setMessage(null);
    try {
      const [motifsSpecialite, diagnosticsSpecialite, listesConsultation] =
        await Promise.all([
          specialiteId ? getMotifsSpecialite(specialiteId) : getMotifs(),
          searchDiagnostics({
            specialiteId: specialiteId ?? undefined,
            actif: true,
            limit: 1000,
          }),
          getListesConsultation(medecinId),
        ]);
      let motifs = motifsSpecialite;
      let actes2 = diagnosticsSpecialite;
      // Repli : spécialité sans catalogue (aucun diagnostic) → catalogue complet.
      if (specialiteId && actes2.rows.length === 0) {
        [motifs, actes2] = await Promise.all([
          getMotifs(),
          searchDiagnostics({ actif: true, limit: 1000 }),
        ]);
      }
      setMotifs(motifs);
      setLignes(actes2.rows);
      const ensemble = new Set(motifs.map((motif) => motif.motif_id));
      const ensemble2 = new Set(actes2.rows.map((ligne) => ligne.diagnostic_id));
      const motifIdsFiltres = listesConsultation.motif_ids.filter((motifId) =>
        ensemble.has(motifId),
      );
      const diagnosticIdsFiltres = listesConsultation.diagnostic_ids.filter(
        (diagnosticId) => ensemble2.has(diagnosticId),
      );
      setMotifIds(motifIdsFiltres);
      setDiagnosticIds(diagnosticIdsFiltres);
      setSelectionInitiale({
        m: motifIdsFiltres,
        c: diagnosticIdsFiltres,
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setChargement(false);
    }
  }, [medecinId, specialiteId]);
  useEffect(() => {
    if (!actifRef.current) {
      actifRef.current = true;
      chargerListes();
    }
  }, [chargerListes]);
  const getSignature = (valeur) => [...valeur].sort().join("|");
  const condition =
    getSignature(motifIds) !== getSignature(selectionInitiale.m) ||
    getSignature(diagnosticIds) !== getSignature(selectionInitiale.c);
  const basculerSelection = (valeur, identifiant) =>
    valeur.includes(identifiant)
      ? valeur.filter((item) => item !== identifiant)
      : [...valeur, identifiant];
  const lancerUpdateListesConsultation = async () => {
    if (medecinId) {
      setBusy(true);
      try {
        const resultat = await updateListesConsultation(medecinId, {
          motif_ids: motifIds,
          diagnostic_ids: diagnosticIds,
        });
        setSelectionInitiale({
          m: resultat.motif_ids,
          c: resultat.diagnostic_ids,
        });
        setMotifIds(resultat.motif_ids);
        setDiagnosticIds(resultat.diagnostic_ids);
        toast.success(
          "Listes enregistrées",
          `${resultat.motif_ids.length} motif${resultat.motif_ids.length > 1 ? "s" : ""} · ${resultat.diagnostic_ids.length} diagnostic${resultat.diagnostic_ids.length > 1 ? "s" : ""} — appliqués à l’onglet Consultation.`,
        );
      } catch (error) {
        toast.error(
          "Erreur",
          `Impossible d'enregistrer les listes : ${error.message}`,
        );
      } finally {
        setBusy(false);
      }
    }
  };
  const normaliserTexteListe = (texte) =>
    texte
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const motifsFiltres = useMemo(() => {
    const resultat = normaliserTexteListe(query.trim());
    return resultat
      ? motifs.filter(
          (motif) =>
            normaliserTexteListe(motif.libelle).includes(resultat) ||
            normaliserTexteListe(motif.nom_specialite ?? "").includes(resultat),
        )
      : motifs;
  }, [motifs, query]);
  const diagnosticsFiltres = useMemo(() => {
    const resultat = normaliserTexteListe(query2.trim());
    return resultat
      ? lignes.filter(
          (ligne) =>
            normaliserTexteListe(ligne.libelle).includes(resultat) ||
            normaliserTexteListe(ligne.nom_specialite ?? "").includes(resultat),
        )
      : lignes;
  }, [lignes, query2]);
  return medecinId ? (
    chargement ? (
      <div
        style={{
          padding: isMobile
            ? "var(--spacing-4)"
            : "var(--spacing-5) var(--spacing-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-3)",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        {[0, 1].map((item) => (
          <div
            key={item}
            style={{
              ...listeCardStyle,
              height: 180,
              justifyContent: "center",
              alignItems: "center",
              color: "var(--color-text-muted)",
            }}
          >
            <LoaderCircle size={18} className="u-spin" />
          </div>
        ))}
      </div>
    ) : message ? (
      <div
        style={{
          padding: "var(--spacing-4)",
        }}
      >
        <EmptyState
          icon={<CircleAlert size={20} />}
          title="Impossible de charger vos listes"
          body={message}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            onClick={() => void chargerListes()}
            style={listeSecondaryButton}
          >
            <RotateCcw size={14} />
            Réessayer
          </button>
        </div>
      </div>
    ) : (
      <div
        className="scroll-thin-auto"
        style={{
          height: "100%",
          overflowY: "auto",
          boxSizing: "border-box",
          padding: isMobile
            ? "var(--spacing-4)"
            : "var(--spacing-5) var(--spacing-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-4)",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-3)",
            flexWrap: "wrap",
          }}
        >
          <div
            className="ui-alert ui-alert--info"
            style={{
              margin: 0,
              flex: "1 1 320px",
              minWidth: 0,
            }}
          >
            <span className="ui-alert__icon">
              <CircleAlert size={14} />
            </span>
            <div className="ui-alert__body">
              {"Seuls les éléments cochés apparaissent dans l’onglet "}
              <strong>Consultation</strong>. Si vous n’en cochez aucun, la liste
              complète est proposée — pratique pour un nouveau médecin.
              {nomSpecialite && (
                <>
                  {" Listes chargées pour votre spécialité : "}
                  <strong>{nomSpecialite}</strong>
                  {"."}
                </>
              )}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
              marginLeft: "auto",
            }}
          >
            <span
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: condition
                  ? "var(--color-warn)"
                  : "var(--color-text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              {condition ? "Modifications non enregistrées" : "À jour"}
            </span>
            <button
              type="button"
              onClick={() => void lancerUpdateListesConsultation()}
              disabled={busy || !condition}
              style={{
                ...listePrimaryButton,
                opacity: busy || !condition ? 0.55 : 1,
              }}
            >
              {busy ? (
                <LoaderCircle size={14} className="u-spin" />
              ) : (
                <Save size={14} />
              )}
              Enregistrer
            </button>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
            gap: "var(--spacing-4)",
            alignItems: "stretch",
          }}
        >
          <ListeSelection
            titre="Motifs de consultation"
            icon={Stethoscope}
            total={motifs.length}
            selection={motifIds}
            query={query}
            onQuery={setQuery}
            placeholder="Filtrer les motifs…"
            vide="Aucun motif disponible."
            busy={busy}
            onTout={() => setMotifIds(motifs.map((motif) => motif.motif_id))}
            onRien={() => setMotifIds([])}
          >
            {motifsFiltres.length === 0 && (
              <div
                style={{
                  padding: "var(--spacing-4)",
                  textAlign: "center",
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                {"Aucun motif ne correspond à « "}
                {query}
                {" »."}
              </div>
            )}
            {grouperParSpecialite(motifsFiltres).map((groupe) => (
              <div key={groupe.nom}>
                <div style={groupeTitreStyle}>
                  {groupe.nom} · {groupe.items.length}
                </div>
                {groupe.items.map((motif) => (
                  <div
                    key={motif.motif_id}
                    style={{
                      padding: "4px 6px",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <Checkbox
                      size="sm"
                      checked={motifIds.includes(motif.motif_id)}
                      onChange={() =>
                        setMotifIds((prev) =>
                          basculerSelection(prev, motif.motif_id),
                        )
                      }
                      label={motif.libelle}
                      disabled={busy}
                    />
                  </div>
                ))}
              </div>
            ))}
          </ListeSelection>
          <ListeSelection
            titre="Diagnostics"
            icon={Activity}
            total={lignes.length}
            selection={diagnosticIds}
            query={query2}
            onQuery={setQuery2}
            placeholder="Filtrer les diagnostics…"
            vide="Aucun diagnostic disponible."
            busy={busy}
            onTout={() =>
              setDiagnosticIds(lignes.map((ligne) => ligne.diagnostic_id))
            }
            onRien={() => setDiagnosticIds([])}
          >
            {diagnosticsFiltres.length === 0 && (
              <div
                style={{
                  padding: "var(--spacing-4)",
                  textAlign: "center",
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                {"Aucun diagnostic ne correspond à « "}
                {query2}
                {" »."}
              </div>
            )}
            {grouperParSpecialite(diagnosticsFiltres).map((groupe) => (
              <div key={groupe.nom}>
                <div style={groupeTitreStyle}>
                  {groupe.nom} · {groupe.items.length}
                </div>
                {groupe.items.map((diagnostic) => (
                  <div
                    key={diagnostic.diagnostic_id}
                    style={{
                      padding: "4px 6px",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <Checkbox
                      size="sm"
                      checked={diagnosticIds.includes(
                        diagnostic.diagnostic_id,
                      )}
                      onChange={() =>
                        setDiagnosticIds((prev) =>
                          basculerSelection(prev, diagnostic.diagnostic_id),
                        )
                      }
                      label={diagnostic.libelle}
                      disabled={busy}
                    />
                  </div>
                ))}
              </div>
            ))}
          </ListeSelection>
        </div>
        {condition && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-2)",
            }}
          >
            <span
              style={{
                flex: 1,
              }}
            />
            <button
              type="button"
              onClick={() => {
                setMotifIds(selectionInitiale.m);
                setDiagnosticIds(selectionInitiale.c);
              }}
              disabled={busy}
              style={listeSecondaryButton}
            >
              <RotateCcw size={13} />
              Annuler les modifications
            </button>
          </div>
        )}
      </div>
    )
  ) : (
    <EmptyState
      icon={<UserRoundX size={20} />}
      title="Réservé aux médecins"
      body="Les listes de consultation sont personnelles : seul un compte médecin peut les composer."
    />
  );
};
