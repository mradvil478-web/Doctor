import { useCallback, useMemo, useState } from "react";
import { createAvatar } from "@dicebear/core";
import * as personas from "@dicebear/personas";

function stripHash(texte) {
  return texte.startsWith("#") ? texte.slice(1) : texte;
}

function clampSize(valeur) {
  return Math.min(128, Math.max(16, Math.round(valeur)));
}

function getInitials(texte) {
  const partiesFiltres = texte
    .replace(/[-_]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return partiesFiltres.length === 0
    ? "?"
    : partiesFiltres.length === 1
      ? partiesFiltres[0][0].toUpperCase()
      : (
          partiesFiltres[0][0] + partiesFiltres[partiesFiltres.length - 1][0]
        ).toUpperCase();
}

function hashHue(texte) {
  let compteur = 0;
  for (let index = 0; index < texte.length; index++) {
    compteur = (compteur * 31 + texte.charCodeAt(index)) >>> 0;
  }
  return compteur % 360;
}

const InitialsAvatar = ({ seed, size, alt }) => {
  const initials = getInitials(seed);
  const resultat = hashHue(seed);
  const fill = `hsl(${resultat}, 40%, 82%)`;
  const fill2 = `hsl(${resultat}, 40%, 28%)`;
  const taillePolice = Math.max(8, Math.round(size * 0.38));
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={alt ? "img" : "presentation"}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      style={{
        borderRadius: "50%",
        display: "block",
        flexShrink: 0,
      }}
    >
      <circle cx="50" cy="50" r="50" fill={fill} />
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fill={fill2}
        fontSize={taillePolice * (100 / size)}
        fontWeight="700"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
      >
        {initials}
      </text>
    </svg>
  );
};

export const Avatar = ({
  seed,
  size = 36,
  bg = "dbeafe",
  lazy = false,
  alt,
}) => {
  const [imageEnErreur, setImageEnErreur] = useState(false);
  const resultat = clampSize(size);
  const resultat2 = stripHash(bg);
  const src = useMemo(() => {
    try {
      return createAvatar(personas, {
        seed,
        backgroundColor: [resultat2],
        radius: 50,
        size: resultat * 2,
      }).toDataUri();
    } catch {
      return null;
    }
  }, [seed, resultat2, resultat]);
  const handleError = useCallback(() => {
    setImageEnErreur(true);
  }, []);
  return imageEnErreur || src === null ? (
    <InitialsAvatar seed={seed} size={resultat} alt={alt} />
  ) : (
    <img
      src={src}
      alt={alt || ""}
      role={alt ? "img" : "presentation"}
      aria-hidden={!alt}
      draggable={false}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      onError={handleError}
      style={{
        width: resultat,
        height: resultat,
        borderRadius: "50%",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
};
