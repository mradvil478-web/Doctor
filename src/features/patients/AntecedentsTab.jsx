import { useEffect, useMemo, useState } from "react";
import {
  Baby,
  Briefcase,
  Calendar,
  CircleCheck,
  Coffee,
  FlaskConical,
  Info,
  Plus,
  Scissors,
  ShieldAlert,
  Stethoscope,
  Syringe,
  Users,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { AllergieFormModal } from "./AllergieFormModal.jsx";
import { AntecedentFormModal } from "./AntecedentFormModal.jsx";
import { SEVERITES_ALLERGIE } from "../../utils/severitesAllergie.js";
import { formatDate } from "../../utils/patientDisplay.js";

/**
 * Onglet « Antécédents » (antécédents et allergies) du dossier patient.
 *
 * Principe de conception : ce n'est pas un journal, c'est un écran de sécurité.
 * Les allergies passent avant l'histoire médicale, les éléments critiques
 * remontent dans un bandeau rouge avant toute lecture, les catégories vides
 * disparaissent, et un écran vide dit explicitement « aucune allergie connue »
 * (l'absence d'information est elle-même une information clinique).
 */

const SECTIONS = [
  {
    type: "medical",
    label: "Antécédents médicaux",
    icon: Stethoscope,
    aide: "Maladies et suivis en cours ou passés",
  },
  {
    type: "chirurgical",
    label: "Antécédents chirurgicaux",
    icon: Scissors,
    aide: "Interventions subies",
  },
  {
    type: "obstetrical",
    label: "Antécédents obstétricaux",
    icon: Baby,
    aide: "Grossesses, accouchements",
  },
  {
    type: "familial",
    label: "Antécédents familiaux",
    icon: Users,
    aide: "Terrain héréditaire",
  },
  {
    type: "habitudes",
    label: "Habitudes de vie",
    icon: Coffee,
    aide: "Tabac, alcool, activité physique",
  },
  {
    type: "vaccination",
    label: "Vaccinations",
    icon: Syringe,
    aide: "Vaccins reçus et rappels",
  },
  {
    type: "professionnel",
    label: "Risques professionnels",
    icon: Briefcase,
    aide: "Expositions liées au métier",
  },
  {
    type: "toxicologique",
    label: "Toxiques",
    icon: FlaskConical,
    aide: "Expositions et addictions",
  },
];

const LIBELLES_STATUT = {
  actif: { label: "Actif", color: "var(--color-text-secondary)" },
  en_surveillance: { label: "Surveillance", color: "var(--color-warn)" },
  resolu: { label: "Résolu", color: "var(--color-text-muted)" },
};

/** L'API des allergies parle en « anaphylaxie / sévère », l'UI en 4 niveaux. */
const SEVERITE_ALLERGIE_UI = {
  anaphylaxie: "critique",
  severe: "eleve",
  moderee: "modere",
  legere: "faible",
};

const ETIQUETTES_REACTION = {
  anaphylaxie: "Anaphylaxie",
  respiratoire: "Réaction respiratoire",
  cutanee: "Réaction cutanée",
  digestive: "Réaction digestive",
  systemique: "Réaction systémique",
};

const SEUIL_ALERTE_ALLERGIE = ["anaphylaxie", "severe"];

const carteBase = {
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-white)",
  padding: "var(--spacing-3)",
};

const puceIcone = (fond, couleur) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 22,
  height: 22,
  borderRadius: "var(--radius-md)",
  background: fond,
  color: couleur,
  flexShrink: 0,
});

const styleBoutonAjout = {
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--spacing-2)",
  minHeight: "var(--btn-h-lg)",
  padding: "0 var(--spacing-3)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-white)",
  fontFamily: "inherit",
  fontSize: "var(--text-base)",
  fontWeight: 700,
  letterSpacing: "var(--tracking-tight)",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

/**
 * Actions de saisie du dossier. Un seul niveau de proéminence : deux boutons
 * de même forme, l'allergie étant signalée par son liseré rouge — c'est elle
 * qui porte le risque iatrogène, pas l'antécédent.
 */
const BoutonsAjout = ({
  canAjouterAllergie,
  canAjouterAntecedent,
  onAllergie,
  onAntecedent,
  isMobile = false,
  align = "flex-end",
}) => {
  if (!canAjouterAllergie && !canAjouterAntecedent) {
    return null;
  }
  const largeur = isMobile ? "1 1 100%" : "0 0 auto";
  return (
    <div
      role="group"
      aria-label="Ajouter au dossier clinique"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "var(--spacing-2)",
        justifyContent: isMobile ? "stretch" : align,
      }}
    >
      {canAjouterAllergie && (
        <button
          type="button"
          onClick={onAllergie}
          className="dossier-action-ajout"
          style={{
            ...styleBoutonAjout,
            flex: largeur,
            justifyContent: isMobile ? "center" : "flex-start",
            border: "1.5px solid var(--color-danger-border)",
            color: "var(--color-danger)",
          }}
        >
          <span aria-hidden="true" style={puceIcone("var(--color-danger-bg)", "var(--color-danger)")}>
            <ShieldAlert size={14} />
          </span>
          Ajouter une allergie
        </button>
      )}
      {canAjouterAntecedent && (
        <button
          type="button"
          onClick={onAntecedent}
          className="dossier-action-ajout"
          style={{
            ...styleBoutonAjout,
            flex: largeur,
            justifyContent: isMobile ? "center" : "flex-start",
            border: "1.5px solid var(--color-border)",
            color: "var(--color-text)",
          }}
        >
          <span aria-hidden="true" style={puceIcone("var(--color-primary-light)", "var(--color-primary)")}>
            <Plus size={14} />
          </span>
          Ajouter un antécédent
        </button>
      )}
    </div>
  );
};

const BadgeGravite = ({ gravite, label }) => {
  const item = SEVERITES_ALLERGIE[gravite] ?? SEVERITES_ALLERGIE.faible;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "0 7px",
        borderRadius: "var(--radius-full)",
        border: `1px solid ${item.border}`,
        background: item.bg,
        color: item.color,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1.7,
        whiteSpace: "nowrap",
      }}
    >
      {label ?? item.label}
    </span>
  );
};

const CarteAllergie = ({ allergie }) => {
  const gravite = SEVERITE_ALLERGIE_UI[allergie.severite] ?? "modere";
  const couleur = SEVERITES_ALLERGIE[gravite];
  const active = allergie.active !== false;
  const reaction =
    ETIQUETTES_REACTION[String(allergie.type_reaction ?? "")] ??
    allergie.type_reaction ??
    "réaction non précisée";
  return (
    <div
      style={{
        ...carteBase,
        borderLeft: `3px solid ${couleur.color}`,
        opacity: active ? 1 : 0.72,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--spacing-2)",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: "var(--text-md)",
              fontWeight: 600,
              color: "var(--color-text)",
            }}
          >
            {allergie.dci ?? "Allergène non précisé"}
          </div>
          {allergie.classe_therapeutique && (
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
              }}
            >
              {allergie.classe_therapeutique}
            </div>
          )}
        </div>
        <BadgeGravite gravite={gravite} />
      </div>
      <div
        style={{
          marginTop: 6,
          fontSize: "var(--text-sm)",
          color: "var(--color-text-secondary)",
          lineHeight: "var(--leading-normal)",
        }}
      >
        {reaction}
        {allergie.date_decouverte
          ? ` · constatée le ${formatDate(allergie.date_decouverte)}`
          : ""}
      </div>
      <div
        style={{
          marginTop: 6,
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          alignItems: "center",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-muted)",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontWeight: 700,
            color: active ? "var(--color-danger)" : "var(--color-text-muted)",
          }}
        >
          {active ? "Active" : "Inactive"}
        </span>
        {allergie.certitude === "suspectee" && <span>· à confirmer</span>}
        {allergie.certitude === "refutee" && <span>· réfutée</span>}
        {allergie.confirmee_par === "test" && <span>· confirmée par test</span>}
      </div>
      {allergie.commentaire && (
        <p
          style={{
            marginTop: 6,
            fontSize: "var(--text-xs)",
            color: "var(--color-text-muted)",
            lineHeight: "var(--leading-normal)",
          }}
        >
          {allergie.commentaire}
        </p>
      )}
    </div>
  );
};

const CarteAntecedent = ({ antecedent }) => {
  const gravite = antecedent.niveau_gravite ?? "modere";
  const couleur = SEVERITES_ALLERGIE[gravite] ?? SEVERITES_ALLERGIE.faible;
  const statut =
    LIBELLES_STATUT[antecedent.statut] ?? LIBELLES_STATUT.actif;
  const periode = antecedent.date_fin
    ? `${formatDate(antecedent.date_debut)} → ${formatDate(antecedent.date_fin)}`
    : antecedent.date_debut
      ? `Depuis le ${formatDate(antecedent.date_debut)}`
      : null;
  return (
    <div
      style={{
        ...carteBase,
        borderLeft: `3px solid ${couleur.color}`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--spacing-2)",
        }}
      >
        <div
          style={{
            fontSize: "var(--text-md)",
            fontWeight: 600,
            color: "var(--color-text)",
            minWidth: 0,
          }}
        >
          {antecedent.titre ?? "—"}
        </div>
        {gravite === "critique" || gravite === "eleve" ? (
          <BadgeGravite gravite={gravite} />
        ) : (
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: statut.color,
              whiteSpace: "nowrap",
            }}
          >
            {statut.label}
          </span>
        )}
      </div>
      {antecedent.description && (
        <div
          style={{
            marginTop: 4,
            fontSize: "var(--text-sm)",
            color: "var(--color-text-secondary)",
            lineHeight: "var(--leading-normal)",
          }}
        >
          {antecedent.description}
        </div>
      )}
      <div
        style={{
          marginTop: 6,
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          alignItems: "center",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-muted)",
        }}
      >
        {periode && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Calendar size={11} />
            {periode}
          </span>
        )}
        <span style={{ fontWeight: 700, color: statut.color }}>
          · {statut.label}
        </span>
        {(gravite === "critique" || gravite === "eleve") && (
          <span>· {SEVERITES_ALLERGIE[gravite].label}</span>
        )}
      </div>
    </div>
  );
};

const EnTeteSection = ({ section, nombre }) => {
  const Icone = section.icon;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-2)",
        marginBottom: "var(--spacing-2)",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 26,
          height: 26,
          borderRadius: "var(--radius-full)",
          background: "var(--color-surface)",
          border: "1px solid var(--color-border-subtle)",
          color: "var(--color-text-secondary)",
          flexShrink: 0,
        }}
      >
        <Icone size={13} />
      </span>
      <div style={{ minWidth: 0 }}>
        <h3
          style={{
            margin: 0,
            fontSize: "var(--text-md)",
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          {section.label}
          <span
            style={{
              marginLeft: 6,
              fontSize: "var(--text-xs)",
              fontWeight: 700,
              color: "var(--color-text-muted)",
            }}
          >
            {nombre}
          </span>
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: "var(--text-xs)",
            color: "var(--color-text-muted)",
          }}
        >
          {section.aide}
        </p>
      </div>
    </div>
  );
};

export const AntecedentsTab = ({
  antecedents = [],
  allergies = [],
  chargement = false,
  canVoirAntecedents = true,
  canVoirAllergies = true,
  isMobile = false,
  patientId = null,
  nomPatient = "",
  canGererAntecedents = false,
  canGererAllergies = false,
  onCree,
}) => {
  const [filtre, setFiltre] = useState(null);
  const [modale, setModale] = useState(null);

  // Le filtre appartient au dossier affiché : il ne doit pas survivre au
  // passage à un autre patient.
  useEffect(() => {
    setFiltre(null);
  }, [patientId]);

  const allergiesActives = useMemo(
    () => allergies.filter((allergie) => allergie.active !== false),
    [allergies],
  );
  const allergiesCritiques = useMemo(
    () =>
      allergiesActives.filter((allergie) =>
        SEUIL_ALERTE_ALLERGIE.includes(String(allergie.severite ?? "")),
      ),
    [allergiesActives],
  );

  const groupes = useMemo(
    () =>
      SECTIONS.map((section) => ({
        section,
        items: antecedents
          .filter((antecedent) => antecedent.type_antecedent === section.type)
          .sort((a, b) => {
            const rang = { critique: 0, eleve: 1, modere: 2, faible: 3 };
            return (
              (rang[a.niveau_gravite] ?? 2) - (rang[b.niveau_gravite] ?? 2) ||
              String(b.date_debut ?? "").localeCompare(
                String(a.date_debut ?? ""),
              )
            );
          }),
      })).filter((groupe) => groupe.items.length > 0),
    [antecedents],
  );

  const categories = useMemo(() => {
    const liste = [];
    if (canVoirAllergies && allergies.length > 0) {
      liste.push({
        id: "allergies",
        label: "Allergies",
        nombre: allergiesActives.length,
      });
    }
    for (const groupe of groupes) {
      liste.push({
        id: groupe.section.type,
        label: groupe.section.label,
        nombre: groupe.items.length,
      });
    }
    return liste;
  }, [allergies.length, allergiesActives.length, canVoirAllergies, groupes]);

  const total = allergies.length + antecedents.length;
  const rienAVoir = !canVoirAntecedents && !canVoirAllergies;
  const peutAjouterAllergie = canVoirAllergies && canGererAllergies;
  const peutAjouterAntecedent = canVoirAntecedents && canGererAntecedents;

  const actionsAjout = (align) => (
    <BoutonsAjout
      canAjouterAllergie={peutAjouterAllergie}
      canAjouterAntecedent={peutAjouterAntecedent}
      onAllergie={() => setModale("allergie")}
      onAntecedent={() => setModale("antecedent")}
      isMobile={isMobile}
      align={align}
    />
  );

  const modales = (
    <>
      <AllergieFormModal
        isOpen={modale === "allergie"}
        onClose={() => setModale(null)}
        onSaved={onCree}
        isMobile={isMobile}
        patientId={patientId}
        nomPatient={nomPatient}
      />
      <AntecedentFormModal
        isOpen={modale === "antecedent"}
        onClose={() => setModale(null)}
        onSaved={onCree}
        isMobile={isMobile}
        patientId={patientId}
        nomPatient={nomPatient}
        onBasculerVersAllergie={
          peutAjouterAllergie ? () => setModale("allergie") : undefined
        }
      />
    </>
  );

  if (rienAVoir) {
    return (
      <EmptyState
        icon={<ShieldAlert size={24} />}
        title="Accès restreint"
        body="Votre profil ne permet pas de consulter les antécédents ni les allergies de ce patient."
        size="sm"
      />
    );
  }

  if (chargement && total === 0) {
    return (
      <p
        style={{
          fontSize: "var(--text-base)",
          color: "var(--color-text-muted)",
        }}
      >
        Chargement des antécédents…
      </p>
    );
  }

  if (total === 0) {
    return (
      <>
        <EmptyState
          icon={<Stethoscope size={24} />}
          title="Dossier clinique vide"
          body="Aucun antécédent ni allergie n'est enregistré pour ce patient. Déclarez ici la première allergie ou le premier antécédent."
          size="sm"
        />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            paddingBottom: "var(--spacing-3)",
          }}
        >
          {actionsAjout("center")}
        </div>
        {modales}
      </>
    );
  }

  const afficherAllergies =
    canVoirAllergies &&
    (filtre === null || filtre === "allergies") &&
    allergies.length > 0;
  const groupesAffiches = canVoirAntecedents
    ? groupes.filter(
        (groupe) => filtre === null || groupe.section.type === filtre,
      )
    : [];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: isMobile ? "var(--spacing-4)" : "var(--spacing-5)",
      }}
    >
      {allergiesCritiques.length > 0 && (
        <div
          role="alert"
          style={{
            display: "flex",
            gap: "var(--spacing-3)",
            padding: "var(--spacing-3)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-danger-border)",
            background: "var(--color-danger-bg)",
          }}
        >
          <ShieldAlert
            size={18}
            style={{ color: "var(--color-danger)", flexShrink: 0, marginTop: 1 }}
          />
          <div>
            <p
              style={{
                margin: 0,
                fontSize: "var(--text-md)",
                fontWeight: 700,
                color: "var(--color-danger)",
              }}
            >
              {allergiesCritiques.length > 1
                ? "Allergies sévères à vérifier avant toute prescription"
                : "Allergie sévère à vérifier avant toute prescription"}
            </p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "var(--text-sm)",
                color: "var(--color-text-secondary)",
                lineHeight: "var(--leading-normal)",
              }}
            >
              {allergiesCritiques
                .map(
                  (allergie) =>
                    `${allergie.dci ?? "allergène"} (${ETIQUETTES_REACTION[String(allergie.type_reaction ?? "")] ?? "réaction"})`,
                )
                .join(" · ")}
            </p>
          </div>
        </div>
      )}

      {actionsAjout()}

      {categories.length > 1 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 6,
            alignItems: "center",
          }}
        >
          <button
            type="button"
            aria-pressed={filtre === null}
            onClick={() => setFiltre(null)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 10px",
              borderRadius: "var(--radius-full)",
              border: "1px solid var(--color-border)",
              background:
                filtre === null ? "var(--color-primary)" : "var(--color-white)",
              color:
                filtre === null ? "var(--color-white)" : "var(--color-text-secondary)",
              fontSize: 12,
              fontWeight: 700,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            Tout
            <span style={{ opacity: 0.75 }}>{total}</span>
          </button>
          {categories.map((categorie) => {
            const actif = filtre === categorie.id;
            return (
              <button
                key={categorie.id}
                type="button"
                aria-pressed={actif}
                onClick={() => setFiltre(actif ? null : categorie.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "3px 10px",
                  borderRadius: "var(--radius-full)",
                  border: `1px solid ${actif ? "var(--color-primary)" : "var(--color-border)"}`,
                  background: actif ? "var(--color-primary)" : "var(--color-white)",
                  color: actif
                    ? "var(--color-white)"
                    : "var(--color-text-secondary)",
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                {categorie.label}
                <span style={{ opacity: 0.75 }}>{categorie.nombre}</span>
              </button>
            );
          })}
        </div>
      )}

      {afficherAllergies && (
        <section>
          <EnTeteSection
            section={{
              label: "Allergies",
              icon: ShieldAlert,
              aide: "À contrôler avant chaque prescription",
            }}
            nombre={allergies.length}
          />
          <div
            style={{
              display: "grid",
              gap: "var(--spacing-2)",
              gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
            }}
          >
            {allergies.map((allergie) => (
              <CarteAllergie
                key={allergie.allergie_id ?? allergie.dci}
                allergie={allergie}
              />
            ))}
          </div>
        </section>
      )}

      {canVoirAllergies &&
        filtre !== "allergies" &&
        allergies.length === 0 &&
        filtre === null && (
          <section>
            <EnTeteSection
              section={{
                label: "Allergies",
                icon: ShieldAlert,
                aide: "À contrôler avant chaque prescription",
              }}
              nombre={0}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                padding: "var(--spacing-3)",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--color-success-border)",
                background: "var(--color-success-bg)",
                color: "var(--color-success-dark)",
                fontSize: "var(--text-sm)",
                fontWeight: 600,
              }}
            >
              <CircleCheck size={15} />
              <span style={{ flex: "1 1 auto" }}>
                Aucune allergie connue à ce jour.
              </span>
              {peutAjouterAllergie && (
                <button
                  type="button"
                  onClick={() => setModale("allergie")}
                  className="dossier-action-lien"
                  style={{
                    border: "1px solid var(--color-success-border)",
                    background: "var(--color-white)",
                    borderRadius: "var(--radius-md)",
                    minHeight: 30,
                    padding: "0 var(--spacing-2)",
                    fontFamily: "inherit",
                    fontSize: "var(--text-xs)",
                    fontWeight: 700,
                    color: "var(--color-success-dark)",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  Documenter une allergie
                </button>
              )}
            </div>
          </section>
        )}

      {canVoirAntecedents &&
        groupesAffiches.map(({ section, items }) => (
          <section key={section.type}>
            <EnTeteSection section={section} nombre={items.length} />
            <div
              style={{
                display: "grid",
                gap: "var(--spacing-2)",
                gridTemplateColumns: isMobile
                  ? "1fr"
                  : "repeat(2, minmax(0, 1fr))",
              }}
            >
              {items.map((antecedent) => (
                <CarteAntecedent
                  key={antecedent.antecedent_id}
                  antecedent={antecedent}
                />
              ))}
            </div>
          </section>
        ))}

      {!canVoirAntecedents && canVoirAllergies && (
        <p
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            margin: 0,
            fontSize: "var(--text-xs)",
            color: "var(--color-text-muted)",
          }}
        >
          <Info size={13} />
          Les antécédents médicaux ne sont pas accessibles avec votre profil.
        </p>
      )}

      {modales}
    </div>
  );
};

export default AntecedentsTab;
