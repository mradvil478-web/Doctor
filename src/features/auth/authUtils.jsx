import { useEffect, useState } from "react";
import { Shield, Stethoscope, UserCheck } from "lucide-react";
import { HEALTH_BASE_URL, HEALTH_TIMEOUT_MS } from "./authConstants.js";

export function useLoginIsMobile(valeur = 768) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < valeur : false,
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < valeur);
    window.addEventListener("resize", onResize, {
      passive: true,
    });
    return () => window.removeEventListener("resize", onResize);
  }, [valeur]);
  return isMobile;
}

export function getUserAgent() {
  return typeof navigator === "undefined"
    ? "unknown"
    : navigator.userAgent.substring(0, 200);
}

export async function checkServerHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const response = await fetch(`${HEALTH_BASE_URL}/health`, {
      signal: controller.signal,
      cache: "no-store",
    });
    let corps;
    try {
      corps = await response.json();
    } catch {
      return {
        status: "unreachable",
      };
    }
    const database = corps.data?.components?.database ?? true;
    const version = corps.data?.version;
    return !response.ok || corps.data?.status === "degraded"
      ? {
          status: "degraded",
          version,
          dbOk: false,
        }
      : {
          status: "ok",
          version,
          dbOk: database,
        };
  } catch {
    return {
      status: "unreachable",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function describeCompte(utilisateur) {
  let role = "assistant";
  let detail = "";
  if (utilisateur.medecin_id) {
    role = utilisateur.est_proprietaire ? "proprietaire" : "medecin";
    if (utilisateur.est_proprietaire) {
      detail = `⭐ Propriétaire · ${utilisateur.nom_specialite ?? "Médecin Généraliste"}`;
    } else {
      const elementsFiltres = [
        utilisateur.titre,
        utilisateur.nom_specialite,
      ].filter(Boolean);
      detail = elementsFiltres.length ? elementsFiltres.join(" · ") : "Médecin";
    }
  } else {
    if (utilisateur.assistant_id && utilisateur.poste) {
      detail =
        utilisateur.poste.charAt(0).toUpperCase() + utilisateur.poste.slice(1);
    }
  }
  return {
    utilisateur_id: utilisateur.utilisateur_id,
    email: utilisateur.email,
    prenom: utilisateur.prenom,
    nom: utilisateur.nom,
    role,
    detail,
    label: `${utilisateur.prenom} ${utilisateur.nom}`,
    raw: utilisateur,
  };
}

export function groupComptesByRole(valeur) {
  return [
    {
      label: "Propriétaire",
      color: "var(--color-purple)",
      icon: <Shield size={11} aria-hidden="true" />,
      comptes: valeur.filter((item) => item.role === "proprietaire"),
    },
    {
      label: "Médecins",
      color: "var(--color-primary)",
      icon: <Stethoscope size={11} aria-hidden="true" />,
      comptes: valeur.filter((item) => item.role === "medecin"),
    },
    {
      label: "Assistants",
      color: "var(--color-success)",
      icon: <UserCheck size={11} aria-hidden="true" />,
      comptes: valeur.filter((item) => item.role === "assistant"),
    },
  ].filter((item) => item.comptes.length > 0);
}
