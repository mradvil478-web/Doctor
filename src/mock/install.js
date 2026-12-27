import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import { App } from "../App.jsx";
import {
  mockAppareils,
  mockImportsAppareils,
  mockMaintenances,
} from "../data/mock/appareils.js";
import { mockDocuments, mockJournalAudit } from "../data/mock/audit.js";
import { mockSuivisPonderaux } from "../data/mock/consultations.js";
import {
  mockDeclarations,
  mockExportsDossiers,
} from "../data/mock/documents.js";
import { mockImageries } from "../data/mock/examens.js";
import {
  mockAcomptes,
  mockActes,
  mockDepenses,
  mockFactures,
  mockPaiements,
  mockTarifs,
} from "../data/mock/facturation.js";
import {
  mockSpecialites,
  mockVersionsSchema,
} from "../data/mock/specialites.js";
import { fail, lireTokenMock, ok, parseBody } from "./core.js";
import {
  assurerMedicaments,
  prechargerMedicaments,
  utilisateurCourantId,
} from "./db.js";
import { routes } from "./router.js";

// L'ordre compte : la première route qui correspond gagne.
import "./handlers/utilisateurs.js";
import "./handlers/patients.js";
import "./handlers/antecedents.js";
import "./handlers/declarations.js";
import "./handlers/consultations.js";
import "./handlers/facturationDb.js";
import "./handlers/constantes.js";
import "./handlers/ordonnances.js";
import "./handlers/agenda.js";
import "./handlers/notifications.js";
import "./handlers/configuration.js";
import "./handlers/medicaments.js";
import "./handlers/facturation.js";
import "./handlers/bilans.js";
import "./handlers/imageries.js";
import "./handlers/divers.js";

const LISTES_GENERIQUES = [
  [/^\/api\/v1\/actes-medicaux(\/.*)?$/, () => mockActes],
  [/^\/api\/v1\/actes(\/.*)?$/, () => mockActes],
  [/^\/api\/v1\/tarifs(\/.*)?$/, () => mockTarifs],
  [/^\/api\/v1\/factures(\/.*)?$/, () => mockFactures],
  [/^\/api\/v1\/paiements(\/.*)?$/, () => mockPaiements],
  [/^\/api\/v1\/acomptes(\/.*)?$/, () => mockAcomptes],
  [/^\/api\/v1\/depenses(\/.*)?$/, () => mockDepenses],
  [/^\/api\/v1\/documents(\/.*)?$/, () => mockDocuments],
  [/^\/api\/v1\/appareils\/maintenances(\/.*)?$/, () => mockMaintenances],
  [/^\/api\/v1\/appareils\/imports(\/.*)?$/, () => mockImportsAppareils],
  [/^\/api\/v1\/appareils(\/.*)?$/, () => mockAppareils],
  [/^\/api\/v1\/audit(\/.*)?$/, () => mockJournalAudit],
  [/^\/api\/v1\/journal-audit(\/.*)?$/, () => mockJournalAudit],
  [/^\/api\/v1\/exports-dossiers(\/.*)?$/, () => mockExportsDossiers],
  [/^\/api\/v1\/suivis-ponderaux(\/.*)?$/, () => mockSuivisPonderaux],
  [/^\/api\/v1\/imageries(\/.*)?$/, () => mockImageries],
  [/^\/api\/v1\/declarations(\/.*)?$/, () => mockDeclarations],
  [/^\/api\/v1\/versions-schema(\/.*)?$/, () => mockVersionsSchema],
  [/^\/api\/v1\/specialites(\/.*)?$/, () => mockSpecialites],
  [/^\/api\/v1\/ecg-types(\/.*)?$/, () => []],
  [/^\/api\/v1\/licences(\/.*)?$/, () => []],
];

const ROUTES_PAGINEES = [
  /^\/api\/v1\/(consultations|constantes|bilans|rappels|attente|caisse|facturation)/,
];

// Routes qui n'ont pas besoin du référentiel des médicaments : la connexion
// et la sonde de santé doivent répondre sans attendre ses ~6 Mo.
const ROUTES_SANS_REFERENTIEL = /^(\/health|\/api\/v1\/auth\/)/;

async function handleRequest(url, req) {
  const method = (req?.method ?? "GET").toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  if (!ROUTES_SANS_REFERENTIEL.test(pathname)) {
    await assurerMedicaments();
  }
  const body = await parseBody(req);
  const authorization =
    new Headers(req?.headers ?? {}).get("Authorization") ?? "";
  const tokenMock =
    lireTokenMock(authorization.replace(/^Bearer\s+/i, "")) ??
    utilisateurCourantId;
  const req2 = {
    method,
    path: pathname,
    url,
    body,
    params: [],
    authUserId: tokenMock,
  };
  for (const route of routes) {
    if (route.method !== method) {
      continue;
    }
    const match = pathname.match(route.pattern);
    if (match) {
      req2.params = match.slice(1).map((item) => decodeURIComponent(item));
      try {
        return await route.handler(req2);
      } catch (error) {
        console.error("[MockAPI] handler error", method, pathname, error);
        return fail(500, "MOCK_ERROR", `Erreur du mock: ${String(error)}`);
      }
    }
  }
  if (method === "GET") {
    for (const [cle, valeur] of LISTES_GENERIQUES) {
      if (cle.test(pathname)) {
        try {
          return ok(valeur());
        } catch (error) {
          console.error("[MockAPI] list error", pathname, error);
          return ok([]);
        }
      }
    }
  }
  if (method === "POST") {
    return ok({
      ...body,
      id: body?.id ?? `${pathname.split("/").pop()}-${Date.now()}`,
    });
  }
  if (method === "PUT" || method === "PATCH") {
    return ok(body ?? {});
  }
  if (method === "DELETE") {
    return ok(null);
  }
  console.warn(
    `[MockAPI] ⚠️ Route non couverte: ${method} ${pathname} → réponse vide`,
  );
  const condition =
    ROUTES_PAGINEES.some((item) => item.test(pathname)) ||
    url.searchParams.has("page") ||
    url.searchParams.has("limit") ||
    url.searchParams.has("q");
  return ok(
    condition
      ? {
          rows: [],
          total: 0,
        }
      : [],
  );
}

const nativeFetch = globalThis.fetch.bind(globalThis);

function matchApiUrl(valeur) {
  let adresse;
  if (typeof valeur == "string") {
    adresse = valeur;
  } else {
    if (valeur instanceof URL) {
      adresse = valeur.href;
    } else {
      adresse = valeur.url;
    }
  }
  try {
    const url = new URL(adresse, window.location.href);
    if (/\/(api\/v1\/|health$)/.test(url.pathname)) {
      return url;
    }
  } catch {}
  return null;
}

export function installMockApi() {
  if (!globalThis.__mockApiInstalled) {
    globalThis.__mockApiInstalled = true;
    globalThis.fetch = async (valeur, init) => {
      const url = matchApiUrl(valeur);
      if (!url) {
        return nativeFetch(valeur, init);
      }
      let init2 = init;
      if (
        typeof Request !== "undefined" &&
        valeur instanceof Request &&
        init === undefined
      ) {
        init2 = {
          method: valeur.method,
          headers: valeur.headers,
          body: undefined,
        };
        try {
          const corps = await valeur.clone().text();
          if (corps) {
            init2.body = corps;
          }
        } catch {}
      }
      await new Promise((resolve) =>
        setTimeout(resolve, 40 + Math.random() * 80),
      );
      return handleRequest(url, init2);
    };
    console.log(
      "[MockAPI] ✅ Mock API installée — les données proviennent de src/data/mock/*",
    );
    // Le référentiel des médicaments (~4,9 Mo) est préchargé en tâche de fond
    // dès l'installation : la connexion s'affiche sans l'attendre, et la
    // première recherche ne paie pas le chargement. Le préchargement vit ici
    // plutôt que dans le point d'entrée pour que celui-ci ne dépende que de
    // `installMockApi` (un export renommé ailleurs ne peut plus casser le boot).
    setTimeout(prechargerMedicaments, 0);
  }
}
