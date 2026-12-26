import { useCallback, useEffect, useState } from "react";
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
  const isMobile = useLoginIsMobile(768);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [connexionEnCours, setConnexionEnCours] = useState(false);
  const [message, setMessage] = useState("");
  const [erreursChamps, setErreursChamps] = useState({});
  const [shake, setShake] = useState(false);
  const [motDePasseOublie, setMotDePasseOublie] = useState(false);
  const [focusPassword, setFocusPassword] = useState(0);
  const [serverStatus, setServerStatus] = useState("checking");
  const [serverVersion, setServerVersion] = useState();
  const [serverDbOk, setServerDbOk] = useState();
  const [serverTick, setServerTick] = useState(0);

  useEffect(() => {
    let actif = true;
    let timer = null;
    let compteur = 0;
    const verifierServeur = async () => {
      const numeroVerification = ++compteur;
      const resultat = await checkServerHealth();
      if (actif && numeroVerification === compteur) {
        setServerStatus(resultat.status);
        setServerVersion(resultat.version);
        setServerDbOk(resultat.dbOk);
        timer = setTimeout(
          verifierServeur,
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
  }, [serverTick]);

  // Relance immédiate de la vérification (bouton « Réessayer » du bandeau),
  // pour ne pas laisser l'utilisateur attendre le prochain cycle de polling.
  const reessayerServeur = useCallback(() => {
    setServerStatus("checking");
    setServerTick((valeur) => valeur + 1);
  }, []);

  const secouer = useCallback(() => {
    setShake(true);
    setTimeout(() => setShake(false), ANIMATION_MS.SHAKE);
  }, []);

  const handleSelect = useCallback((compte) => {
    setEmail(compte.email);
    setPassword(DEMO_PASSWORD);
    setMessage("");
    setErreursChamps({});
    setShowPw(false);
    // Sur mobile, les comptes sont sous le formulaire : on remonte jusqu'à
    // celui-ci pour que l'utilisateur puisse valider sans chercher.
    if (window.matchMedia("(max-width: 767px)").matches) {
      const mouvementReduit = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      requestAnimationFrame(() => {
        document.querySelector(".login-form")?.scrollIntoView({
          behavior: mouvementReduit ? "auto" : "smooth",
          block: "center",
        });
      });
    }
    setFocusPassword((valeur) => valeur + 1);
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setMessage("");

      const emailSaisi = email.trim();
      const erreurs = {};
      if (!emailSaisi) {
        erreurs.email = "Saisissez votre email professionnel.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailSaisi)) {
        erreurs.email = "Cette adresse email semble incomplète.";
      }
      if (!password) {
        erreurs.password = "Saisissez votre mot de passe.";
      }
      setErreursChamps(erreurs);
      if (Object.keys(erreurs).length > 0) {
        secouer();
        return;
      }

      if (serverStatus === "unreachable") {
        setMessage(
          "Le serveur du cabinet ne répond pas. Vérifiez la connexion puis réessayez.",
        );
        secouer();
        return;
      }

      setConnexionEnCours(true);
      try {
        await onLogin(emailSaisi, password, remember, getUserAgent());
      } catch (error) {
        if (error instanceof ApiError) {
          switch (error.code) {
            case "AUTH_ACCOUNT_LOCKED":
              setMessage(error.message);
              break;
            case "LOGIN_RATE_LIMIT":
              setMessage(
                "Trop de tentatives. Patientez quelques instants avant de réessayer.",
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
              reessayerServeur();
              break;
            default:
              setMessage(
                error.status === 429
                  ? "Trop de tentatives. Patientez quelques instants."
                  : error.message || "Erreur de connexion.",
              );
          }
        } else {
          setMessage(
            "Impossible de joindre le serveur. Vérifiez votre connexion.",
          );
          reessayerServeur();
        }
        secouer();
      } finally {
        setConnexionEnCours(false);
      }
    },
    [email, password, remember, onLogin, secouer, serverStatus, reessayerServeur],
  );

  const handleForgot = useCallback(() => {
    setMotDePasseOublie(true);
  }, []);
  const handleBack = useCallback(() => {
    setMotDePasseOublie(false);
  }, []);

  return (
    <div className="login-shell">
      <LoginBrand serverStatus={serverStatus} serverVersion={serverVersion} />
      <main className="login-main">
        <div className="login-main__inner">
          {motDePasseOublie ? (
            <ForgotPassword onBack={handleBack} isMobile={isMobile} />
          ) : (
            <>
              <LoginForm
                email={email}
                setEmail={(valeur) => {
                  setEmail(valeur);
                  setErreursChamps((erreurs) =>
                    erreurs.email ? { ...erreurs, email: undefined } : erreurs,
                  );
                }}
                password={password}
                setPassword={(valeur) => {
                  setPassword(valeur);
                  setErreursChamps((erreurs) =>
                    erreurs.password
                      ? { ...erreurs, password: undefined }
                      : erreurs,
                  );
                }}
                remember={remember}
                setRemember={setRemember}
                loading={connexionEnCours}
                error={message}
                fieldErrors={erreursChamps}
                shake={shake}
                showPw={showPw}
                setShowPw={setShowPw}
                onSubmit={handleSubmit}
                onForgot={handleForgot}
                serverStatus={serverStatus}
                serverVersion={serverVersion}
                serverDbOk={serverDbOk}
                onRetryServer={reessayerServeur}
                isMobile={isMobile}
                focusPasswordSignal={focusPassword}
              />
              <DemoAccounts activeEmail={email} onSelect={handleSelect} />
            </>
          )}
          <p className="login-foot">
            Environnement de démonstration — données simulées dans votre
            navigateur.
          </p>
        </div>
      </main>
    </div>
  );
};
