import { Fragment } from "react";
import { calculerAge, formatDateLongue, getTheme } from "./ordonnanceTheme.js";
import { formatDesignation, formatQsp } from "../../utils/prescription.js";

const VerticalRule = ({ color }) => (
  <div
    style={{
      width: "1.6pt",
      background: color,
      flexShrink: 0,
      alignSelf: "stretch",
    }}
  />
);

const InlineSeparator = ({ color }) => (
  <span
    style={{
      color,
      margin: "0 4pt",
      fontWeight: 700,
    }}
  >
    •
  </span>
);

const StrongText = ({ color, children }) => (
  <strong
    style={{
      color,
      fontWeight: 800,
    }}
  >
    {children}
  </strong>
);

const OrdonnanceEntete = ({ medecin, cabinet, colorEnabled }) => {
  const theme = getTheme(colorEnabled);
  const titre = (medecin?.titre ?? "Dr").toUpperCase();
  const nom = (medecin?.nom ?? "").trim().toUpperCase();
  const initialePrenom = (medecin?.prenom ?? "").trim().charAt(0).toUpperCase();
  const texte = `${titre}. ${nom || "MÉDECIN"}${initialePrenom ? `.${initialePrenom}` : ""}`;
  const nomSpecialite = medecin?.nom_specialite || "Médecine générale";
  const numeroOrdre = medecin?.numero_ordre?.trim() || null;
  const description = cabinet?.description?.trim() || "";
  const partiesMappesFiltres = description
    .split("•")
    .map((party) => party.trim())
    .filter(Boolean);
  return (
    <div
      style={{
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12pt",
        }}
      >
        <div
          style={{
            fontSize: "15pt",
            fontWeight: 800,
            color: theme.navy,
            letterSpacing: "0.1pt",
            lineHeight: 1.05,
            whiteSpace: "nowrap",
            maxWidth: "48%",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {texte}
        </div>
        <div
          style={{
            fontSize: "10pt",
            fontWeight: 800,
            color: theme.navy2,
            textTransform: "uppercase",
            letterSpacing: 0,
            textAlign: "right",
            lineHeight: 1.15,
            minWidth: 0,
            whiteSpace: "nowrap",
            flexShrink: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {cabinet?.nom_cabinet ?? "Cabinet médical"}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12pt",
          marginTop: "2pt",
        }}
      >
        <div
          style={{
            fontSize: "10.5pt",
            color: theme.blue,
            lineHeight: 1.2,
            minWidth: 0,
            letterSpacing: "-0.5pt",
          }}
        >
          {nomSpecialite}
        </div>
        {numeroOrdre && (
          <div
            style={{
              border: `0.7pt solid ${theme.blue2}`,
              borderRadius: "7pt",
              padding: "1.5pt 6pt",
              fontSize: "8pt",
              fontWeight: 700,
              color: theme.blue2,
              whiteSpace: "nowrap",
              flexShrink: 0,
              lineHeight: 1.2,
              transform: "scaleX(0.85)",
              transformOrigin: "right center",
            }}
          >
            {"N°d'ordre : "}
            {numeroOrdre}
          </div>
        )}
      </div>
      {description && (
        <div
          style={{
            display: "flex",
            gap: "5pt",
            marginTop: "7pt",
            padding: "2pt 0",
          }}
        >
          <VerticalRule color={theme.bar} />
          <div
            style={{
              fontSize: "8.5pt",
              color: theme.slate,
              lineHeight: 1.4,
              flex: 1,
              minWidth: 0,
              letterSpacing: "-0.5pt",
            }}
          >
            {partiesMappesFiltres.map((party, index) => (
              <Fragment key={index}>
                {index > 0 && <InlineSeparator color={theme.bullet} />}
                {party}
              </Fragment>
            ))}
          </div>
        </div>
      )}
      <div
        style={{
          borderTop: "0.8pt solid #000",
          marginTop: description ? "7pt" : "10pt",
        }}
      />
      <div
        style={{
          borderTop: `0.7pt dashed ${theme.dash}`,
          marginTop: "4pt",
        }}
      />
    </div>
  );
};

const OrdonnancePatient = ({ patient, dateIso, colorEnabled }) => {
  const theme = getTheme(colorEnabled);
  const age = calculerAge(patient.date_naissance, dateIso);
  const libelleSexe =
    patient.sexe === "M" ? "Masculin" : patient.sexe === "F" ? "Féminin" : "—";
  const objet = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: "8pt",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  };
  const objet2 = {
    whiteSpace: "nowrap",
    flexShrink: 0,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  };
  return (
    <div
      style={{
        marginTop: "8pt",
        fontSize: "10pt",
        fontWeight: 700,
        color: "#000",
        flexShrink: 0,
        letterSpacing: "-0.9pt",
      }}
    >
      <div style={objet}>
        <span
          style={{
            ...objet2,
            flexShrink: 1,
          }}
        >
          <StrongText color="#000">Patient :</StrongText>{" "}
          {patient.nom.toUpperCase()} {patient.prenom}
          {age && (
            <>
              {", "}
              {age}
            </>
          )}
        </span>
        <span style={objet2}>
          <StrongText color="#000">Date :</StrongText>{" "}
          {formatDateLongue(dateIso)}
        </span>
      </div>
      <div
        style={{
          ...objet,
          marginTop: "6pt",
        }}
      >
        <span style={objet2}>
          <StrongText color="#000">Sexe :</StrongText> {libelleSexe}
        </span>
        {patient.adresse && (
          <span
            style={{
              ...objet2,
              flexShrink: 1,
              textAlign: "right",
            }}
          >
            <StrongText color="#000">Adresse :</StrongText> {patient.adresse}
          </span>
        )}
      </div>
      <div
        style={{
          borderTop: `0.7pt dashed ${theme.dash}`,
          marginTop: "9pt",
        }}
      />
    </div>
  );
};

const OrdonnancePied = ({ cabinet, colorEnabled }) => {
  const theme = getTheme(colorEnabled);
  if (!cabinet) {
    return null;
  }
  const texte = [cabinet.adresse, cabinet.ville].filter(Boolean).join(", ");
  const nonNonTexte = !!texte;
  const nonNonTelephone = !!cabinet.telephone;
  const nonNonEmail = !!cabinet.email;
  return (
    <div
      style={{
        marginTop: "auto",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "5pt",
          alignItems: "stretch",
        }}
      >
        <VerticalRule color={theme.bar} />
        <div
          style={{
            flex: 1,
            minWidth: 0,
            padding: "2pt 0",
            fontSize: "8.5pt",
            lineHeight: 1.4,
            color: theme.slate,
            letterSpacing: "-0.3pt",
          }}
        >
          {nonNonTexte && (
            <>
              <StrongText color={theme.navy2}>{"Cabinet\xA0:"}</StrongText>{" "}
              {texte}
            </>
          )}
          {nonNonTexte && nonNonTelephone && (
            <InlineSeparator color={theme.bullet} />
          )}
          {nonNonTelephone && (
            <>
              <StrongText color={theme.navy2}>{"Mobile\xA0:"}</StrongText>{" "}
              <span
                style={{
                  whiteSpace: "nowrap",
                }}
              >
                {cabinet.telephone}
              </span>
            </>
          )}
          {nonNonTelephone && nonNonEmail && (
            <InlineSeparator color={theme.bullet} />
          )}
          {nonNonEmail && (
            <>
              <StrongText color={theme.navy2}>{"Email\xA0:"}</StrongText>{" "}
              <span
                style={{
                  whiteSpace: "nowrap",
                }}
              >
                {cabinet.email}
              </span>
            </>
          )}
        </div>
      </div>
      <div
        style={{
          borderTop: "0.8pt solid #000",
          marginTop: "6pt",
        }}
      />
    </div>
  );
};

const OrdonnanceLigne = ({
  numero,
  designation,
  droite,
  posologie,
  colorEnabled,
}) => {
  const theme = getTheme(colorEnabled);
  return (
    <div
      style={{
        breakInside: "avoid",
        pageBreakInside: "avoid",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: "4pt",
          fontSize: "10.5pt",
          fontWeight: 700,
          color: "#000",
          lineHeight: 1.2,
          letterSpacing: "-0.9pt",
        }}
      >
        <span
          style={{
            minWidth: 0,
            flexShrink: 1,
            overflowWrap: "anywhere",
          }}
        >
          {numero}
          {". "}
          {designation}
        </span>
        <span
          style={{
            flex: 1,
            minWidth: "18pt",
            borderBottom: `0.7pt dotted ${theme.dash}`,
            alignSelf: "center",
          }}
        />
        <span
          style={{
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {droite}
        </span>
      </div>
      {posologie && (
        <div
          style={{
            fontSize: "9.5pt",
            color: theme.gray,
            lineHeight: 1.2,
            marginTop: "4pt",
            letterSpacing: "-0.5pt",
            overflowWrap: "anywhere",
          }}
        >
          {posologie}
        </div>
      )}
    </div>
  );
};

const ordonnanceTitreStyle = {
  textAlign: "center",
  fontSize: "14pt",
  fontWeight: 800,
  letterSpacing: "-1.4pt",
  lineHeight: 1.1,
  color: "#000",
  marginTop: "6pt",
  flexShrink: 0,
};

const ordonnanceLignesStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "12pt",
  marginTop: "7pt",
};

const SOUCHES = [
  {
    couleur: "BLANC",
    fond: "#ffffff",
    destinataire: "Exemplaire patient",
  },
  {
    couleur: "JAUNE",
    fond: "#fef9c3",
    destinataire: "Exemplaire pharmacien",
  },
  {
    couleur: "ROSE",
    fond: "#ffe4e6",
    destinataire: "Souche médecin",
  },
];

export const OrdonnanceDocument = ({
  ordonnance,
  patient,
  medecin,
  cabinet,
  colorEnabled,
  avecEnteteLibre,
  avecPiedLibre,
  typeImpression,
  troisSouches = false,
  formatPapier,
  multiPages = false,
  headerImage,
  footerImage,
  logoUrl,
}) => {
  const largeurMm = formatPapier === "A4" ? 210 : 148;
  const hauteurMm = formatPapier === "A4" ? 297 : 210;
  const lignes = ordonnance.lignes.slice().sort((a, b) => a.ordre - b.ordre);
  const typeImpression2 =
    typeImpression ?? (troisSouches ? "trois_souches" : "simple");
  const objet = {
    minHeight: `${hauteurMm}mm`,
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: "10pt",
    color: "#000",
    lineHeight: 1.35,
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
  };
  const renderPage2 = (valeur, pageIndex, nbPages) => (
    <div
      key={valeur ? valeur.couleur : "simple"}
      className={multiPages ? "print-page" : undefined}
      data-format-papier={
        multiPages ? (formatPapier === "A4" ? "A4" : "A5") : undefined
      }
      style={{
        ...objet,
        ...(valeur
          ? {
              background: valeur.fond,
            }
          : {}),
        ...(multiPages
          ? {}
          : {
              flex: "1 0 auto",
            }),
        ...(multiPages
          ? {
              width: `${largeurMm}mm`,
              height: `${hauteurMm}mm`,
              minHeight: `${hauteurMm}mm`,
              padding: "9mm 9mm",
              boxShadow: "0 2px 14px rgba(0,0,0,0.15)",
              overflow: "hidden",
              flexShrink: 0,
            }
          : {}),
        ...(pageIndex < nbPages - 1
          ? {
              breakAfter: "page",
              pageBreakAfter: "always",
            }
          : {}),
      }}
    >
      {multiPages && logoUrl && (
        <div
          style={{
            textAlign: "center",
            marginBottom: 8,
            flexShrink: 0,
          }}
        >
          <img
            src={logoUrl}
            alt=""
            style={{
              maxHeight: 64,
              maxWidth: "100%",
            }}
          />
        </div>
      )}
      {multiPages && headerImage && (
        <div
          style={{
            textAlign: "center",
            marginBottom: 12,
            flexShrink: 0,
          }}
        >
          <img
            src={headerImage}
            alt=""
            style={{
              maxWidth: "100%",
              maxHeight: 48,
            }}
          />
        </div>
      )}
      {!(multiPages && headerImage) && !avecEnteteLibre && (
        <OrdonnanceEntete
          medecin={medecin}
          cabinet={cabinet}
          colorEnabled={colorEnabled}
        />
      )}
      <div style={ordonnanceTitreStyle}>
        {"ORDONNANCE "}
        {ordonnance.numero_ordonnance ?? "N° en attente"}
      </div>
      {valeur && (
        <div
          style={{
            textAlign: "center",
            fontSize: "8pt",
            fontWeight: 700,
            color: "#555555",
            marginTop: "2pt",
            flexShrink: 0,
          }}
        >
          {"N° de série : "}
          {ordonnance.numero_ordonnance ?? "—"}
          {" · "}
          {valeur.destinataire}
        </div>
      )}
      <OrdonnancePatient
        patient={patient}
        dateIso={ordonnance.date_creation}
        colorEnabled={colorEnabled}
      />
      <div style={ordonnanceLignesStyle}>
        {lignes.length === 0 && (
          <div
            style={{
              fontSize: "9pt",
              color: "#555555",
              fontStyle: "italic",
            }}
          >
            Aucune ligne de prescription.
          </div>
        )}
        {lignes.map((ligne, index) => {
          const designation = formatDesignation({
            designation: ligne.nom_produit,
            dosage: ligne.dosage,
            forme: ligne.forme,
          });
          const droite = formatQsp({
            duree:
              ligne.duree_traitement && ligne.duree_traitement > 0
                ? String(ligne.duree_traitement)
                : "",
            uniteDuree: ligne.unite_duree,
            quantite: ligne.quantite_delivree ?? 1,
            uniteQuantite: ligne.unite_quantite,
          });
          return (
            <OrdonnanceLigne
              key={ligne.ligne_id}
              numero={index + 1}
              designation={designation}
              droite={droite}
              posologie={ligne.posologie}
              colorEnabled={colorEnabled}
            />
          );
        })}
      </div>
      {multiPages && footerImage ? (
        <div
          style={{
            marginTop: "auto",
            flexShrink: 0,
          }}
        >
          <img
            src={footerImage}
            alt=""
            style={{
              maxWidth: "100%",
              maxHeight: 40,
            }}
          />
        </div>
      ) : avecPiedLibre ? null : (
        <OrdonnancePied cabinet={cabinet} colorEnabled={colorEnabled} />
      )}
    </div>
  );
  if (typeImpression2 !== "simple") {
    const SOUCHESFiltres =
      typeImpression2 === "une_souche"
        ? SOUCHES.filter((item) => item.couleur !== "JAUNE")
        : SOUCHES;
    return (
      <>
        {SOUCHESFiltres.map((item, index) =>
          renderPage2(item, index, SOUCHESFiltres.length),
        )}
      </>
    );
  }
  return renderPage2(null, 0, 1);
};
