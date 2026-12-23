import { Shield, Stethoscope } from "lucide-react";
import { APP_SUBTITLE, APP_TITLE } from "./authConstants.js";

export const LoginBrand = ({ serverVersion, isMobile }) => (
  <div className="login-brand">
    <div className="relative z-10 flex items-center gap-3.5">
      <div
        className="flex items-center justify-center text-white backdrop-blur-sm"
        style={{
          width: "52px",
          height: "52px",
          borderRadius: "var(--radius-xl)",
          background: "var(--color-sidebar-highlight)",
          border: "1px solid var(--color-sidebar-highlight)",
        }}
      >
        <Stethoscope size={isMobile ? 22 : 26} aria-hidden="true" />
      </div>
      <div>
        <div
          className="font-extrabold text-white tracking-tight"
          style={{
            fontSize: "20px",
            fontFamily: "var(--font-heading)",
          }}
        >
          {APP_TITLE}
        </div>
        <div
          className="uppercase tracking-widest"
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-sidebar-text-faint)",
          }}
        >
          {APP_SUBTITLE}
        </div>
      </div>
    </div>
    {!isMobile && (
      <div className="relative z-10 text-center">
        <h1
          className="font-black leading-tight tracking-tight text-white mb-3.5"
          style={{
            fontSize: "32px",
            fontFamily: "var(--font-heading)",
          }}
        >
          Cabinet
          <br />
          <span className="bg-gradient-to-r from-[#5FCBD8] to-[#8FE0B8] bg-clip-text text-transparent">
            pluridisciplinaire
          </span>
        </h1>
        <p
          className="leading-relaxed max-w-[260px] mx-auto"
          style={{
            fontSize: "var(--text-md)",
            color: "var(--color-on-dark-60)",
          }}
        >
          Gérez vos patients, consultations et équipe médicale en toute
          sécurité.
        </p>
      </div>
    )}
    <div
      className="relative z-10 flex items-center gap-2 max-w-full overflow-hidden"
      style={{
        background: "var(--color-on-dark-10)",
        border: "1px solid var(--color-sidebar-highlight)",
        borderRadius: "var(--radius-full)",
        padding: "8px 14px",
        color: "var(--color-sidebar-icon)",
      }}
    >
      <Shield size={12} className="flex-shrink-0" aria-hidden="true" />
      <span
        className="font-semibold truncate"
        style={{
          fontSize: "var(--text-xs)",
        }}
      >
        AES-256 · RGPD{serverVersion ? ` · v${serverVersion}` : ""}
      </span>
    </div>
  </div>
);
