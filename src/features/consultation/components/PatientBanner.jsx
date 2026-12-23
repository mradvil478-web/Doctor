import { Baby, ClipboardList, TriangleAlert } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.jsx";
import { Badge, GroupeSanguinBadge, StatutBadge } from "./Badges.jsx";
import { borderStyle, estMineur } from "../consultationUtils.js";
import { TRANCHES_AGE, formatAge, getTrancheAge } from "../../../utils/age.js";
import { SEVERITES_ALLERGIE } from "../../../utils/severitesAllergie.js";

export const PatientBanner = ({
  p: patient,
  antecedents,
  allergies,
  loadingAntecedents,
}) => {
  const alt = `${patient.nom} ${patient.prenom}`;
  const resultat = formatAge(patient.date_naissance);
  const item = TRANCHES_AGE[getTrancheAge(patient.date_naissance)];
  const resultat2 = estMineur(patient.date_naissance);
  const allergies2 = allergies;
  const condition =
    !loadingAntecedents && (antecedents.length > 0 || allergies2.length > 0);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-4)",
        padding: "var(--spacing-4)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "var(--spacing-2)",
          textAlign: "center",
        }}
      >
        <Avatar
          seed={patient.avatar_seed || patient.patient_id}
          size={64}
          bg={patient.sexe === "F" ? "fce7f3" : "dbeafe"}
          alt={alt}
        />
        <div
          style={{
            fontSize: 17,
            fontWeight: 800,
            color: "var(--color-text)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "var(--spacing-2)",
          }}
        >
          {patient.nom} {patient.prenom}{" "}
          {resultat2 && (
            <Baby
              size={14}
              style={{
                color: "var(--color-warn)",
              }}
            />
          )}
        </div>
        <div
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {patient.numero_dossier}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--spacing-2)",
          justifyContent: "center",
        }}
      >
        <StatutBadge statut={patient.statut} />
        <GroupeSanguinBadge
          groupe={patient.groupe_sanguin}
          rhesus={patient.rhesus}
        />
        <Badge color={item.color} bg={item.bg} border={item.border}>
          {patient.sexe === "F" ? "Femme" : "Homme"}
          {" · "}
          {resultat}
          {item.label ? ` · ${item.label}` : ""}
        </Badge>
      </div>
      {condition && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-2)",
          }}
        >
          {allergies2.map((allergie) => {
            const condition =
              allergie.active &&
              (allergie.severite === "anaphylaxie" ||
                allergie.severite === "severe");
            return (
              <div
                key={allergie.allergie_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "var(--spacing-2)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "var(--text-sm)",
                  fontWeight: 700,
                  ...borderStyle(
                    allergie.active
                      ? condition
                        ? "var(--color-danger-border)"
                        : "var(--color-warn-border)"
                      : "var(--color-border-subtle)",
                  ),
                  background: allergie.active
                    ? condition
                      ? "var(--color-danger-bg)"
                      : "var(--color-warn-bg)"
                    : "var(--color-surface)",
                  color: allergie.active
                    ? condition
                      ? "var(--color-danger)"
                      : "var(--color-warn)"
                    : "var(--color-text-muted)",
                }}
              >
                <TriangleAlert
                  size={13}
                  style={{
                    flexShrink: 0,
                  }}
                />
                <span>
                  {allergie.dci || allergie.classe_therapeutique || "Allergie"}
                  {!allergie.active && (
                    <span
                      style={{
                        fontWeight: 500,
                      }}
                    >
                      {" · inactive"}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
          {antecedents.map((antecedent) => {
            const item = SEVERITES_ALLERGIE[antecedent.niveau_gravite];
            return (
              <div
                key={antecedent.antecedent_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "var(--spacing-2)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "var(--text-sm)",
                  fontWeight: 700,
                  ...borderStyle(item.border),
                  background: item.bg,
                  color: item.color,
                }}
              >
                <ClipboardList
                  size={12}
                  style={{
                    flexShrink: 0,
                  }}
                />
                <span>{antecedent.titre}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
