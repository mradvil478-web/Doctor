// Traitement des photos patients côté navigateur :
// validation du fichier, puis recadrage carré centré + redimensionnement
// (512×512 max, JPEG 0,85) pour obtenir une petite data URL facile à
// stocker et à afficher partout (liste, dossier, bannière consultation).

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
export const PHOTO_TAILLE_SORTIE = 512;
export const PHOTO_QUALITE = 0.85;

const TYPES_ACCEPTES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function validerPhoto(fichier) {
  if (!fichier) {
    return "Veuillez choisir un fichier image.";
  }
  if (!TYPES_ACCEPTES.has(fichier.type)) {
    return "Format non pris en charge : utilisez JPG, PNG ou WebP.";
  }
  if (fichier.size > PHOTO_MAX_BYTES) {
    return "Image trop lourde : 5 Mo maximum.";
  }
  return null;
}

function chargerImage(fichier) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "Impossible de lire cette image. Réessayez avec un JPG ou un PNG.",
        ),
      );
    };
    image.src = url;
  });
}

/**
 * Lit un fichier image, le recadre au centre en carré et le réduit à
 * PHOTO_TAILLE_SORTIE px maximum. Renvoie une data URL JPEG.
 */
export async function traiterPhoto(fichier) {
  const erreurValidation = validerPhoto(fichier);
  if (erreurValidation) {
    throw new Error(erreurValidation);
  }
  const image = await chargerImage(fichier);
  const sourceW = image.naturalWidth || image.width;
  const sourceH = image.naturalHeight || image.height;
  if (!sourceW || !sourceH) {
    throw new Error("Image illisible.");
  }
  const coteSource = Math.min(sourceW, sourceH);
  const tailleSortie = Math.min(PHOTO_TAILLE_SORTIE, coteSource);
  const canvas = document.createElement("canvas");
  canvas.width = tailleSortie;
  canvas.height = tailleSortie;
  const contexte = canvas.getContext("2d");
  if (!contexte) {
    throw new Error("Traitement d'image non disponible dans ce navigateur.");
  }
  // Fond blanc pour les PNG transparents convertis en JPEG.
  contexte.fillStyle = "#ffffff";
  contexte.fillRect(0, 0, tailleSortie, tailleSortie);
  contexte.drawImage(
    image,
    (sourceW - coteSource) / 2,
    (sourceH - coteSource) / 2,
    coteSource,
    coteSource,
    0,
    0,
    tailleSortie,
    tailleSortie,
  );
  return canvas.toDataURL("image/jpeg", PHOTO_QUALITE);
}
