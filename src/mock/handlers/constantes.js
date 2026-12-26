import { interpretConstantes } from "../../utils/vitals.js";
import { constantes } from "../consultationsDb.js";
import { db } from "../db.js";
import { fail, ok } from "../core.js";
import { parPatient } from "./antecedents.js";
import { repondreConstantes, toConstantesApi } from "./facturationDb.js";
import { get, post } from "../router.js";

get("/api/v1/constantes", (req) => {
  const patientId = req.url.searchParams.get("patient_id");
  let constantes2 = constantes;
  if (patientId) {
    constantes2 = parPatient(constantes2, patientId);
  }
  return repondreConstantes(constantes2);
});

post("/api/v1/constantes", (req) => {
  const body = req.body ?? {};
  return body.patient_id
    ? ok(toConstantesApi(body, req.authUserId), {}, 201)
    : fail(400, "VALIDATION_ERROR", "Le patient est requis.");
});

get("/api/v1/constantes/patient/:id", (req) =>
  repondreConstantes(parPatient(constantes, req.params[0])),
);

get("/api/v1/constantes/consultation/:id", (req) =>
  repondreConstantes(
    constantes.filter(
      (constante) => constante.consultation_id === req.params[0],
    ),
  ),
);

get("/api/v1/constantes/stats/:id", (req) => {
  const resultat = parPatient(constantes, req.params[0])
    .slice()
    .sort((a, b) => String(a.date_mesure).localeCompare(String(b.date_mesure)));
  const derniereTemperature = (valeur) => {
    for (let index = resultat.length - 1; index >= 0; index--) {
      const resultat2 = valeur(resultat[index]);
      if (resultat2 != null) {
        return resultat2;
      }
    }
    return null;
  };
  const derniereTension = derniereTemperature((valeur) =>
    valeur.pas_mmhg != null && valeur.pad_mmhg != null
      ? {
          pas: valeur.pas_mmhg,
          pad: valeur.pad_mmhg,
          date: valeur.date_mesure,
        }
      : null,
  );
  const resultatFiltresMappes = resultat
    .filter((item) => item.poids_kg != null)
    .map((item) => ({
      v: item.poids_kg,
      d: item.date_mesure,
    }));
  return ok({
    derniere_tension: derniereTension,
    derniere_temperature: derniereTemperature((valeur) =>
      valeur.temperature_c != null
        ? {
            valeur: valeur.temperature_c,
            date: valeur.date_mesure,
          }
        : null,
    ),
    dernier_poids: resultatFiltresMappes.length
      ? {
          valeur: resultatFiltresMappes[resultatFiltresMappes.length - 1].v,
          date: resultatFiltresMappes[resultatFiltresMappes.length - 1].d,
        }
      : null,
    derniere_spo2: derniereTemperature((valeur) =>
      valeur.spo2_pct != null
        ? {
            valeur: valeur.spo2_pct,
            date: valeur.date_mesure,
          }
        : null,
    ),
    // Interprétation SmartClinic (bandes adultes) de la dernière mesure,
    // uniquement si le patient est adulte à la date de mesure (sinon
    // referenceAvailable=false et niveaux "none", jamais "normal" déduit).
    derniere_interpretation: (() => {
      const derniere = resultat[resultat.length - 1] ?? null;
      if (!derniere) return null;
      const naissance = db.patients.find(
        (p) => p.patient_id === req.params[0],
      )?.date_naissance;
      const mesure = String(derniere.date_mesure ?? "").slice(0, 10);
      const ms18 = naissance
        ? new Date(`${naissance}T00:00:00`).getTime() + 18 * 365.25 * 86400000
        : null;
      const adulte =
        ms18 != null &&
        !Number.isNaN(ms18) &&
        new Date(`${mesure}T00:00:00`).getTime() >= ms18;
      const interp = interpretConstantes(derniere, adulte);
      return {
        date_mesure: derniere.date_mesure,
        reference_adulte: adulte,
        reference_available: interp.referenceAvailable,
        imc: interp.imc,
        worst: interp.worst,
        out: interp.out,
        readings: interp.readings,
      };
    })(),
    evolution_poids_30j:
      resultatFiltresMappes.length >= 2
        ? {
            debut: resultatFiltresMappes[0].v,
            fin: resultatFiltresMappes[resultatFiltresMappes.length - 1].v,
            delta: +(
              resultatFiltresMappes[resultatFiltresMappes.length - 1].v -
              resultatFiltresMappes[0].v
            ).toFixed(1),
          }
        : null,
  });
});
