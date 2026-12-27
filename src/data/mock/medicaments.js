// Nomenclature nationale des médicaments (9 595 produits, ~5,9 Mo).
// Le fichier est chargé à la demande : l'importer statiquement forçait le
// navigateur à télécharger et parser ~6 Mo avant même d'afficher l'écran de
// connexion. `chargerMedicaments()` est mémoïsé, donc un seul import réseau.

let medicaments = null;

export async function chargerMedicaments() {
  if (!medicaments) {
    const module = await import("./medicaments.json");
    medicaments = module.default;
  }
  return medicaments;
}
