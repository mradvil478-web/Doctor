import { useId, useMemo } from "react";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  Shield,
  TriangleAlert,
} from "lucide-react";
import { Checkbox } from "../../components/ui/Checkbox.jsx";
import { ServerStatusBanner } from "./ServerStatusBanner.jsx";

const LoginField = ({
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
}) => {
  const id = useId();
  const nonNonValue = !!value;
  return (
    <div className="login-field">
      <label htmlFor={id} className="login-field__label">
        {label}
      </label>
      <div
        className={`login-field__input-wrap${nonNonValue ? " login-field__input-wrap--filled" : ""}`}
      >
        <Icon size={16} className="login-field__icon" aria-hidden="true" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-disabled={disabled}
          className={`login-field__input${isMobile ? " login-field__input--mobile" : ""}`}
        />
        {suffix}
      </div>
    </div>
  );
};

export const LoginForm = ({
  email,
  setEmail,
  password,
  setPassword,
  remember,
  setRemember,
  loading,
  error,
  shake,
  showPw,
  setShowPw,
  onSubmit,
  onForgot,
  serverStatus,
  serverVersion,
  serverDbOk,
  isMobile,
}) => {
  const estUnreachable = serverStatus === "unreachable";
  const etatServeur = useMemo(
    () =>
      serverStatus === "checking"
        ? null
        : serverStatus === "ok"
          ? {
              color: "var(--color-success)",
              label: `Connecté${serverVersion ? ` · v${serverVersion}` : ""}`,
            }
          : serverStatus === "degraded"
            ? {
                color: "var(--color-warn)",
                label: "Dégradé",
              }
            : {
                color: "var(--color-danger)",
                label: "Hors ligne",
              },
    [serverStatus, serverVersion],
  );
  return (
    <div>
      <div className="mb-6">
        <h1
          className="font-black tracking-tight mb-1"
          style={{
            fontSize: "24px",
            color: "var(--color-text)",
            fontFamily: "var(--font-heading)",
          }}
        >
          Connexion
        </h1>
        <p
          className="leading-relaxed"
          style={{
            fontSize: "var(--text-base)",
            color: "var(--color-text-muted)",
          }}
        >
          Accédez à votre espace médical sécurisé
        </p>
      </div>
      <ServerStatusBanner
        status={serverStatus}
        version={serverVersion}
        dbOk={serverDbOk}
      />
      <div className="flex items-center gap-2.5 my-5">
        <div
          className="flex-1"
          style={{
            height: "1px",
            background: "var(--color-border)",
          }}
        />
        <span
          className="font-semibold whitespace-nowrap"
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-muted)",
          }}
        >
          {isMobile
            ? "Identifiants"
            : "Sélectionnez un compte ou saisissez manuellement"}
        </span>
        <div
          className="flex-1"
          style={{
            height: "1px",
            background: "var(--color-border)",
          }}
        />
      </div>
      <form
        onSubmit={onSubmit}
        noValidate
        className={`flex flex-col gap-4 ${shake ? "login-shake" : ""}`}
      >
        <LoginField
          icon={Mail}
          label="Email professionnel"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="exemple@cabinet.dz"
          autoComplete="email"
          disabled={loading}
          isMobile={isMobile}
        />
        <LoginField
          icon={Lock}
          label="Mot de passe"
          type={showPw ? "text" : "password"}
          value={password}
          onChange={setPassword}
          placeholder="••••••••"
          autoComplete="current-password"
          disabled={loading}
          isMobile={isMobile}
          suffix={
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              disabled={loading}
              aria-disabled={loading}
              aria-label={
                showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"
              }
              aria-pressed={showPw}
              tabIndex={-1}
              className="bg-transparent border-none cursor-pointer flex items-center p-0 flex-shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                color: "var(--color-text-muted)",
              }}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Checkbox
            checked={remember}
            onChange={setRemember}
            disabled={loading}
            size={isMobile ? "lg" : "md"}
            label="Se souvenir de moi"
          />
          <button
            type="button"
            onClick={onForgot}
            disabled={loading}
            aria-disabled={loading}
            className="bg-transparent border-none cursor-pointer font-bold p-0 font-[inherit] transition-colors disabled:cursor-not-allowed"
            style={{
              color: loading
                ? "var(--color-text-faint)"
                : "var(--color-primary)",
              fontSize: "var(--text-base)",
            }}
          >
            Mot de passe oublié ?
          </button>
        </div>
        {error && (
          <div
            className="flex items-center gap-2 font-semibold"
            role="alert"
            aria-live="assertive"
            style={{
              background: "var(--color-danger-bg)",
              border: "1px solid var(--color-danger-border)",
              borderRadius: "var(--radius-md)",
              padding: "10px 14px",
              fontSize: "var(--text-base)",
              color: "var(--color-danger)",
            }}
          >
            <TriangleAlert
              size={14}
              className="flex-shrink-0"
              aria-hidden="true"
            />
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={loading || estUnreachable}
          aria-disabled={loading || estUnreachable}
          aria-busy={loading}
          className="w-full border-none text-white font-bold font-[inherit] flex items-center justify-center gap-2.5 transition-all cursor-pointer mt-1"
          style={{
            padding: "13px",
            borderRadius: "var(--radius-lg)",
            fontSize: "14px",
            background: loading
              ? "var(--color-text-muted)"
              : "linear-gradient(to bottom right, var(--color-primary-gradient-start), var(--color-primary-gradient-end))",
            boxShadow: loading ? "none" : "0 4px 20px rgba(6,131,143,0.38)",
            opacity: estUnreachable ? 0.7 : loading ? 0.85 : 1,
            cursor: loading || estUnreachable ? "not-allowed" : "pointer",
          }}
        >
          {loading ? (
            <>
              <LoaderCircle
                size={17}
                className="login-spin"
                aria-hidden="true"
              />
              Connexion en cours…
            </>
          ) : (
            <>
              <LogIn size={17} aria-hidden="true" />
              {estUnreachable ? "Serveur inaccessible" : "Se connecter"}
            </>
          )}
        </button>
        <div
          className="flex items-center gap-2 justify-center"
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-faint)",
          }}
        >
          {serverStatus === "checking" && (
            <>
              <LoaderCircle
                size={10}
                className="login-spin"
                aria-hidden="true"
              />
              <span>Vérification du serveur…</span>
            </>
          )}
          {etatServeur && (
            <>
              <span
                className="inline-block w-[7px] h-[7px] rounded-full flex-shrink-0"
                style={{
                  background: etatServeur.color,
                }}
                aria-hidden="true"
              />
              <span
                className="font-semibold"
                style={{
                  color: etatServeur.color,
                }}
              >
                {etatServeur.label}
              </span>
            </>
          )}
        </div>
      </form>
      <div
        className="mt-[18px] pt-3.5 text-center"
        style={{
          borderTop: "1px solid var(--color-border-subtle)",
          fontSize: "var(--text-sm)",
          color: "var(--color-text-muted)",
        }}
      >
        <Shield
          size={11}
          className="inline mr-1 align-middle"
          aria-hidden="true"
        />
        Connexion sécurisée · AES-256 · RGPD
      </div>
    </div>
  );
};
