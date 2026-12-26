import { useCallback, useRef, useState } from "react";
import { Camera, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { Avatar } from "./Avatar.jsx";
import { useToast } from "./Toast.jsx";
import {
  PHOTO_ACCEPT,
  PHOTO_MAX_BYTES,
  traiterPhoto,
  validerPhoto,
} from "../../utils/photo.js";

// Champ d'upload de photo (patient, futur profil utilisateur…) :
// zone glisser-déposer + clic pour parcourir, aperçu circulaire,
// remplacement et suppression. Le fichier est validé, recadré en
// carré et réduit via utils/photo.js avant d'être renvoyé en data URL.
export const PhotoUpload = ({
  value,
  onChange,
  name = "",
  disabled = false,
  label = "Choisir une photo",
}) => {
  const toast = useToast();
  const inputRef = useRef(null);
  const [enGlisser, setEnGlisser] = useState(false);
  const [enTraitement, setEnTraitement] = useState(false);
  const [erreur, setErreur] = useState("");

  const ouvrirSélecteur = useCallback(() => {
    if (!disabled && !enTraitement) {
      inputRef.current?.click();
    }
  }, [disabled, enTraitement]);

  const traiterFichier = useCallback(
    async (fichier) => {
      if (!fichier) {
        return;
      }
      const erreurValidation = validerPhoto(fichier);
      if (erreurValidation) {
        setErreur(erreurValidation);
        toast.error("Photo refusée", erreurValidation);
        return;
      }
      setErreur("");
      setEnTraitement(true);
      try {
        const dataUrl = await traiterPhoto(fichier);
        onChange(dataUrl);
        toast.success("Photo prête", "La photo sera enregistrée avec le patient.");
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Traitement impossible.";
        setErreur(message);
        toast.error("Photo refusée", message);
      } finally {
        setEnTraitement(false);
      }
    },
    [onChange, toast],
  );

  const handleChange = useCallback(
    (event) => {
      const fichier = event.target.files?.[0];
      event.target.value = "";
      traiterFichier(fichier);
    },
    [traiterFichier],
  );

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault();
      setEnGlisser(false);
      if (disabled || enTraitement) {
        return;
      }
      traiterFichier(event.dataTransfer?.files?.[0]);
    },
    [disabled, enTraitement, traiterFichier],
  );

  const handleSupprimer = useCallback(
    (event) => {
      event.stopPropagation();
      setErreur("");
      onChange(null);
    },
    [onChange],
  );

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleChange}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${label} — glisser-déposer ou cliquer pour parcourir`}
        aria-disabled={disabled || enTraitement}
        onClick={ouvrirSélecteur}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            ouvrirSélecteur();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !enTraitement) {
            setEnGlisser(true);
          }
        }}
        onDragLeave={() => setEnGlisser(false)}
        onDrop={handleDrop}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-4)",
          flexWrap: "wrap",
          padding: "var(--spacing-4)",
          borderRadius: "var(--radius-lg)",
          border: `1.5px dashed ${enGlisser ? "var(--color-primary)" : "var(--color-border)"}`,
          background: enGlisser
            ? "var(--color-primary-light)"
            : "var(--color-surface)",
          cursor: disabled || enTraitement ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          transition:
            "border-color var(--duration-fast) var(--ease-ui), background var(--duration-fast) var(--ease-ui)",
        }}
      >
        <div style={{ position: "relative", flexShrink: 0 }}>
          <Avatar
            name={name}
            src={value || undefined}
            size={72}
            alt={value ? `Photo de ${name}`.trim() : ""}
          />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              right: -2,
              bottom: -2,
              width: 24,
              height: 24,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--color-primary)",
              color: "var(--color-white)",
              border: "2px solid var(--color-white)",
            }}
          >
            {enTraitement ? (
              <LoaderCircle size={12} className="login-spin" />
            ) : (
              <Camera size={12} />
            )}
          </span>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: "var(--text-md)",
              fontWeight: 700,
              color: "var(--color-text)",
            }}
          >
            <ImagePlus
              size={16}
              style={{ color: "var(--color-primary)", flexShrink: 0 }}
            />
            {enTraitement
              ? "Traitement de la photo…"
              : value
                ? "Photo enregistrée"
                : label}
          </div>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)",
              lineHeight: "var(--leading-normal)",
            }}
          >
            Glissez-déposez une image ici ou cliquez pour parcourir.
            JPG, PNG ou WebP · {PHOTO_MAX_BYTES / (1024 * 1024)} Mo max ·
            recadrée automatiquement en carré.
          </p>
          {erreur && (
            <p
              role="alert"
              style={{
                margin: "6px 0 0",
                fontSize: "var(--text-sm)",
                fontWeight: 600,
                color: "var(--color-danger)",
              }}
            >
              {erreur}
            </p>
          )}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "var(--btn-h-md)",
              padding: "0 var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              border: "1.5px solid var(--color-primary)",
              background: "var(--color-white)",
              color: "var(--color-primary)",
              fontSize: "var(--text-base)",
              fontWeight: 700,
            }}
          >
            {value ? "Changer" : "Parcourir"}
          </span>
          {value && (
            <button
              type="button"
              onClick={handleSupprimer}
              disabled={disabled || enTraitement}
              aria-label="Supprimer la photo"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                height: "var(--btn-h-md)",
                padding: "0 var(--spacing-3)",
                borderRadius: "var(--radius-md)",
                border: "1.5px solid var(--color-danger-border)",
                background: "var(--color-danger-bg)",
                color: "var(--color-danger)",
                fontFamily: "inherit",
                fontSize: "var(--text-base)",
                fontWeight: 700,
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              <Trash2 size={14} />
              Supprimer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
