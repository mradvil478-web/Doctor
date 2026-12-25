import { Check } from "lucide-react";

export function evaluerMotDePasse(valeur) {
  const checks = [];
  if (valeur.length >= 12) {
    checks.push("12 caractères minimum");
  }
  if (/[A-Z]/.test(valeur)) {
    checks.push("Majuscule");
  }
  if (/[a-z]/.test(valeur)) {
    checks.push("Minuscule");
  }
  if (/[0-9]/.test(valeur)) {
    checks.push("Chiffre");
  }
  if (/[^A-Za-z0-9]/.test(valeur)) {
    checks.push("Caractère spécial");
  }
  const nbChecks = checks.length;
  const libelle =
    nbChecks <= 1
      ? "Très faible"
      : nbChecks === 2
        ? "Faible"
        : nbChecks === 3
          ? "Moyen"
          : nbChecks === 4
            ? "Fort"
            : "Très fort";
  const couleur =
    nbChecks <= 1
      ? "var(--color-danger)"
      : nbChecks === 2 || nbChecks === 3
        ? "var(--color-warn)"
        : "var(--color-success)";
  return {
    score: nbChecks,
    label: libelle,
    color: couleur,
    checks,
  };
}

export const PasswordStrength = ({ password }) => {
  if (!password) {
    return null;
  }
  const { score, label, color, checks } = evaluerMotDePasse(password);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-1)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 3,
        }}
      >
        {Array.from({
          length: 5,
        }).map((item, index) => (
          <div
            key={index}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              background: index < score ? color : "var(--color-border)",
              transition: "background var(--duration-fast) var(--ease-ui)",
            }}
          />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            color,
          }}
        >
          {label}
        </span>
        <div
          style={{
            display: "flex",
            gap: "var(--spacing-1)",
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          {checks.map((check) => (
            <span
              key={check}
              style={{
                fontSize: 10,
                color: "var(--color-success)",
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Check size={8} />
              {check}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
