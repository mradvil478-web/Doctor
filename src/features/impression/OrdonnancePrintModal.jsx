import { useEffect, useState } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { OrdonnanceDocument } from "./OrdonnanceDocument.jsx";
import { PrintDocumentModal } from "./PrintDocumentModal.jsx";
import { getConfiguration } from "../../services/configurationApi.js";
import { getMedecins } from "../../services/medecinsApi.js";
import { getOrdonnance } from "../../services/ordonnancesApi.js";

export const OrdonnancePrintModal = ({
  ordonnanceId,
  patient,
  onClose,
  troisSouches = false,
  typeImpression,
}) => {
  const typeImpression2 =
    typeImpression ?? (troisSouches ? "trois_souches" : "simple");
  const [typeImpression3, setTypeImpression] = useState(typeImpression2);
  useEffect(() => {
    setTypeImpression(
      typeImpression ?? (troisSouches ? "trois_souches" : "simple"),
    );
  }, [typeImpression, troisSouches, ordonnanceId]);
  const [ordonnance, setOrdonnance] = useState(null);
  const [medecin, setMedecin] = useState(null);
  const [cabinet, setCabinet] = useState(null);
  const [configuration, setConfiguration] = useState(null);
  const [message, setMessage] = useState(null);
  useEffect(() => {
    if (!ordonnanceId) {
      setOrdonnance(null);
      setMedecin(null);
      setCabinet(null);
      setConfiguration(null);
      setMessage(null);
      return;
    }
    let annule = false;
    setOrdonnance(null);
    setMessage(null);
    (async () => {
      try {
        const [ordonnance, configuration, medecins] = await Promise.all([
          getOrdonnance(ordonnanceId),
          getConfiguration(),
          getMedecins().catch(() => []),
        ]);
        if (annule) {
          return;
        }
        setOrdonnance(ordonnance);
        setConfiguration(configuration);
        setCabinet({
          nom_cabinet: configuration.nom_cabinet,
          adresse: configuration.adresse,
          ville: configuration.ville ?? null,
          telephone: configuration.telephone,
          email: configuration.email,
          description: configuration.description ?? null,
        });
        const medecin = medecins.find(
          (medecin) => medecin.medecin_id === ordonnance.medecin_id,
        );
        setMedecin({
          titre: ordonnance.medecin_titre ?? medecin?.titre ?? "Dr",
          nom: ordonnance.medecin_nom ?? medecin?.nom ?? null,
          prenom: ordonnance.medecin_prenom ?? medecin?.prenom ?? null,
          nom_specialite: medecin?.nom_specialite ?? null,
          numero_ordre: medecin?.numero_ordre ?? null,
        });
      } catch (error) {
        if (!annule) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Impossible de charger l’ordonnance.",
          );
        }
      }
    })();
    return () => {
      annule = true;
    };
  }, [ordonnanceId]);
  const nonNonHeaderImageChemin = !!configuration?.header_image_chemin;
  const nonNonFooterImageChemin = !!configuration?.footer_image_chemin;
  const toolbarExtra = (
    <span
      role="group"
      aria-label="Type d'impression"
      style={{
        display: "inline-flex",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {[
        {
          v: "simple",
          l: "Simple",
          title: "Une seule page, sans souche",
        },
        {
          v: "une_souche",
          l: "1 souche",
          title: "Exemplaire patient + souche médecin (2 pages)",
        },
        {
          v: "trois_souches",
          l: "3 souches",
          title:
            "Blanc (patient), jaune (pharmacien), rose (médecin) — 3 pages",
        },
      ].map((item) => {
        const ariaPressed = typeImpression3 === item.v;
        return (
          <button
            key={item.v}
            type="button"
            aria-pressed={ariaPressed}
            onClick={() => setTypeImpression(item.v)}
            title={item.title}
            style={{
              padding: "6px 10px",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: "var(--text-xs)",
              fontWeight: 700,
              background: ariaPressed
                ? "var(--color-primary)"
                : "var(--color-white)",
              color: ariaPressed
                ? "var(--color-white)"
                : "var(--color-text-secondary)",
            }}
          >
            {item.l}
          </button>
        );
      })}
    </span>
  );
  return (
    <PrintDocumentModal
      isOpen={ordonnanceId !== null}
      onClose={onClose}
      title={
        ordonnance?.numero_ordonnance
          ? `Ordonnance ${ordonnance.numero_ordonnance}`
          : "Ordonnance"
      }
      typeDocument="ordonnance"
      toolbarExtra={toolbarExtra}
      pagesLayout={typeImpression3 !== "simple"}
    >
      {(valeur) =>
        message ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              padding: "32px 16px",
              color: "#b91c1c",
              fontSize: "9pt",
              textAlign: "center",
            }}
          >
            <TriangleAlert size={20} />
            {message}
          </div>
        ) : ordonnance ? (
          <OrdonnanceDocument
            ordonnance={ordonnance}
            patient={patient}
            medecin={medecin}
            cabinet={cabinet}
            colorEnabled={valeur.mode_couleur === "couleur"}
            avecEnteteLibre={nonNonHeaderImageChemin}
            avecPiedLibre={nonNonFooterImageChemin}
            typeImpression={typeImpression3}
            formatPapier={valeur.format_papier}
            multiPages={typeImpression3 !== "simple"}
            headerImage={
              nonNonHeaderImageChemin
                ? (configuration?.header_image_chemin ?? null)
                : null
            }
            footerImage={
              nonNonFooterImageChemin
                ? (configuration?.footer_image_chemin ?? null)
                : null
            }
            logoUrl={
              configuration?.afficher_logo && !nonNonHeaderImageChemin
                ? (configuration?.logo_chemin ?? null)
                : null
            }
          />
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "32px 16px",
              color: "#666",
              fontSize: "9pt",
            }}
          >
            <LoaderCircle size={16} className="u-spin" />
            {" Chargement de l'ordonnance…"}
          </div>
        )
      }
    </PrintDocumentModal>
  );
};
