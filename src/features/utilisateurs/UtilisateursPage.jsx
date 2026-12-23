import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LoaderCircle,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  User,
  Users,
  X,
} from "lucide-react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { SkeletonCards, SkeletonTable } from "../../components/ui/Skeleton.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { CreateUtilisateurModal } from "./CreateUtilisateurModal.jsx";
import { EditUtilisateurModal } from "./EditUtilisateurModal.jsx";
import { ResetPasswordModal } from "./ResetPasswordModal.jsx";
import { UtilisateurDrawer } from "./UtilisateurDrawer.jsx";
import {
  ErrorAlert,
  RoleBadge,
  UtilisateurStatutBadge,
} from "./UtilisateursFields.jsx";
import {
  FILTRES_ROLE,
  OPTIONS_STATUT,
  UTILISATEURS_PAGE_SIZE,
  formatDateSimple,
  formatNomUtilisateur,
  useBreakpoint,
  userButtonBase,
  userSecondaryButton,
} from "./utilisateursUtils.js";
import { getSpecialites } from "../../services/configurationApi.js";
import { utilisateursApi } from "../../services/utilisateursApi.js";

export const UtilisateursPage = ({ isMobile }) => {
  const { isMobile: isMobile2 } = useBreakpoint();
  const isMobile3 = isMobile ?? isMobile2;
  const toast = useToast();
  const [activeId, setActiveId] = useState("all");
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState("");
  const [listeUtilisateurs, setListeUtilisateurs] = useState([]);
  const [specialites, setSpecialites] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState(null);
  const [page, setPage] = useState(1);
  const [userId, setUserId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isOpen2, setIsOpen2] = useState(false);
  const [user, setUser] = useState(null);
  const [isOpen3, setIsOpen3] = useState(false);
  const [user2, setUser2] = useState(null);
  const [isOpen4, setIsOpen4] = useState(false);
  const [versionListe, setVersionListe] = useState(0);
  const actifRef = useRef(true);
  const hauteurControle = isMobile3 ? 40 : 34;
  useEffect(() => {
    let annule = false;
    setChargement(true);
    setMessage(null);
    Promise.all([utilisateursApi.getAll(), getSpecialites()])
      .then(([listeUtilisateurs, listeSpecialites]) => {
        if (!annule) {
          setListeUtilisateurs(listeUtilisateurs);
          setSpecialites(listeSpecialites);
        }
      })
      .catch((error) => {
        if (annule) {
          return;
        }
        const message =
          error instanceof Error ? error.message : "Erreur de chargement";
        setMessage(message);
        toast.error("Utilisateurs", message);
      })
      .finally(() => {
        if (!annule) {
          setChargement(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [versionListe, toast]);
  useEffect(() => {
    if (!chargement && actifRef.current) {
      actifRef.current = false;
    }
  }, [chargement]);
  const handleClick = useCallback(
    () => setVersionListe((prev) => prev + 1),
    [],
  );
  const utilisateursFiltres = useMemo(() => {
    let listeUtilisateurs2 = listeUtilisateurs;
    if (activeId === "medecin") {
      listeUtilisateurs2 = listeUtilisateurs2.filter(
        (listeUtilisateur) => listeUtilisateur.role === "medecin",
      );
    }
    if (activeId === "assistant") {
      listeUtilisateurs2 = listeUtilisateurs2.filter(
        (listeUtilisateur) => listeUtilisateur.role === "assistant",
      );
    }
    if (statut) {
      listeUtilisateurs2 = listeUtilisateurs2.filter(
        (listeUtilisateur) => listeUtilisateur.statut === statut,
      );
    }
    if (recherche.trim().length >= 2) {
      const recherche2 = recherche.trim().toLowerCase();
      listeUtilisateurs2 = listeUtilisateurs2.filter((listeUtilisateur) => {
        return (
          listeUtilisateur.nom.toLowerCase().includes(recherche2) ||
          listeUtilisateur.prenom.toLowerCase().includes(recherche2) ||
          listeUtilisateur.email.toLowerCase().includes(recherche2) ||
          (listeUtilisateur.nom_specialite
            ?.toLowerCase()
            .includes(recherche2) ??
            false)
        );
      });
    }
    return listeUtilisateurs2;
  }, [listeUtilisateurs, activeId, recherche, statut]);
  Math.max(1, Math.ceil(utilisateursFiltres.length / UTILISATEURS_PAGE_SIZE));
  const utilisateursFiltres2 = useMemo(
    () =>
      utilisateursFiltres.slice(
        (page - 1) * UTILISATEURS_PAGE_SIZE,
        page * UTILISATEURS_PAGE_SIZE,
      ),
    [utilisateursFiltres, page],
  );
  const statistiques = useMemo(
    () => ({
      total: listeUtilisateurs.length,
      actifs: listeUtilisateurs.filter(
        (listeUtilisateur) => listeUtilisateur.statut === "actif",
      ).length,
      medecins: listeUtilisateurs.filter(
        (listeUtilisateur) => listeUtilisateur.role === "medecin",
      ).length,
      assistants: listeUtilisateurs.filter(
        (listeUtilisateur) => listeUtilisateur.role === "assistant",
      ).length,
      bloques: listeUtilisateurs.filter(
        (listeUtilisateur) => listeUtilisateur.statut === "bloque",
      ).length,
      inactifs: listeUtilisateurs.filter(
        (listeUtilisateur) => listeUtilisateur.statut === "inactif",
      ).length,
    }),
    [listeUtilisateurs],
  );
  const tabs = useMemo(
    () =>
      FILTRES_ROLE.map((item) => ({
        ...item,
        count:
          item.id === "all"
            ? listeUtilisateurs.length
            : listeUtilisateurs.filter(
                (listeUtilisateur) => listeUtilisateur.role === item.id,
              ).length,
      })),
    [listeUtilisateurs],
  );
  const handleEditRequest = useCallback((valeur) => {
    setUser(valeur);
    setIsOpen3(true);
  }, []);
  const handleResetPwdRequest = useCallback((valeur) => {
    setUser2(valeur);
    setIsOpen4(true);
  }, []);
  const columns = useMemo(() => {
    const objet = {
      id: "nom",
      header: "Utilisateur",
      minWidth: isMobile3 ? 140 : 180,
      sortAccessor: (personne) => `${personne.nom} ${personne.prenom}`,
      cell: (utilisateur) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            minWidth: 0,
          }}
        >
          <Avatar
            seed={utilisateur.utilisateur_id}
            size={28}
            bg={utilisateur.role === "medecin" ? "e0e7ff" : "f3f4f6"}
            alt={formatNomUtilisateur(utilisateur)}
          />
          <div
            style={{
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontSize: "var(--text-base)",
                fontWeight: 700,
                color: "var(--color-text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {formatNomUtilisateur(utilisateur)}
            </div>
            {!isMobile3 && (
              <div
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                  marginTop: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {utilisateur.email}
              </div>
            )}
          </div>
        </div>
      ),
    };
    const objet2 = {
      id: "role",
      header: "Rôle",
      minWidth: 110,
      sortAccessor: (valeur) => valeur.role,
      cell: (utilisateur) => (
        <RoleBadge
          role={utilisateur.role}
          estProprietaire={utilisateur.est_proprietaire}
        />
      ),
    };
    const objet3 = {
      id: "statut",
      header: "Statut",
      minWidth: 90,
      sortAccessor: (valeur) => valeur.statut,
      cell: (valeur) => <UtilisateurStatutBadge statut={valeur.statut} />,
    };
    return isMobile3
      ? [objet, objet2, objet3]
      : [
          objet,
          objet2,
          {
            id: "specialite",
            header: "Spécialité",
            minWidth: 130,
            sortAccessor: (valeur) => valeur.nom_specialite ?? "",
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-secondary)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {valeur.nom_specialite ??
                  (valeur.role === "assistant"
                    ? (valeur.poste ?? "Secrétaire")
                    : "—")}
              </span>
            ),
          },
          {
            id: "connexion",
            header: "Dernière connexion",
            minWidth: 130,
            sortAccessor: (valeur) => valeur.derniere_connexion ?? "",
            cell: (valeur) => (
              <span
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-secondary)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {formatDateSimple(valeur.derniere_connexion)}
              </span>
            ),
          },
          objet3,
        ];
  }, [isMobile3]);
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
          flex: isMobile3 ? undefined : 1,
          minWidth: isMobile3 ? undefined : 160,
          maxWidth: isMobile3 ? undefined : 320,
          width: isMobile3 ? "100%" : undefined,
          boxSizing: "border-box",
        }}
      >
        <Search
          size={isMobile3 ? 14 : 13}
          style={{
            color: "var(--color-text-muted)",
            flexShrink: 0,
          }}
        />
        <input
          type="text"
          value={recherche}
          onChange={(event) => {
            setRecherche(event.target.value);
            setPage(1);
          }}
          placeholder="Nom, email, spécialité…"
          aria-label="Rechercher un utilisateur"
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            outline: "none",
            fontSize: isMobile3 ? 16 : "var(--text-md)",
            fontFamily: "inherit",
            color: "var(--color-text)",
            minWidth: 0,
          }}
        />
        {recherche && (
          <button
            type="button"
            onClick={() => setRecherche("")}
            aria-label="Effacer"
            style={{
              width: isMobile3 ? "var(--touch-target)" : 24,
              height: isMobile3 ? "var(--touch-target)" : 24,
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
            <X size={isMobile3 ? 14 : 12} />
          </button>
        )}
      </div>
    ),
    [isMobile3, recherche, hauteurControle],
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
        {!isMobile3 && (
          <div
            style={{
              width: 168,
            }}
          >
            <Select
              value={statut}
              onChange={(valeur) => {
                setStatut(valeur);
                setPage(1);
              }}
              options={OPTIONS_STATUT}
              compact
              isMobile={isMobile3}
              ariaLabel="Filtrer par statut"
            />
          </div>
        )}
        {!isMobile3 && (
          <button
            type="button"
            onClick={handleClick}
            style={{
              ...userSecondaryButton,
              height: hauteurControle,
            }}
            aria-label="Rafraîchir"
          >
            <RefreshCw size={11} />
            Rafraîchir
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsOpen2(true)}
          style={{
            ...userButtonBase,
            height: hauteurControle,
            padding: "0 var(--spacing-3)",
            background: "var(--color-primary)",
            color: "var(--color-white)",
          }}
        >
          <Plus size={isMobile3 ? 16 : 14} />
          {isMobile3 ? "Nouveau" : "Nouvel utilisateur"}
        </button>
      </div>
    ),
    [isMobile3, handleClick, hauteurControle, statut],
  );
  const condition =
    actifRef.current && chargement && listeUtilisateurs.length === 0;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        padding: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
        gap: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
      }}
    >
      {condition ? (
        <SkeletonCards count={4} isMobile={isMobile3} />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile3
              ? "repeat(2, 1fr)"
              : "repeat(4, 1fr)",
            gap: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
            flexShrink: 0,
          }}
        >
          <StatCard
            label="Total"
            compact={isMobile3}
            value={
              chargement ? (
                <LoaderCircle
                  size={14}
                  style={{
                    animation: "anim-spin 1s linear infinite",
                    color: "var(--color-primary)",
                  }}
                />
              ) : (
                statistiques.total
              )
            }
            sub={
              chargement
                ? undefined
                : `${statistiques.actifs} actif${statistiques.actifs > 1 ? "s" : ""}`
            }
            color="var(--color-primary)"
            icon={<Users size={isMobile3 ? 13 : 15} />}
          />
          <StatCard
            label="Médecins"
            compact={isMobile3}
            value={chargement ? "…" : statistiques.medecins}
            sub="praticiens"
            color="var(--color-primary)"
            icon={<Stethoscope size={isMobile3 ? 13 : 15} />}
          />
          <StatCard
            label="Assistants"
            compact={isMobile3}
            value={chargement ? "…" : statistiques.assistants}
            sub="personnel admin"
            color="var(--color-text-muted)"
            icon={<User size={isMobile3 ? 13 : 15} />}
            muted
          />
          <StatCard
            label="Bloqués"
            compact={isMobile3}
            value={chargement ? "…" : statistiques.bloques}
            sub={
              chargement
                ? undefined
                : `${statistiques.inactifs} inactif${statistiques.inactifs > 1 ? "s" : ""}`
            }
            color="var(--color-danger)"
            icon={<Lock size={isMobile3 ? 13 : 15} />}
            warn={statistiques.bloques > 0}
            tooltip={`${statistiques.bloques} compte(s) bloqué(s) · ${statistiques.inactifs} compte(s) inactif(s)`}
          />
        </div>
      )}
      {message && <ErrorAlert message={message} onRetry={handleClick} />}
      <Tabs
        tabs={tabs}
        activeId={activeId}
        onChange={(valeur) => {
          setActiveId(valeur);
          setPage(1);
        }}
        variant="folder"
        padded={!isMobile3}
        isMobile={isMobile3}
      />
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {condition ? (
          <SkeletonTable
            rows={isMobile3 ? 5 : 8}
            columns={isMobile3 ? 3 : 6}
            showHeader
            dense={isMobile3}
            isMobile={isMobile3}
          />
        ) : (
          <DataTable
            data={utilisateursFiltres2}
            columns={columns}
            rowKey={(utilisateur) => utilisateur.utilisateur_id}
            bordered
            hover
            striped={false}
            dense={isMobile3}
            loading={chargement}
            searchable={false}
            toolbarLeft={toolbarLeft}
            toolbarRight={toolbarRight}
            showExport={false}
            defaultSortColumnId="nom"
            defaultSortDirection="asc"
            paginated
            page={page}
            onPageChange={setPage}
            pageSize={UTILISATEURS_PAGE_SIZE}
            pageSizeOptions={[10, 20, 50]}
            totalRows={utilisateursFiltres.length}
            showFooter
            emptyMessage="Aucun utilisateur enregistré."
            emptyFilterMessage="Aucun résultat pour cette recherche."
            onRowClick={(utilisateur) => {
              setUserId(utilisateur.utilisateur_id);
              setIsOpen(true);
            }}
          />
        )}
      </div>
      <CreateUtilisateurModal
        isOpen={isOpen2}
        onClose={() => setIsOpen2(false)}
        onCreated={handleClick}
        specialites={specialites}
        isMobile={isMobile3}
      />
      {user && (
        <EditUtilisateurModal
          user={user}
          isOpen={isOpen3}
          onClose={() => {
            setIsOpen3(false);
            setUser(null);
          }}
          onSaved={() => {
            handleClick();
            if (userId) {
              setIsOpen(true);
            }
          }}
          isMobile={isMobile3}
        />
      )}
      {user2 && (
        <ResetPasswordModal
          user={user2}
          isOpen={isOpen4}
          onClose={() => {
            setIsOpen4(false);
            setUser2(null);
          }}
          onDone={handleClick}
          isMobile={isMobile3}
        />
      )}
      <UtilisateurDrawer
        userId={userId}
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setUserId(null);
        }}
        onUpdated={handleClick}
        isMobile={isMobile3}
        onEditRequest={handleEditRequest}
        onResetPwdRequest={handleResetPwdRequest}
      />
    </div>
  );
};
