import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert, X } from "lucide-react";
import { ErrorBoundary } from "./ErrorBoundary.jsx";
import { MobileTopbar } from "./MobileTopbar.jsx";
import { PageHeader } from "./PageHeader.jsx";
import { SessionLoader } from "./SessionLoader.jsx";
import { Sidebar } from "./Sidebar.jsx";
import {
  APP_NAME,
  DEFAULT_ROUTE,
  buildSession,
  getTopbarHeight,
  parseLocation,
  pushRoute,
  useAppBreakpoint,
} from "./navigation.js";
import { getPageHeaders } from "./pageHeaders.jsx";
import { renderPage } from "./renderPage.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import { Z_INDEX } from "../components/ui/zIndex.js";
import { LoginPage } from "../features/auth/LoginPage.jsx";
import {
  apiFetch,
  clearTokens,
  hasStoredSession,
  storeTokens,
} from "../services/apiClient.js";
import { authApi } from "../services/authApi.js";

export const AppShell = () => {
  const toast = useToast();
  const { isMobile } = useAppBreakpoint();
  const [currentNav, setCurrentNav] = useState(() => parseLocation());
  const [session, setSession] = useState(null);
  const [restauration, setRestauration] = useState(hasStoredSession());
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionExpiree, setSessionExpiree] = useState(false);
  const topbarHeight = isMobile ? getTopbarHeight() : 0;
  useEffect(() => {
    if (!session && !restauration) {
      document.body.classList.add("body--scrollable");
    } else {
      document.body.classList.remove("body--scrollable");
    }
    return () => {
      document.body.classList.remove("body--scrollable");
    };
  }, [session, restauration]);
  useEffect(() => {
    if (!isMobile && menuOpen) {
      setMenuOpen(false);
    }
  }, [isMobile, menuOpen]);
  useEffect(() => {
    if (!isMobile || !menuOpen) {
      return;
    }
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [isMobile, menuOpen]);
  useEffect(() => {
    document.body.style.overflow = isMobile && menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobile, menuOpen]);
  useEffect(() => {
    if (!(
      localStorage.getItem("refresh_token") ||
      sessionStorage.getItem("refresh_token")
    )) {
      clearTokens();
      setRestauration(false);
      setSession(null);
      return;
    }
    let annule = false;
    authApi
      .getMe()
      .then((resultat) => {
        if (!annule) {
          setSession(buildSession(resultat));
          setSessionExpiree(false);
        }
      })
      .catch(() => {
        if (!annule) {
          clearTokens();
          setSession(null);
          setSessionExpiree(true);
        }
      })
      .finally(() => {
        if (!annule) {
          setRestauration(false);
        }
      });
    return () => {
      annule = true;
    };
  }, []);
  useEffect(() => {
    const location = parseLocation();
    setCurrentNav(location);
    // Conserver la query string : elle porte l'onglet actif (?onglet=…).
    window.history.replaceState(
      {
        nav: location,
      },
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  }, []);
  useEffect(() => {
    const onPopstate = (valeur) => {
      const nav = valeur.state?.nav;
      if (nav?.route) {
        const condition = nav.route === "Dossier" || nav.route === "Visite";
        setCurrentNav(condition && !nav.patientId ? parseLocation() : nav);
        return;
      }
      setCurrentNav(parseLocation());
    };
    window.addEventListener("popstate", onPopstate);
    return () => window.removeEventListener("popstate", onPopstate);
  }, []);
  const handleNavigate = useCallback(
    (nav) => {
      setCurrentNav(nav);
      pushRoute(nav);
      if (isMobile) {
        window.setTimeout(() => setMenuOpen(false), 100);
      } else {
        setMenuOpen(false);
      }
    },
    [isMobile],
  );
  const openDossier = useCallback(
    (patientId) =>
      handleNavigate({
        route: "Dossier",
        patientId,
      }),
    [handleNavigate],
  );
  const back = useCallback(
    () =>
      handleNavigate({
        route: "Patients",
      }),
    [handleNavigate],
  );
  const facturer = useCallback(
    (patientId, motDePasse) =>
      handleNavigate({
        route: "Dossier",
        patientId,
        ouvrirFacturation: true,
      }),
    [handleNavigate],
  );
  const nouvelleConsultation = useCallback(
    (patientId) =>
      handleNavigate({
        route: "Visite",
        patientId,
      }),
    [handleNavigate],
  );
  const handleRetourDossier = useCallback(
    (patientId) =>
      handleNavigate({
        route: "Dossier",
        patientId,
      }),
    [handleNavigate],
  );
  const handleClick = useCallback(() => {
    clearTokens();
    setSession(null);
    setSessionExpiree(false);
    toast.info("Session expirée", "Veuillez vous reconnecter.", {
      duration: 4000,
    });
  }, [toast]);
  const handleLogin = useCallback(
    async (email, motDePasse, persistant = true, appareil = "") => {
      const reponse = await apiFetch("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          mot_de_passe: motDePasse,
          ...(appareil
            ? {
                device: appareil.substring(0, 200),
              }
            : {}),
        }),
      });
      storeTokens(reponse.access_token, reponse.refresh_token, persistant);
      let utilisateur = reponse.utilisateur;
      try {
        const me = await authApi.getMe();
        utilisateur = {
          ...reponse.utilisateur,
          ...me,
        };
      } catch {}
      const session = buildSession(utilisateur);
      setSession(session);
      setSessionExpiree(false);
      handleNavigate({
        route: DEFAULT_ROUTE,
      });
      toast.success(
        `Bienvenue, ${session.prenom} ${session.nom}`,
        `Connecté en tant que ${session.role === "proprietaire" ? "Médecin Propriétaire" : session.role === "medecin" ? "Médecin" : "Assistant"}`,
        {
          duration: 4000,
        },
      );
    },
    [toast, handleNavigate],
  );
  const seDeconnecter = useCallback(async () => {
    const nomUtilisateur2 = session
      ? `${session.prenom} ${session.nom}`
      : "Utilisateur";
    try {
      await apiFetch("/api/v1/auth/logout", {
        method: "POST",
      });
    } catch {}
    clearTokens();
    setSession(null);
    setSessionExpiree(false);
    setMenuOpen(false);
    handleNavigate({
      route: DEFAULT_ROUTE,
    });
    toast.info("Déconnexion", `${nomUtilisateur2} a été déconnecté.`, {
      duration: 3000,
    });
  }, [session, toast, handleNavigate]);
  const pageHeaders = useMemo(() => getPageHeaders(), []);
  useEffect(() => {
    if (currentNav.route === "Dossier") {
      document.title = `Dossier patient — ${APP_NAME}`;
    } else if (currentNav.route === "Visite")
      document.title = `Nouvelle visite — ${APP_NAME}`;
    else {
      const pageHeader = pageHeaders[currentNav.route];
      document.title = pageHeader?.title
        ? `${pageHeader.title} — ${APP_NAME}`
        : APP_NAME;
    }
  }, [pageHeaders, currentNav]);
  if (restauration) {
    return <SessionLoader />;
  }
  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }
  const condition =
    currentNav.route === "Dossier" || currentNav.route === "Visite";
  const pageHeader = condition ? null : pageHeaders[currentNav.route];
  const objet = {
    position: "fixed",
    top: 0,
    left: 0,
    bottom: 0,
    width: "var(--sidebar-width-mobile)",
    maxWidth: "85vw",
    zIndex: Z_INDEX.sidebar,
    transform: menuOpen
      ? "translateX(0)"
      : "translateX(calc(-1 * var(--sidebar-width-mobile) - 8px))",
    transition: menuOpen
      ? "transform var(--duration-slow) var(--ease-ui), visibility 0s"
      : "transform var(--duration-slow) var(--ease-ui), visibility 0s linear var(--duration-slow)",
    willChange: "transform",
    visibility: menuOpen ? "visible" : "hidden",
  };
  return (
    <div className={`layout-shell${isMobile ? " layout-shell--mobile" : ""}`}>
      {isMobile && (
        <MobileTopbar
          menuOpen={menuOpen}
          onMenuToggle={() => setMenuOpen((prev) => !prev)}
        />
      )}
      {isMobile &&
        menuOpen &&
        createPortal(
          <div
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
            className="fixed inset-0"
            style={{
              zIndex: Z_INDEX.overlay,
              background: "var(--color-overlay)",
              animation: "anim-overlay-in 0.2s var(--ease-out) both",
            }}
          />,
          document.body,
        )}
      <div
        id="sidebar-nav"
        aria-hidden={isMobile && !menuOpen}
        style={isMobile ? objet : {}}
      >
        <Sidebar
          currentNav={currentNav}
          onNavigate={handleNavigate}
          isCollapsed={!isMobile}
          session={session}
          onLogout={() => {
            seDeconnecter();
          }}
        />
      </div>
      <main
        className={`main-content${isMobile ? " main-content--mobile" : ""}`}
        style={
          isMobile
            ? {
                marginTop: topbarHeight,
                height: `calc(100vh - ${topbarHeight}px)`,
              }
            : {}
        }
      >
        {!condition && pageHeader && (
          <PageHeader
            title={pageHeader.title}
            subtitle={pageHeader.subtitle}
            icon={pageHeader.icon}
            isMobile={isMobile}
          />
        )}
        <div className="page-card">
          <ErrorBoundary routeName={currentNav.route}>
            {renderPage(
              currentNav,
              session,
              openDossier,
              back,
              nouvelleConsultation,
              handleRetourDossier,
              facturer,
              isMobile,
              handleNavigate,
            )}
          </ErrorBoundary>
        </div>
      </main>
      {sessionExpiree &&
        createPortal(
          <div
            onClick={handleClick}
            role="alert"
            aria-live="assertive"
            className={`auth-error-banner${isMobile ? " auth-error-banner--mobile" : " auth-error-banner--desktop"}`}
          >
            <TriangleAlert
              size={18}
              className="flex-shrink-0"
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0">
              <div className="auth-error-banner__title">Session expirée</div>
              <div className="auth-error-banner__hint">
                {isMobile
                  ? "Appuyez pour vous reconnecter"
                  : "Cliquez pour vous reconnecter"}
              </div>
            </div>
            <X
              size={16}
              className="flex-shrink-0 opacity-80"
              aria-hidden="true"
            />
          </div>,
          document.body,
        )}
    </div>
  );
};
