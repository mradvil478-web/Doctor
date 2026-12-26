import { useState } from "react";

// Logo du cabinet : public/assets/logo-cabinet.png.
// Si l'asset est absent (dépôt re-cloné sans le fichier) on retombe sur
// `fallback` plutôt que d'afficher une image cassée.
export const CabinetLogo = ({
  size = 32,
  className,
  style,
  fallback = null,
  alt = "",
}) => {
  const [echec, setEchec] = useState(false);
  if (echec) {
    return fallback;
  }
  return (
    <img
      src="/assets/logo-cabinet.png"
      alt={alt}
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      onError={() => setEchec(true)}
      className={className ? `cabinet-logo ${className}` : "cabinet-logo"}
      style={{ width: size, height: size, ...style }}
    />
  );
};
