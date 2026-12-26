import { useEffect, useState } from "react";

// Avatar avec photo réelle ou initiales :
// - si `src` (ou `photo`) est fourni → vraie photo, recadrée en cercle ;
// - sinon → pastille avec les initiales de la personne (`name`),
//   teintée de façon stable selon le nom.
// `seed` reste accepté pour compatibilité (anciens appels) et sert
// uniquement à varier la teinte quand aucun nom n'est fourni.

function clampSize(valeur) {
  const nombre = Math.round(valeur);
  return Number.isFinite(nombre) ? Math.min(256, Math.max(16, nombre)) : 36;
}

function getInitials(texte) {
  const parties = String(texte ?? "")
    .replace(/[-_]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    // Ignore les morceaux purement numériques (« pat-001 » → « ? » plutôt que « P0 »)
    .filter((partie) => !/^\d+$/.test(partie));
  if (parties.length === 0) {
    return "?";
  }
  if (parties.length === 1) {
    return parties[0][0].toUpperCase();
  }
  return (parties[0][0] + parties[parties.length - 1][0]).toUpperCase();
}

function hashHue(texte) {
  let compteur = 0;
  const source = String(texte ?? "");
  for (let index = 0; index < source.length; index++) {
    compteur = (compteur * 31 + source.charCodeAt(index)) >>> 0;
  }
  return compteur % 360;
}

const baseStyle = {
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  overflow: "hidden",
  userSelect: "none",
};

export const Avatar = ({
  seed = "",
  name,
  src,
  photo,
  size = 36,
  lazy = false,
  alt,
  style,
}) => {
  const taille = clampSize(size);
  const imageSrc = src || photo || null;
  const [srcEnErreur, setSrcEnErreur] = useState(null);

  useEffect(() => {
    setSrcEnErreur(null);
  }, [imageSrc]);

  if (imageSrc && srcEnErreur !== imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={alt || ""}
        role={alt ? "img" : "presentation"}
        aria-hidden={!alt}
        draggable={false}
        loading={lazy ? "lazy" : "eager"}
        decoding="async"
        onError={() => setSrcEnErreur(imageSrc)}
        style={{
          ...baseStyle,
          width: taille,
          height: taille,
          objectFit: "cover",
          background: "var(--color-surface-hover)",
          ...style,
        }}
      />
    );
  }

  const sourceInitiales =
    name || (alt ? alt.replace(/^Photo de\s+/i, "") : "") || seed;
  const hue = hashHue(sourceInitiales || "?");
  return (
    <span
      role={alt ? "img" : "presentation"}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      title={alt || undefined}
      style={{
        ...baseStyle,
        width: taille,
        height: taille,
        background: `hsl(${hue}, 45%, 88%)`,
        color: `hsl(${hue}, 45%, 32%)`,
        fontSize: Math.max(9, Math.round(taille * 0.38)),
        fontWeight: 700,
        fontFamily: "var(--font-sans)",
        lineHeight: 1,
        ...style,
      }}
    >
      {getInitials(sourceInitiales)}
    </span>
  );
};
