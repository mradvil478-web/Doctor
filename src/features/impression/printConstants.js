export const LIBELLES_DOCUMENTS = {
  ordonnance: "Ordonnance",
  ordonnance_psychotrope: "Ordonnance psychotrope",
  facture: "Facture",
  bilan: "Bilan biologique",
  imagerie: "Imagerie",
  rapport_ecg: "Rapport ECG",
};

const FORMATS_PAPIER = {
  A4: {
    width: 210,
    height: 297,
  },
  A5: {
    width: 148,
    height: 210,
  },
};

export function getDimensionsPapier(valeur) {
  return valeur === "A4" || valeur === "A5"
    ? FORMATS_PAPIER[valeur]
    : {
        width: FORMATS_PAPIER.A5.width,
        height: null,
      };
}
