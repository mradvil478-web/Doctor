import { mockChirurgies } from "../data/mock/chirurgies.js";
import { decalerDateHeure } from "./core.js";

/**
 * Interventions chirurgicales servies par l'API simulée : mêmes lignes que les
 * données de démonstration, avec les dates ramenées autour d'aujourd'hui comme
 * pour l'agenda et la facturation.
 */
export const chirurgies = mockChirurgies.map((chirurgie) => ({
  ...chirurgie,
  date_intervention:
    decalerDateHeure(chirurgie.date_intervention) ?? chirurgie.date_intervention,
  date_creation:
    decalerDateHeure(chirurgie.date_creation) ?? chirurgie.date_creation,
}));
