import { useEffect, useId, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Checkbox } from "../../components/ui/Checkbox.jsx";
import { ServerStatusBanner } from "./ServerStatusBanner.jsx";

const LoginField = ({
  id,
  icon: Icon,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  suffix,
  disabled = false,
  isMobile = false,
  inputRef,
  invalid = false,
  describedBy,
  autoFocus = false,
  onKeyDown,
  onKeyUp,
  inputMode,
  maxLength,
}) => (
  <div className="login-field">
    <label htmlFor={id} className="login-field__label">
      {label}
    </label>
    <div
      className={`login-field__input-wrap${invalid ? " login-field__input-wrap--error" : ""}`}
    >
      <Icon size={16} className="login-field__icon" aria-hidden="true" />
      <input
        id={id}
        ref={inputRef}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        inputMode={inputMode}
        maxLength={maxLength}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`login-field__input${isMobile ? " login-field__input--mobile" : ""}`}
      />
      {suffix}
    </div>
  </div>
);

export const LoginForm = ({
  email,
  setEmail,
  password,
  setPassword,
  remember,
  setRemember,
  loading,
  error,
  fieldErrors = {},
  shake,
  showPw,
  setShowPw,
  onSubmit,
  onForgot,
  serverStatus,
  serverVersion,
  serverDbOk,
  onRetryServer,
  isMobile,
  focusPasswordSignal = 0,
}) => {
  const emailId = useId();
  const passwordId = useId();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [capsLock, setCapsLock] = useState(false);

  // Le premier champ prend le focus sur desktop uniquement : ouvrir le
  // clavier virtuel automatiquement sur mobile est perçu comme agressif.
  useEffect(() => {
    if (!isMobile) {
      emailRef.current?.focus();
    }
  }, [isMobile]);

  // Après le choix d'un compte de démonstration, on place le focus sur le
  // mot de passe : la touche Entrée déclenche alors la connexion.
  useEffect(() => {
    if (focusPasswordSignal > 0) {
      passwordRef.current?.focus();
    }
  }, [focusPasswordSignal]);

  const suivreVerrMaj = (event) => {
    if (typeof event.getModifierState === "function") {
      setCapsLock(event.getModifierState("CapsLock"));
    }
  };

  const emailInvalide = Boolean(fieldErrors.email);
  const motDePasseInvalide = Boolean(fieldErrors.password);

  return (
    <div>
      <p className="login-eyebrow">
        <ShieldCheck size={12} aria-hidden="true" />
        Espace cabinet
      </p>
      <h1 className="login-title">Connexion</h1>
      <p className="login-sub">
        Identifiez-vous pour ouvrir votre session au cabinet.
      </p>

      <ServerStatusBanner
        status={serverStatus}
        version={serverVersion}
        dbOk={serverDbOk}
        onRetry={onRetryServer}
      />

      <form
        onSubmit={onSubmit}
        noValidate
        className={`login-form ${shake ? "login-shake" : ""}`}
        aria-busy={loading}
      >
        <LoginField
          id={emailId}
          inputRef={emailRef}
          icon={Mail}
          label="Email professionnel"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="prenom.nom@cabinet.dz"
          autoComplete="username"
          inputMode="email"
          maxLength={160}
          disabled={loading}
          isMobile={isMobile}
          invalid={emailInvalide}
          describedBy={emailInvalide ? `${emailId}-erreur` : undefined}
        />
        {emailInvalide && (
          <p className="login-field__error" id={`${emailId}-erreur`}>
            <TriangleAlert size={12} aria-hidden="true" />
            {fieldErrors.email}
          </p>
        )}

        <LoginField
          id={passwordId}
          inputRef={passwordRef}
          icon={Lock}
          label="Mot de passe"
          type={showPw ? "text" : "password"}
          value={password}
          onChange={setPassword}
          placeholder="Votre mot de passe"
          autoComplete="current-password"
          maxLength={128}
          disabled={loading}
          isMobile={isMobile}
          invalid={motDePasseInvalide}
          describedBy={
            [motDePasseInvalide ? `${passwordId}-erreur` : null, capsLock ? `${passwordId}-verrmaj` : null]
              .filter(Boolean)
              .join(" ") || undefined
          }
          onKeyDown={suivreVerrMaj}
          onKeyUp={suivreVerrMaj}
          suffix={
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              // Garde le curseur dans le champ : sans cela, cliquer sur l'œil
              // retire le focus et la position de saisie est perdue.
              onMouseDown={(event) => event.preventDefault()}
              disabled={loading}
              aria-label={
                showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"
              }
              aria-pressed={showPw}
              aria-controls={passwordId}
              className="login-field__toggle"
            >
              {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          }
        />
        {motDePasseInvalide && (
          <p className="login-field__error" id={`${passwordId}-erreur`}>
            <TriangleAlert size={12} aria-hidden="true" />
            {fieldErrors.password}
          </p>
        )}
        {capsLock && (
          <p className="login-hint" id={`${passwordId}-verrmaj`}>
            <TriangleAlert size={12} aria-hidden="true" />
            Verrouillage des majuscules activé.
          </p>
        )}

        <div className="login-actions">
          <Checkbox
            checked={remember}
            onChange={setRemember}
            disabled={loading}
            size={isMobile ? "lg" : "md"}
            label="Rester connecté"
          />
          <button
            type="button"
            onClick={onForgot}
            disabled={loading}
            className="login-link"
          >
            Mot de passe oublié ?
          </button>
        </div>

        {error && (
          <div className="login-alert" role="alert" aria-live="assertive">
            <TriangleAlert size={14} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="login-submit"
        >
          {loading ? (
            <>
              <LoaderCircle size={17} className="login-spin" aria-hidden="true" />
              Connexion en cours…
            </>
          ) : (
            <>
              <LogIn size={17} aria-hidden="true" />
              Se connecter
            </>
          )}
        </button>
      </form>
    </div>
  );
};
