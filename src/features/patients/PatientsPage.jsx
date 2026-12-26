import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Baby,
  CircleCheck,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { SkeletonCards, SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { Tooltip } from "../../components/ui/Tooltip.jsx";
import { PatientFormModal } from "./PatientFormModal.jsx";
import {
  PatientPreview,
  PreviewError,
  PreviewStatutBadge,
  estPatientMineur,
} from "./PatientPreview.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import {
  getPatient,
  getTachesPatients,
  searchPatients,
} from "../../services/patientsApi.js";
import {
  TRANCHES_AGE,
  decrireIdentitePatient,
  getTrancheAge,
} from "../../utils/age.js";
import { formatDate } from "../../utils/patientDisplay.js";

function usePatientsSearch(valeur) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState(null);
  const valeurRef = useRef(0);
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const refetch = useCallback(async () => {
    const current = ++valeurRef.current;
    setChargement(true);
    setMessage(null);
    try {
      const patients = await searchPatients({
        q:
          valeur.q && valeur.q.trim().length >= 2 ? valeur.q.trim() : undefined,
        page: valeur.page,
        limit: valeur.limit,
      });
      if (current !== valeurRef.current) {
        return;
      }
      setRows(patients.rows);
      setTotal(patients.meta.total);
    } catch (error) {
      if (current !== valeurRef.current) {
        return;
      }
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setMessage(message);
      toastRef.current.error("Patients", message);
    } finally {
      if (current === valeurRef.current) {
        setChargement(false);
      }
    }
  }, [valeur.q, valeur.page, valeur.limit]);
  useEffect(() => {
    refetch();
  }, [refetch]);
  return {
    rows,
    total,
    loading: chargement,
    error: message,
    refetch,
  };
}

const COULEURS_TACHE = {
  haute: {
    bg: "var(--color-danger-bg)",
    border: "var(--color-danger-border)",
    color: "var(--color-danger)",
  },
  moyenne: {
    bg: "var(--color-warn-bg)",
    border: "var(--color-warn-border)",
    color: "var(--color-warn)",
  },
  basse: {
    bg: "var(--color-surface)",
    border: "var(--color-border)",
    color: "var(--color-text-muted)",
  },
};

const TachesDuPatient = ({ taches, isMobile, maxVisibles = 2 }) => {
  const limite = isMobile ? 1 : maxVisibles;
  const visibles = taches.slice(0, limite);
  const restantes = taches.slice(limite);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
        marginTop: 4,
      }}
    >
      {visibles.map((tache) => {
        const couleur = COULEURS_TACHE[tache.severite] ?? COULEURS_TACHE.basse;
        return (
          <span
            key={tache.code}
            title={tache.detail}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              maxWidth: "100%",
              padding: "1px 6px",
              borderRadius: "var(--radius-full)",
              border: `1px solid ${couleur.border}`,
              background: couleur.bg,
              color: couleur.color,
              fontSize: 11,
              fontWeight: 700,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
            }}
          >
            {tache.label}
            {tache.nb > 1 ? ` ×${tache.nb}` : ""}
          </span>
        );
      })}
      {restantes.length > 0 && (
        <span
          title={restantes.map((tache) => tache.detail).join(" · ")}
          style={{
            padding: "1px 6px",
            borderRadius: "var(--radius-full)",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: "var(--color-text-muted)",
            fontSize: 11,
            fontWeight: 700,
            lineHeight: 1.5,
            cursor: "default",
          }}
        >
          +{restantes.length}
        </span>
      )}
    </div>
  );
};

const PATIENTS_PAGE_SIZE = 10;

export const PatientsPage = ({
  onOpenDossier,
  editRequestPatientId,
  onEditRequestHandled,
}) => {
  const toast = useToast();
  const isMobile = useIsMobile();
  const [recherche, setRecherche] = useState("");
  const [recherche2, setRecherche2] = useState("");
  const [page, setPage] = useState(1);
  const [onglet, setOnglet] = useState("tous");
  const [tachesPatients, setTachesPatients] = useState(null);
  const [chargementTaches, setChargementTaches] = useState(false);
  const [erreurTaches, setErreurTaches] = useState(null);
  const [pageTaches, setPageTaches] = useState(1);
  const [patientId, setPatientId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [creationOuverte, setCreationOuverte] = useState(false);
  const [patient, setPatient] = useState(null);
  const actifRef = useRef(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setRecherche2(recherche);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [recherche]);
  const { rows, total, loading, error, refetch } = usePatientsSearch({
    q: recherche2.trim().length >= 2 ? recherche2 : undefined,
    page,
    limit: PATIENTS_PAGE_SIZE,
  });
  useEffect(() => {
    if (!loading && actifRef.current) {
      actifRef.current = false;
    }
  }, [loading]);
  const nbPages = Math.max(1, Math.ceil(total / PATIENTS_PAGE_SIZE));
  useEffect(() => {
    if (page > nbPages && nbPages > 0) {
      setPage(nbPages);
    }
  }, [page, nbPages]);
  const chargerTaches = useCallback(async () => {
    setChargementTaches(true);
    setErreurTaches(null);
    try {
      const resultat = await getTachesPatients();
      setTachesPatients(resultat);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur de chargement";
      setErreurTaches(message);
      toast.error("Tâches à faire", message);
    } finally {
      setChargementTaches(false);
    }
  }, [toast]);
  useEffect(() => {
    if (tachesPatients === null && !chargementTaches) {
      chargerTaches();
    }
  }, [tachesPatients, chargementTaches, chargerTaches]);
  useEffect(() => {
    if (!editRequestPatientId) {
      return;
    }
    let annule = false;
    getPatient(editRequestPatientId)
      .then((resultat) => {
        if (!annule) {
          setPatient(resultat);
          onEditRequestHandled?.();
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error(
            "Erreur",
            "Impossible de charger le patient pour modification",
          );
          onEditRequestHandled?.();
        }
      });
    return () => {
      annule = true;
    };
  }, [editRequestPatientId, onEditRequestHandled, toast]);
  const ouvrirApercu = useCallback((valeur) => {
    setPatientId(valeur);
    setIsOpen(true);
  }, []);
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setPatientId(null);
  }, []);
  const handleDossier = useCallback(
    (valeur) => {
      setIsOpen(false);
      setPatientId(null);
      window.setTimeout(() => {
        if (onOpenDossier) {
          onOpenDossier(valeur);
        } else {
          toast.info("Dossier", "Navigation dossier non configurée");
        }
      }, 250);
    },
    [onOpenDossier, toast],
  );
  const handleEdit = useCallback((valeur) => {
    setIsOpen(false);
    setPatientId(null);
    window.setTimeout(() => {
      setPatient(valeur);
    }, 250);
  }, []);
  const handleSaved = useCallback(() => {
    setPatient(null);
    refetch();
  }, [refetch]);
  const handleClose2 = useCallback(() => {
    setPatient(null);
  }, []);
  const handleUpdated = useCallback(() => {
    refetch();
  }, [refetch]);
  const statistiques = useMemo(
    () => ({
      actifs: rows.filter((row) => row.statut === "actif").length,
      mineurs: rows.filter((row) => estPatientMineur(row.date_naissance))
        .length,
      inactifs: rows.filter(
        (row) => row.statut === "archive" || row.statut === "decede",
      ).length,
      archives: rows.filter((row) => row.statut === "archive").length,
      decedes: rows.filter((row) => row.statut === "decede").length,
      nouveauxNes: rows.filter(
        (row) => getTrancheAge(row.date_naissance) === "nouveau-ne",
      ).length,
    }),
    [rows],
  );
  const tachesParPatient = useMemo(() => {
    const map = new Map();
    for (const ligne of tachesPatients?.patients ?? []) {
      map.set(ligne.patient_id, ligne.taches);
    }
    return map;
  }, [tachesPatients]);
  const listeTaches = useMemo(() => {
    const base = tachesPatients?.patients ?? [];
    const terme = recherche2.trim().toLowerCase();
    if (terme.length < 2) {
      return base;
    }
    return base.filter((ligne) =>
      `${ligne.nom} ${ligne.prenom} ${ligne.numero_dossier}`
        .toLowerCase()
        .includes(terme),
    );
  }, [tachesPatients, recherche2]);
  const nbPagesTaches = Math.max(
    1,
    Math.ceil(listeTaches.length / PATIENTS_PAGE_SIZE),
  );
  useEffect(() => {
    if (pageTaches > nbPagesTaches) {
      setPageTaches(nbPagesTaches);
    }
  }, [pageTaches, nbPagesTaches]);
  const tachesPage = useMemo(() => {
    const debut = (pageTaches - 1) * PATIENTS_PAGE_SIZE;
    return listeTaches.slice(debut, debut + PATIENTS_PAGE_SIZE);
  }, [listeTaches, pageTaches]);
  const hauteurControle = isMobile ? 40 : 34;
  const objet2 = {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--spacing-1)",
    height: hauteurControle,
    padding: "0 var(--spacing-3)",
    borderRadius: "var(--radius-md)",
    border: "none",
    background: "var(--color-primary)",
    color: "var(--color-white)",
    fontSize: "var(--text-base)",
    fontWeight: 600,
    fontFamily: "inherit",
    cursor: "pointer",
    flexShrink: 0,
    whiteSpace: "nowrap",
  };
  const columns = useMemo(() => {
    const objet = {
      id: "patient",
      header: "Patient",
      minWidth: isMobile ? 160 : 200,
      sortAccessor: (personne) => `${personne.nom} ${personne.prenom}`,
      cell: (patient) => {
        const trancheAge = getTrancheAge(patient.date_naissance);
        const item = TRANCHES_AGE[trancheAge];
        const content = `${patient.nom} ${patient.prenom}`.trim();
        const resultat = estPatientMineur(patient.date_naissance);
        const identite = decrireIdentitePatient(patient);
        const estNouveauNe = trancheAge === "nouveau-ne";
        return (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
              minWidth: 0,
            }}
          >
            <Avatar
              seed={patient.patient_id}
              name={`${patient.prenom} ${patient.nom}`}
              src={patient.photo}
              size={isMobile ? 28 : 32}
              alt={`Photo de ${patient.prenom} ${patient.nom}`}
            />
            <div
              style={{
                minWidth: 0,
                flex: 1,
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "var(--text-base)" : "var(--text-md)",
                  fontWeight: 700,
                  color: "var(--color-text)",
                  lineHeight: "var(--leading-tight)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-1)",
                }}
              >
                <Tooltip
                  content={content}
                  placement="right"
                  delay={600}
                  disabled={isMobile}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {content}
                  </span>
                </Tooltip>
                {resultat && (
                  <span
                    aria-label={
                      estNouveauNe
                        ? `Nouveau-né · ${identite.detail}`
                        : `Patient mineur · ${identite.detail}`
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 2,
                      flexShrink: 0,
                      cursor: "default",
                    }}
                  >
                    {estNouveauNe && (
                      <span
                        style={{
                          display: "inline-block",
                          width: 5,
                          height: 5,
                          borderRadius: "var(--radius-full)",
                          background: "var(--color-danger)",
                          animation: "anim-pulse 1.5s ease-in-out infinite",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <Baby
                      size={10}
                      style={{
                        color: estNouveauNe
                          ? "var(--color-danger)"
                          : "var(--color-warn)",
                        flexShrink: 0,
                      }}
                    />
                  </span>
                )}
              </div>
              <div
                style={{
                  marginTop: 2,
                  fontSize: "var(--text-xs)",
                  lineHeight: "var(--leading-snug)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  color: "var(--color-text-muted)",
                }}
              >
                {isMobile ? (
                  <span
                    style={{
                      color: item.color,
                      fontWeight: item.label ? 700 : 400,
                    }}
                  >
                    {identite.resume}
                  </span>
                ) : (
                  <>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {patient.numero_dossier}
                    </span>
                    {" · "}
                    <Tooltip
                      content={identite.detail}
                      placement="bottom"
                      delay={400}
                      disabled={isMobile}
                    >
                      <span
                        style={{
                          color: item.color,
                          fontWeight: item.label ? 700 : 400,
                          cursor: "default",
                          textDecoration: item.label
                            ? "underline dotted"
                            : "none",
                          textUnderlineOffset: 2,
                        }}
                      >
                        {identite.resume}
                      </span>
                    </Tooltip>
                  </>
                )}
              </div>
              {onglet === "taches" &&
                tachesParPatient.get(patient.patient_id) && (
                  <TachesDuPatient
                    taches={tachesParPatient.get(patient.patient_id)}
                    isMobile={isMobile}
                  />
                )}
            </div>
          </div>
        );
      },
    };
    const objet2 = {
      id: "statut",
      header: "Statut",
      minWidth: 80,
      sortAccessor: (valeur) => valeur.statut,
      cell: (valeur) => <PreviewStatutBadge statut={valeur.statut} />,
    };
    return isMobile
      ? [objet, objet2]
      : [
          objet,
          objet2,
          {
            id: "telephone",
            header: "Téléphone",
            minWidth: 100,
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {valeur.telephone ?? "—"}
              </span>
            ),
          },
          {
            id: "naissance",
            header: "Naissance",
            minWidth: 85,
            sortAccessor: (patient) => patient.date_naissance,
            cell: (patient) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-secondary)",
                }}
              >
                {formatDate(patient.date_naissance)}
              </span>
            ),
          },
          {
            id: "creation",
            header: "Dossier créé",
            minWidth: 90,
            sortAccessor: (valeur) => valeur.date_creation,
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                {formatDate(valeur.date_creation)}
              </span>
            ),
          },
        ];
  }, [isMobile, onglet, tachesParPatient]);
  const toolbarLeft = useMemo(
    () => (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          padding: "0 var(--spacing-3)",
          height: hauteurControle,
          borderRadius: "var(--radius-md)",
          border: "1.5px solid var(--color-border)",
          background: "var(--color-white)",
          flex: isMobile ? undefined : 1,
          minWidth: isMobile ? undefined : 140,
          maxWidth: isMobile ? undefined : 300,
          width: isMobile ? "100%" : undefined,
          boxSizing: "border-box",
          transition: "border-color var(--duration-fast) var(--ease-ui)",
        }}
      >
        <Search
          size={isMobile ? 14 : 13}
          style={{
            color: "var(--color-text-muted)",
            flexShrink: 0,
          }}
        />
        <input
          type="text"
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          placeholder="Rechercher un patient…"
          aria-label="Rechercher un patient"
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            outline: "none",
            fontSize: isMobile ? 16 : "var(--text-md)",
            fontFamily: "inherit",
            color: "var(--color-text)",
            minWidth: 0,
            lineHeight: "var(--leading-normal)",
          }}
        />
        {recherche && (
          <button
            type="button"
            onClick={() => setRecherche("")}
            aria-label="Effacer la recherche"
            style={{
              width: isMobile ? "var(--touch-target)" : 24,
              height: isMobile ? "var(--touch-target)" : 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--color-text-muted)",
              borderRadius: "var(--radius-sm)",
              flexShrink: 0,
            }}
          >
            <X size={isMobile ? 14 : 12} />
          </button>
        )}
      </div>
    ),
    [isMobile, recherche, hauteurControle],
  );
  const toolbarRight = useMemo(
    () => (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-2)",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => setCreationOuverte(true)}
          style={objet2}
          aria-label="Créer un nouveau patient"
        >
          <Plus size={isMobile ? 16 : 14} />
          {isMobile ? "Nouveau" : "Nouveau patient"}
        </button>
      </div>
    ),
    [isMobile],
  );
  const condition = actifRef.current && loading && rows.length === 0;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        padding: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
        gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
      }}
    >
      {condition ? (
        <SkeletonCards count={4} isMobile={isMobile} />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",
            gap: isMobile ? "var(--spacing-2)" : "var(--spacing-3)",
            flexShrink: 0,
          }}
        >
          <StatCard
            label="Total"
            compact={isMobile}
            value={
              loading ? (
                <LoaderCircle
                  size={14}
                  style={{
                    animation: "anim-spin 1s linear infinite",
                    color: "var(--color-primary)",
                  }}
                />
              ) : (
                total
              )
            }
            sub={loading ? undefined : `Page ${page}/${nbPages}`}
            color="var(--color-primary)"
            icon={<Users size={isMobile ? 13 : 15} />}
          />
          <StatCard
            label="Actifs"
            compact={isMobile}
            value={loading ? "…" : statistiques.actifs}
            sub="sur cette page"
            color="var(--color-success)"
            icon={<CircleCheck size={isMobile ? 13 : 15} />}
          />
          <StatCard
            label="Mineurs"
            compact={isMobile}
            value={loading ? "…" : statistiques.mineurs}
            sub={
              statistiques.nouveauxNes > 0
                ? `${statistiques.nouveauxNes} nouveau-né${statistiques.nouveauxNes > 1 ? "s" : ""}`
                : "< 18 ans"
            }
            color="var(--color-warn)"
            icon={<Baby size={isMobile ? 13 : 15} />}
            warn={statistiques.mineurs > 0}
            tooltip={
              statistiques.nouveauxNes > 0
                ? `${statistiques.mineurs} mineur(s) dont ${statistiques.nouveauxNes} nouveau-né(s) de moins de 28 jours`
                : "Patients de moins de 18 ans nécessitant un accord parental"
            }
          />
          <StatCard
            label="Inactifs"
            compact={isMobile}
            value={loading ? "…" : statistiques.inactifs}
            sub={
              loading
                ? undefined
                : `${statistiques.archives} arch. · ${statistiques.decedes} déc.`
            }
            color="var(--color-text-muted)"
            icon={<Archive size={isMobile ? 13 : 15} />}
            muted
          />
        </div>
      )}
      {onglet === "tous" && error && (
        <PreviewError message={error} onRetry={refetch} />
      )}
      {onglet === "taches" && erreurTaches && (
        <PreviewError message={erreurTaches} onRetry={chargerTaches} />
      )}
      <Tabs
        tabs={[
          {
            id: "tous",
            label: "Tous",
            icon: Users,
            count: total,
          },
          {
            id: "taches",
            label: "Tâches à faire",
            icon: ClipboardList,
            count: tachesPatients?.patients.length,
          },
        ]}
        activeId={onglet}
        onChange={(id) => {
          setOnglet(id);
          setPage(1);
          setPageTaches(1);
        }}
        variant="folder"
        padded={!isMobile}
        isMobile={isMobile}
      />
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {condition || (onglet === "taches" && chargementTaches) ? (
          <SkeletonTable
            rows={isMobile ? 5 : 8}
            columns={isMobile ? 2 : 5}
            showAvatar
            showHeader
            dense={isMobile}
            isMobile={isMobile}
          />
        ) : (
          <DataTable
            data={onglet === "taches" ? tachesPage : rows}
            columns={columns}
            rowKey={(patient) => patient.patient_id}
            bordered
            hover
            striped={false}
            dense={isMobile}
            loading={onglet === "taches" ? chargementTaches : loading}
            searchable={false}
            toolbarLeft={toolbarLeft}
            toolbarRight={toolbarRight}
            showExport={false}
            defaultSortColumnId="patient"
            defaultSortDirection="asc"
            paginated
            page={onglet === "taches" ? pageTaches : page}
            onPageChange={
              onglet === "taches" ? setPageTaches : setPage
            }
            pageSize={PATIENTS_PAGE_SIZE}
            pageSizeOptions={[10, 20, 50]}
            totalRows={
              onglet === "taches" ? listeTaches.length : rows.length
            }
            showFooter
            emptyMessage={
              onglet === "taches"
                ? "Aucune tâche en attente — tout est à jour."
                : "Aucun patient enregistré."
            }
            emptyFilterMessage="Aucun résultat."
            onRowClick={(patient) => ouvrirApercu(patient.patient_id)}
          />
        )}
      </div>
      <PatientPreview
        patientId={patientId}
        isOpen={isOpen}
        onClose={handleClose}
        onDossier={handleDossier}
        onUpdated={handleUpdated}
        onEdit={handleEdit}
        isMobile={isMobile}
      />
      {creationOuverte && (
        <PatientFormModal
          mode="create"
          onClose={() => setCreationOuverte(false)}
          onSaved={() => refetch()}
          onOpenDossier={handleDossier}
          isMobile={isMobile}
        />
      )}
      {patient && (
        <PatientFormModal
          mode="edit"
          patient={patient}
          onClose={handleClose2}
          onSaved={handleSaved}
          isMobile={isMobile}
        />
      )}
    </div>
  );
};
