import { Stethoscope } from "lucide-react";

export const SessionLoader = () => (
  <div
    className="session-loader"
    role="status"
    aria-live="polite"
    aria-label="Restauration de la session"
  >
    <Stethoscope
      size={40}
      className="session-loader__icon"
      aria-hidden="true"
    />
    <p className="session-loader__text">Restauration de la session…</p>
  </div>
);
