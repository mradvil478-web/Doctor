import { useCallback, useEffect, useRef, useState } from "react";
import { DemoAccounts } from "./DemoAccounts.jsx";
import { ForgotPassword } from "./ForgotPassword.jsx";
import { LoginBrand } from "./LoginBrand.jsx";
import { LoginForm } from "./LoginForm.jsx";
import {
  ANIMATION_MS,
  DEMO_PASSWORD,
  HEALTH_POLL_MAX_MS,
  HEALTH_POLL_MS,
} from "./authConstants.js";
import {
  checkServerHealth,
  getUserAgent,
  useLoginIsMobile,
} from "./authUtils.jsx";
import { ApiError } from "../../services/apiClient.js";

export const LoginPage = ({ onLogin }) => {
  const loginIsMobile = useLoginIsMobile();
  // Sous 768px (mobile uniquement), la page passe en colonne :
  // marque → formulaire → liste des comptes (voir .login-demo dans index.css).
  // À partir de 768px (tablette incluse), c'est la vue desktop en
  // 3 colonnes qui s'applique (voir le media query tablette dans index.css).
  const isStackedLayout = useLoginIsMobile(768);
  const [activeEmail, setActiveEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [connexionEnCours, setConnexionEnCours] = useState(false);
  const [message, setMessage] = useState("");
  const [shake, setShake] = useState(false);
  const [motDePasseOublie, setMotDePasseOublie] = useState(false);
  const [serverStatus, setServerStatus] = useState("checking");
  const [serverVersion, setServerVersion] = useState();
  const [serverDbOk, setServerDbOk] = useState();
  const statusRef = useRef("checking");
  useEffect(() => {
    let actif = true;
    let timer = null;
    let compteur = 0;
    const verifierServeur = async () => {
      const numeroVerification = ++compteur;
      const resultat = await checkServerHealth();
      if (!(!actif || numeroVerification !== compteur)) {
        setServerStatus(resultat.status);
        setServerVersion(resultat.version);
        setServerDbOk(resultat.dbOk);
        statusRef.current = resultat.status;
        timer = setTimeout(
          () => {
            verifierServeur();
          },
          resultat.status === "unreachable"
            ? HEALTH_POLL_MAX_MS
            : HEALTH_POLL_MS,
        );
      }
    };
    verifierServeur();
    return () => {
      actif = false;
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, []);
  const secouer = useCallback(() => {
    setShake(true);
    setTimeout(() => setShake(false), ANIMATION_MS.SHAKE);
  }, []);
  const handleSelect = useCallback((valeur) => {
    setActiveEmail(valeur.email);
    setPassword(DEMO_PASSWORD);
    setMessage("");
    setShowPw(false);
    // En disposition empilée (< 768px), la liste des comptes est sous le
    // formulaire : ramener le formulaire rempli à l'écran pour se connecter
    // directement, sans avoir à faire défiler manuellement.
    if (window.matchMedia("(max-width: 767px)").matches) {
      const mouvementReduit = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      requestAnimationFrame(() => {
        document.querySelector(".login-form-panel")?.scrollIntoView({
          behavior: mouvementReduit ? "auto" : "smooth",
          block: "start",
        });
      });
    }
  }, []);
  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setMessage("");
      const activeEmail2 = activeEmail.trim();
      if (!activeEmail2) {
        setMessage("Veuillez saisir votre email.");
        secouer();
        return;
      }
      if (!password) {
        setMessage("Veuillez saisir votre mot de passe.");
        secouer();
        return;
      }
      if (serverStatus === "unreachable") {
        setMessage("Le serveur est inaccessible. Réessayez dans un moment.");
        secouer();
        return;
      }
      setConnexionEnCours(true);
      try {
        await onLogin(activeEmail2, password, remember, getUserAgent());
      } catch (error) {
        if (error instanceof ApiError) {
          switch (error.code) {
            case "AUTH_ACCOUNT_LOCKED":
              setMessage(error.message);
              break;
            case "LOGIN_RATE_LIMIT":
              setMessage(
                "Trop de tentatives. Veuillez patienter avant de réessayer.",
              );
              break;
            case "UNAUTHORIZED":
              setMessage(error.message || "Email ou mot de passe incorrect.");
              break;
            case "VALIDATION_ERROR":
              setMessage(error.message || "Données invalides.");
              break;
            case "PARSE_ERROR":
              setMessage("Le serveur ne répond pas correctement. Réessayez.");
              setServerStatus("unreachable");
              break;
            default:
              setMessage(
                error.status === 429
                  ? "Trop de tentatives. Veuillez patienter."
                  : error.message || "Erreur de connexion.",
              );
          }
        } else {
          setMessage(
            "Impossible de contacter le serveur. Vérifiez votre connexion.",
          );
          setServerStatus("unreachable");
        }
        secouer();
      } finally {
        setConnexionEnCours(false);
      }
    },
    [activeEmail, password, remember, onLogin, secouer, serverStatus],
  );
  const handleForgot = useCallback(() => {
    setMotDePasseOublie(true);
  }, []);
  const handleBack = useCallback(() => {
    setMotDePasseOublie(false);
  }, []);
  return (
    <div
      className="login-shell"
      style={{
        flexDirection: isStackedLayout ? "column" : undefined,
        overflowY: isStackedLayout ? "auto" : undefined,
        height: isStackedLayout ? "auto" : undefined,
        minHeight: isStackedLayout ? "100vh" : undefined,
        overflowX: "hidden",
      }}
    >
      <LoginBrand serverVersion={serverVersion} isMobile={isStackedLayout} />
      {/* Toujours affichée : en colonne empilée, index.css la place sous le
          formulaire (order: 3) au lieu de la masquer. */}
      <DemoAccounts activeEmail={activeEmail} onSelect={handleSelect} />
      <div
        className="login-form-panel"
        style={{
          flex: loginIsMobile ? "1 0 auto" : undefined,
          paddingBottom: loginIsMobile
            ? "calc(var(--spacing-6) + env(safe-area-inset-bottom, 0px))"
            : undefined,
          overflowY: "auto",
        }}
      >
        <div
          className="w-full"
          style={{
            maxWidth: loginIsMobile ? "100%" : "360px",
          }}
        >
          {motDePasseOublie ? (
            <ForgotPassword onBack={handleBack} isMobile={isStackedLayout} />
          ) : (
            <LoginForm
              email={activeEmail}
              setEmail={setActiveEmail}
              password={password}
              setPassword={setPassword}
              remember={remember}
              setRemember={setRemember}
              loading={connexionEnCours}
              error={message}
              shake={shake}
              showPw={showPw}
              setShowPw={setShowPw}
              onSubmit={handleSubmit}
              onForgot={handleForgot}
              serverStatus={serverStatus}
              serverVersion={serverVersion}
              serverDbOk={serverDbOk}
              isMobile={isStackedLayout}
            />
          )}
        </div>
      </div>
    </div>
  );
};
