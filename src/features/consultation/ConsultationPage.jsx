import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  CircleCheck,
  FileText,
  Package,
  Printer,
  Save,
  Stethoscope,
  Trash2,
  User,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import { ChampLabel } from "./components/Badges.jsx";
import { ConfirmationModal } from "./components/ConfirmationModal.jsx";
import { DiagnosticSelect } from "./components/DiagnosticSelect.jsx";
import { FinalisationBar } from "./components/FinalisationBar.jsx";
import { HistoriqueOrdonnances } from "./components/HistoriqueOrdonnances.jsx";
import { HistoriquePanel } from "./components/HistoriquePanel.jsx";
import { LignesOrdonnance } from "./components/LignesOrdonnance.jsx";
import { LignesPreview } from "./components/LignesPreview.jsx";
import { MedicamentSearch } from "./components/MedicamentSearch.jsx";
import { MotifSelect } from "./components/MotifSelect.jsx";
import { NomModeleModal } from "./components/NomModeleModal.jsx";
import { PatientBanner } from "./components/PatientBanner.jsx";
import { SectionCard } from "./components/SectionCard.jsx";
import {
  CHAMPS_CONSTANTES,
  CONSTANTES_VIDES,
  CONSULTATION_BREAKPOINT,
  MODELES_ORDONNANCE,
  consultationToHistorique,
  evaluerConstantes,
  filtrerAutorises,
  fromUniteQuantiteApi,
  getInputStyle,
  getLibelleMedicament,
  getTextareaStyle,
  getTypeOrdonnance,
  indexMedicaments,
  retirerParentheses,
  setCatalogueMedicaments,
  setIndexMedicaments,
  toUniteDuree,
  toUniteQuantiteApi,
} from "./consultationUtils.js";
import { useMedicamentsFavoris } from "./useMedicamentsFavoris.js";
import { NouvelleFactureModal } from "../facturation/NouvelleFactureModal.jsx";
import { OrdonnancePrintModal } from "../impression/OrdonnancePrintModal.jsx";
import {
  getAllergiesPatient,
  getAntecedentsPatient,
  verifierAllergieMedicament,
  verifierAllergies,
} from "../../services/antecedentsApi.js";
import { createConstantes } from "../../services/constantesApi.js";
import {
  createConsultation,
  getConsultation,
  getConsultationsPatient,
  heartbeatConsultation,
  terminerConsultation,
  unlockConsultation,
  updateConsultation,
} from "../../services/consultationsApi.js";
import { getListesConsultation } from "../../services/listesConsultationApi.js";
import { searchMedicaments } from "../../services/medicamentsApi.js";
import { getMotifsSpecialite } from "../../services/motifsApi.js";
import {
  InteractionError,
  createOrdonnance,
  deleteOrdonnance,
  finaliserOrdonnance,
  getNomPrescripteur,
  getOrdonnance,
  getOrdonnancesPatient,
  updateOrdonnance,
} from "../../services/ordonnancesApi.js";
import { getPatient } from "../../services/patientsApi.js";
import { createVisite } from "../../services/visitesApi.js";

export const ConsultationPage = ({
  patientId,
  medecinId,
  specialiteId,
  currentUserName,
  consultationId,
  rdvId,
  onBack,
  onTerminee,
  onFacturer,
}) => {
  const toast = useToast();
  const [isMobile, setIsMobile] = useState(false);
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const requeteMobile = window.matchMedia("(max-width: 768px)");
    const requeteLarge = window.matchMedia("(min-width: 1200px)");
    const onChange = () => {
      setIsMobile(requeteMobile.matches);
      setMatches(requeteLarge.matches);
    };
    onChange();
    requeteMobile.addEventListener("change", onChange);
    requeteLarge.addEventListener("change", onChange);
    return () => {
      requeteMobile.removeEventListener("change", onChange);
      requeteLarge.removeEventListener("change", onChange);
    };
  }, []);
  const [activeId, setActiveId] = useState("consultation");
  const [patient, setPatient] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [enErreur, setEnErreur] = useState(false);
  const [antecedents, setAntecedents] = useState([]);
  const [allergies, setAllergies] = useState([]);
  const [loadingAntecedents, setLoadingAntecedents] = useState(false);
  const [consultationId2, setConsultationId] = useState(consultationId ?? null);
  const [consultation, setConsultation] = useState(null);
  const [numeroConsultation, setNumeroConsultation] = useState(null);
  const [numeroVisite, setNumeroVisite] = useState(null);
  const [visiteId, setVisiteId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [motifLibelle, setMotifLibelle] = useState("");
  const [motifId, setMotifId] = useState(null);
  const [examenClinique, setExamenClinique] = useState("");
  const [valeur, setValeur] = useState("");
  const [diagnosticId, setDiagnosticId] = useState(null);
  const [valeur2, setValeur2] = useState(CONSTANTES_VIDES);
  const [valeur3, setValeur3] = useState([]);
  const [autorises, setAutorises] = useState([]);
  const [autorises2, setAutorises2] = useState([]);
  const [items, setItems] = useState([]);
  const [acceptationAllergies, setAcceptationAllergies] = useState({
    accepte: false,
    motif: "",
  });
  const [saving2, setSaving2] = useState(false);
  const [itemId, setItemId] = useState(null);
  const [lignesMappes, setLignesMappes] = useState([]);
  const { favoris, favorisSet, toggleFavori } =
    useMedicamentsFavoris(medecinId);
  const [statutConsultation, setStatutConsultation] = useState("draft");
  const [facturationOuverte, setFacturationOuverte] = useState(false);
  const [consultationAFacturer, setConsultationAFacturer] = useState(null);
  const [statutOrdonnance, setStatutOrdonnance] = useState("draft");
  const [itemId2, setItemId2] = useState(null);
  const [apercuImpression, setApercuImpression] = useState(false);
  const [history, setHistory] = useState([]);
  const [history2, setHistory2] = useState([]);
  const [isOpen, setIsOpen] = useState(true);
  const [isOpen2, setIsOpen2] = useState(true);
  const [modeles, setModeles] = useState([...MODELES_ORDONNANCE]);
  const [nomModeleOuvert, setNomModeleOuvert] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const typeOrdonnance = useMemo(
    () => getTypeOrdonnance(items.map((ligne) => ligne.designation)),
    [items],
  );
  const libelleImc = useMemo(() => {
    const poids = parseFloat(String(valeur2.poids).replace(",", "."));
    const taille = parseFloat(String(valeur2.taille).replace(",", "."));
    if (!(poids > 0) || !(taille > 0)) {
      return null;
    }
    const calcul = poids / (taille / 100) ** 2;
    if (!Number.isFinite(calcul) || calcul < 8 || calcul > 90) {
      return null;
    }
    const categorieImc =
      calcul < 18.5
        ? "maigreur"
        : calcul < 25
          ? "normal"
          : calcul < 30
            ? "surpoids"
            : "obésité";
    return `IMC ${calcul.toFixed(1)} · ${categorieImc}`;
  }, [valeur2.poids, valeur2.taille]);
  const valeurRef = useRef(null);
  const arreterHeartbeat = useCallback(() => {
    if (valeurRef.current) {
      clearInterval(valeurRef.current);
      valeurRef.current = null;
    }
  }, []);
  const demarrerHeartbeat = useCallback(
    (valeur) => {
      arreterHeartbeat();
      valeurRef.current = setInterval(async () => {
        try {
          if (!(await heartbeatConsultation(valeur)).renewed) {
            arreterHeartbeat();
            toast.error("Verrou perdu", "Le verrou de consultation a expiré.");
          }
        } catch {}
      }, 30000);
    },
    [arreterHeartbeat, toast],
  );
  useEffect(
    () => () => {
      arreterHeartbeat();
      if (consultationId2 && statutConsultation !== "final") {
        unlockConsultation(consultationId2).catch(() => {});
      }
    },
    [consultationId2, statutConsultation],
  );
  const valeurRef2 = useRef({
    id: null,
    status: "draft",
  });
  useEffect(() => {
    valeurRef2.current = {
      id: itemId,
      status: statutOrdonnance,
    };
  }, [itemId, statutOrdonnance]);
  useEffect(
    () => () => {
      const { id, status } = valeurRef2.current;
      if (id && status !== "final") {
        deleteOrdonnance(id).catch(() => {});
      }
    },
    [patientId],
  );
  useEffect(() => {
    arreterHeartbeat();
    setActiveId("consultation");
    setPatient(null);
    setEnErreur(false);
    setAntecedents([]);
    setAllergies([]);
    setMotifLibelle("");
    setMotifId(null);
    setExamenClinique("");
    setValeur("");
    setDiagnosticId(null);
    setValeur2(CONSTANTES_VIDES);
    setItems([]);
    setItemId(null);
    setStatutConsultation("draft");
    setStatutOrdonnance("draft");
    setItemId2(null);
    setApercuImpression(false);
    setAcceptationAllergies({
      accepte: false,
      motif: "",
    });
    setConsultationId(consultationId ?? null);
    setConsultation(null);
    setNumeroConsultation(null);
    setNumeroVisite(null);
    setHistory([]);
    setHistory2([]);
    setIsOpen(true);
    setIsOpen2(true);
    setModeles([...MODELES_ORDONNANCE]);
    setNomModeleOuvert(false);
  }, [patientId]);
  useEffect(() => {
    let annule = false;
    setChargement(true);
    getPatient(patientId)
      .then((resultat) => {
        if (!annule) {
          setPatient(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          setEnErreur(true);
          toast.error("Erreur", "Impossible de charger ce patient");
        }
      })
      .finally(() => {
        if (!annule) {
          setChargement(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId, toast]);
  useEffect(() => {
    let annule = false;
    setLoadingAntecedents(true);
    Promise.all([
      getAntecedentsPatient(patientId),
      getAllergiesPatient(patientId),
    ])
      .then(([requeteLarge, ordonnancesDetaillees]) => {
        if (!annule) {
          setAntecedents(requeteLarge);
          setAllergies(ordonnancesDetaillees);
        }
      })
      .catch(() => {
        if (!annule) {
          toast.error("Erreur", "Antécédents");
        }
      })
      .finally(() => {
        if (!annule) {
          setLoadingAntecedents(false);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId, toast]);
  useEffect(() => {
    if (!consultationId) {
      return;
    }
    let annule = false;
    getConsultation(consultationId)
      .then((consultation) => {
        if (!annule) {
          setConsultation(consultation);
          setNumeroConsultation(consultation.numero_consultation ?? null);
          setNumeroVisite(consultation.numero_visite ?? null);
          setConsultationId(consultation.consultation_id);
          if (consultation.motif_libelle) {
            setMotifLibelle(consultation.motif_libelle);
          }
          setMotifId(consultation.motif_id);
          if (consultation.diagnostic_libelle) {
            setValeur(consultation.diagnostic_libelle);
          }
          setDiagnosticId(
            consultation.diagnostic_id ?? consultation.cim10_id ?? null,
          );
          if (consultation.examen_clinique) {
            setExamenClinique(consultation.examen_clinique);
          }
          if (
            consultation.statut === "terminee" ||
            consultation.statut === "verrouilee"
          ) {
            setStatutConsultation("final");
          } else {
            demarrerHeartbeat(consultation.consultation_id);
          }
        }
      })
      .catch((error) => {
        if (!annule) {
          toast.error(
            "Consultation",
            `Impossible d'accéder à la consultation : ${error.message}`,
          );
        }
      });
    return () => {
      annule = true;
    };
  }, [consultationId, demarrerHeartbeat, toast]);
  useEffect(() => {
    let annule = false;
    getConsultationsPatient(patientId, {
      limit: 20,
    })
      .then((resultat) => {
        if (annule) {
          return;
        }
        const consultationId3 = consultationId ?? consultationId2;
        const lignesFiltres = resultat.rows.filter(
          (ligne) => ligne.consultation_id !== consultationId3,
        );
        setHistory(lignesFiltres.map(consultationToHistorique));
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [patientId, consultationId]);
  useEffect(() => {
    if (!specialiteId) {
      setValeur3([]);
      return;
    }
    let annule = false;
    getMotifsSpecialite(specialiteId)
      .then((resultat) => {
        if (!annule) {
          setValeur3(resultat);
        }
      })
      .catch(() => {
        if (!annule) {
          setValeur3([]);
        }
      });
    return () => {
      annule = true;
    };
  }, [medecinId, specialiteId]);
  useEffect(() => {
    if (!medecinId) {
      setAutorises([]);
      setAutorises2([]);
      return;
    }
    let annule = false;
    getListesConsultation(medecinId)
      .then((resultat) => {
        if (!annule) {
          setAutorises(resultat.motif_ids);
          setAutorises2(resultat.diagnostic_ids);
        }
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [medecinId]);
  const motifs = useMemo(() => {
    if (autorises.length === 0) {
      return valeur3;
    }
    const resultat = filtrerAutorises(
      valeur3,
      (valeur) => valeur.motif_id,
      autorises,
    );
    return resultat.length > 0 ? resultat : valeur3;
  }, [valeur3, autorises]);
  useEffect(() => {
    let annule = false;
    searchMedicaments({
      actif: true,
      limit: 10000,
    })
      .then((resultat) => {
        if (annule) {
          return;
        }
        const lignesMappes = resultat.rows.map((ligne) => ({
          id: String(ligne.produit_id),
          name: getLibelleMedicament(ligne),
          classification: ligne.classification,
          searchText: [ligne.nom_marque, ligne.dci, ligne.dosage, ligne.forme]
            .filter(Boolean)
            .join(" "),
        }));
        const objet = {};
        resultat.rows.forEach((ligne) => {
          objet[getLibelleMedicament(ligne)] = String(ligne.produit_id);
        });
        setCatalogueMedicaments(lignesMappes);
        setIndexMedicaments(objet);
        setLignesMappes(lignesMappes);
      })
      .catch(() => {
        if (!annule) {
          setLignesMappes([]);
        }
      });
    return () => {
      annule = true;
    };
  }, []);
  useEffect(() => {
    let annule = false;
    getOrdonnancesPatient(patientId, {
      limit: 20,
    })
      .then(async (resultat) => {
        if (annule) {
          return;
        }
        const ordonnancesDetaillees = await Promise.all(
          resultat.map((ordonnance) =>
            getOrdonnance(ordonnance.ordonnance_id).catch(() => null),
          ),
        );
        if (!annule) {
          setHistory2(
            resultat.map((ordonnance, index) => {
              const ordonnancesDetaillee = ordonnancesDetaillees[index];
              return {
                id: ordonnance.ordonnance_id,
                date: new Date(ordonnance.date_creation),
                medecinNom: getNomPrescripteur(ordonnance) ?? "Médecin",
                note: ordonnance.numero_ordonnance ?? "",
                lignes: (ordonnancesDetaillee?.lignes ?? []).map((ligne) => {
                  const nomProduit = ligne.nom_produit ?? "";
                  const dosage = (ligne.dosage ?? "").trim();
                  return {
                    designation:
                      dosage &&
                      !nomProduit
                        .toLocaleLowerCase("fr-FR")
                        .includes(dosage.toLocaleLowerCase("fr-FR"))
                        ? `${nomProduit} ${dosage}`.trim()
                        : nomProduit,
                    dosage,
                    forme: (ligne.forme ?? "").trim(),
                    duree:
                      ligne.duree_traitement != null
                        ? String(ligne.duree_traitement)
                        : "",
                    uniteDuree: ligne.unite_duree ?? "jours",
                    posologie: ligne.posologie,
                    quantite: ligne.quantite_delivree ?? 1,
                    uniteQuantite: ligne.unite_quantite
                      ? fromUniteQuantiteApi(ligne.unite_quantite)
                      : "boîte",
                  };
                }),
              };
            }),
          );
        }
      })
      .catch(() => {
        if (!annule) {
          setHistory2([]);
        }
      });
    return () => {
      annule = true;
    };
  }, [patientId]);
  const actifRef = useRef(false);
  useEffect(() => {
    if (!(consultationId || actifRef.current)) {
      actifRef.current = true;
      createVisite({
        patient_id: patientId,
        medecin_id: medecinId,
        rdv_id: rdvId,
      })
        .then((resultat) => {
          setVisiteId(resultat.visite_id);
          setNumeroVisite(resultat.numero_visite);
        })
        .catch(() => {
          actifRef.current = false;
        });
    }
  }, [consultationId, patientId, medecinId, rdvId]);
  const lancerCreateConsultation = useCallback(async () => {
    if (consultationId2) {
      return consultationId2;
    }
    if (!motifId) {
      toast.error(
        "Motif requis",
        "Indiquez le motif dans l’onglet Consultation — c’est le seul champ obligatoire pour créer la consultation.",
      );
      setActiveId("consultation");
      return null;
    }
    try {
      const consultation = await createConsultation({
        patient_id: patientId,
        motif_id: motifId,
        diagnostic_id: diagnosticId,
        rdv_id: rdvId,
        visite_id: visiteId ?? undefined,
        examen_clinique: examenClinique.trim() || undefined,
      });
      setConsultationId(consultation.consultation_id);
      setNumeroConsultation(consultation.numero_consultation ?? null);
      setVisiteId(consultation.visite_id ?? visiteId ?? null);
      setNumeroVisite(consultation.numero_visite ?? null);
      demarrerHeartbeat(consultation.consultation_id);
      const valeur = evaluerConstantes(
        valeur2,
        patientId,
        consultation.consultation_id,
      );
      if (valeur) {
        try {
          await createConstantes(valeur);
        } catch {}
      }
      return consultation.consultation_id;
    } catch (error) {
      toast.error(
        "Erreur",
        `Impossible de créer la consultation : ${error.message}`,
      );
      return null;
    }
  }, [
    consultationId2,
    motifId,
    diagnosticId,
    rdvId,
    patientId,
    examenClinique,
    valeur2,
    demarrerHeartbeat,
    toast,
    visiteId,
  ]);
  const lancerFinaliserOrdonnanceRef = useRef(null);
  const terminerSansFacture = useCallback(() => {
    setFacturationOuverte(false);
    if (!consultationAFacturer) {
      onTerminee();
      return;
    }
    if (onFacturer) {
      onFacturer(patientId, consultationAFacturer.id);
    } else {
      onTerminee();
    }
  }, [consultationAFacturer, onFacturer, onTerminee, patientId]);
  const lancerUpdateConsultation = useCallback(async () => {
    setSaving(true);
    try {
      const valeur = await lancerCreateConsultation();
      if (!valeur) {
        return;
      }
      const resultat = await updateConsultation(valeur, {
        motif_id: motifId ?? undefined,
        diagnostic_id: diagnosticId ?? undefined,
        examen_clinique: examenClinique.trim() || undefined,
      });
      const valeur3 = evaluerConstantes(valeur2, patientId, valeur);
      if (valeur3) {
        try {
          await createConstantes(valeur3);
        } catch {}
      }
      setNumeroConsultation(
        (prev) => prev ?? resultat.numero_consultation ?? null,
      );
      setNumeroVisite((prev) => prev ?? resultat.numero_visite ?? null);
      const numeroConsultation = resultat.numero_visite
        ? `Visite ${resultat.numero_visite} · ${resultat.numero_consultation}`
        : resultat.numero_consultation;
      toast.success(
        "Consultation enregistrée",
        `${numeroConsultation} — vous pouvez poursuivre ou finaliser.`,
      );
    } catch (error) {
      toast.error(
        "Erreur",
        `Impossible d'enregistrer la consultation : ${error.message}`,
      );
    } finally {
      setSaving(false);
    }
  }, [
    lancerCreateConsultation,
    motifId,
    diagnosticId,
    examenClinique,
    valeur2,
    patientId,
    toast,
  ]);
  const lancerCreateConsultation2 = useCallback(async () => {
    if (!motifId && !consultationId2) {
      toast.error(
        "Motif requis",
        "Sélectionnez un motif de consultation valide avant de finaliser.",
      );
      return;
    }
    setSaving(true);
    try {
      let consultationId = consultationId2;
      let visiteId2 = visiteId;
      if (!consultationId) {
        const consultation = await createConsultation({
          patient_id: patientId,
          motif_id: motifId,
          diagnostic_id: diagnosticId,
          rdv_id: rdvId,
          visite_id: visiteId ?? undefined,
          examen_clinique: examenClinique.trim() || undefined,
        });
        consultationId = consultation.consultation_id;
        setConsultationId(consultationId);
        setNumeroConsultation(consultation.numero_consultation ?? null);
        visiteId2 = consultation.visite_id ?? visiteId ?? null;
        setVisiteId(visiteId2);
        setNumeroVisite(consultation.numero_visite ?? null);
        demarrerHeartbeat(consultationId);
      }
      const valeur = evaluerConstantes(valeur2, patientId, consultationId);
      if (valeur) {
        try {
          await createConstantes(valeur);
        } catch (error) {
          toast.error(
            "Constantes",
            `Les constantes n'ont pas pu être enregistrées : ${error.message}`,
          );
        }
      }
      if (
        items.length &&
        statutOrdonnance !== "final" &&
        !(await lancerFinaliserOrdonnanceRef.current?.(visiteId2 ?? undefined))
      ) {
        return;
      }
      const resultat = await terminerConsultation(consultationId, {
        motif_id: motifId ?? undefined,
        diagnostic_id: diagnosticId ?? undefined,
        examen_clinique: examenClinique.trim() || undefined,
      });
      setConsultation(resultat);
      arreterHeartbeat();
      setStatutConsultation("final");
      setConsultationAFacturer({
        id: consultationId,
        numero: resultat.numero_consultation ?? numeroConsultation,
      });
      setFacturationOuverte(true);
      toast.success(
        "Consultation finalisée",
        "Complétez la facturation ou passez cette étape — la consultation apparaîtra dans l'Historique.",
      );
    } catch (error) {
      toast.error("Erreur", `Impossible de finaliser : ${error.message}`);
    } finally {
      setSaving(false);
    }
  }, [
    diagnosticId,
    motifId,
    consultationId2,
    patientId,
    examenClinique,
    numeroConsultation,
    valeur2,
    demarrerHeartbeat,
    arreterHeartbeat,
    toast,
    onTerminee,
    items,
    statutOrdonnance,
    rdvId,
    visiteId,
  ]);
  useEffect(() => {
    if (!consultationId2 && !visiteId) {
      return;
    }
    let annule = false;
    getOrdonnancesPatient(patientId, {
      limit: 50,
    })
      .then((resultat) => {
        if (annule) {
          return;
        }
        const item = resultat.find(
          (consultation) =>
            consultation.statut !== "annulee" &&
            (visiteId
              ? consultation.visite_id === visiteId
              : consultation.consultation_id === consultationId2),
        );
        if (item) {
          setItemId2((prev) => prev ?? item.ordonnance_id);
        }
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [consultationId2, visiteId, patientId]);
  const lancerVerifierAllergieMedicament = useCallback(
    async (nomProduit) => {
      const indexMedicament = indexMedicaments[nomProduit];
      try {
        const resultat = indexMedicament
          ? await verifierAllergieMedicament(patientId, indexMedicament)
          : await verifierAllergies(patientId, {
              nom_produit: nomProduit,
            });
        if (resultat.decision === "bloquant") {
          toast.error("Allergie bloquante", resultat.message);
          return;
        }
        if (resultat.decision === "confirmation_requise") {
          const motif = window.prompt(`${resultat.message}

Motif d'acceptation (obligatoire, tracé dans l'ordonnance) :`);
          if (!motif?.trim()) {
            toast.info(
              "Médicament non ajouté",
              "Acceptation allergie annulée : aucun motif tracé.",
            );
            return;
          }
          setAcceptationAllergies({
            accepte: true,
            motif: motif.trim(),
          });
        } else {
          if (resultat.decision === "avertissement") {
            toast.info("Avertissement allergie", resultat.message);
          } else {
            if (resultat.statut_revue === "non_revu") {
              toast.info(
                "Allergies non revues",
                "Aucune correspondance, mais la revue des allergies de ce patient n’a jamais été faite.",
              );
            }
          }
        }
      } catch {}
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          designation: nomProduit,
          medicamentId: indexMedicament,
          duree: "",
          uniteDuree: "jours",
          posologie: "",
          quantite: 1,
          uniteQuantite: "boîte",
        },
      ]);
    },
    [patientId, toast],
  );
  const lancerUpdateOrdonnance = useCallback(
    async (valeur) => {
      const itemsMappes = items.map((ligne, index) => {
        const estDuree = ligne.duree.trim() !== "";
        return {
          medicament_id: ligne.medicamentId,
          nom_produit: ligne.designation,
          dosage: ligne.dosage || undefined,
          forme: ligne.forme || undefined,
          posologie: ligne.posologie || "Selon prescription médicale",
          duree_traitement: estDuree ? parseInt(ligne.duree, 10) : undefined,
          unite_duree: estDuree ? toUniteDuree(ligne.uniteDuree) : undefined,
          quantite_delivree: estDuree
            ? undefined
            : Math.max(1, ligne.quantite || 1),
          unite_quantite: estDuree
            ? undefined
            : toUniteQuantiteApi(ligne.uniteQuantite),
          ordre: index + 1,
        };
      });
      if (itemId) {
        const resultat = await updateOrdonnance(itemId, {
          lignes: itemsMappes,
        });
        setItemId2(itemId);
        return {
          id: itemId,
          numero: resultat.numero_ordonnance ?? null,
        };
      }
      const valeur2 = valeur ?? visiteId ?? consultation?.visite_id ?? null;
      if (!valeur2) {
        toast.error(
          "Visite introuvable",
          "Impossible de rattacher l'ordonnance : rouvrez la consultation.",
        );
        return null;
      }
      const ordonnance = await createOrdonnance({
        patient_id: patientId,
        visite_id: valeur2,
        lignes: itemsMappes,
      });
      setItemId(ordonnance.ordonnance_id);
      setNumeroVisite((prev) => prev ?? ordonnance.numero_visite ?? null);
      setItemId2(ordonnance.ordonnance_id);
      return {
        id: ordonnance.ordonnance_id,
        numero: ordonnance.numero_ordonnance ?? null,
      };
    },
    [items, itemId, patientId, visiteId, consultation, toast],
  );
  const enregistrerOrdonnance = useCallback(async () => {
    if (!items.length) {
      toast.info(
        "Aucun médicament à enregistrer",
        "Ajoutez au moins un médicament avant d’enregistrer l’ordonnance.",
      );
      return;
    }
    setSaving2(true);
    try {
      const resultat = await lancerUpdateOrdonnance();
      if (!resultat) {
        return;
      }
      toast.success(
        "Ordonnance enregistrée",
        `${resultat.numero ?? ""} — imprimable dès maintenant.`,
      );
    } catch (error) {
      toast.error(
        "Erreur",
        `Impossible d'enregistrer l'ordonnance : ${error.message}`,
      );
    } finally {
      setSaving2(false);
    }
  }, [items, lancerUpdateOrdonnance, toast]);
  const lancerFinaliserOrdonnance = useCallback(
    async (valeur) => {
      if (!items.length) {
        toast.info(
          "Aucune ordonnance à enregistrer",
          "Onglet facultatif : la consultation peut être finalisée sans ordonnance.",
        );
        return false;
      }
      setSaving2(true);
      try {
        const resultat = await lancerUpdateOrdonnance(valeur);
        if (!resultat) {
          return false;
        }
        const id = resultat.id;
        let annule = false;
        const lancerFinaliserOrdonnance = async (forceInteraction) => {
          try {
            const resultat = await finaliserOrdonnance(id, {
              force_interaction: forceInteraction,
              accepter_allergies: acceptationAllergies.accepte,
              motif_acceptation_allergies:
                acceptationAllergies.motif || undefined,
            });
            annule = true;
            setStatutOrdonnance("final");
            setItemId(null);
            setItemId2(id);
            toast.success(
              "Ordonnance finalisée",
              `${resultat.numero} — ${items.length} médicament${items.length > 1 ? "s" : ""}.`,
            );
          } catch (error) {
            if (error instanceof InteractionError) {
              if (error.payload.bloquante) {
                toast.error(
                  "Interaction bloquante",
                  "Une contre-indication absolue empêche la finalisation de cette ordonnance. Modifiez les médicaments puis réessayez.",
                );
                return;
              }
              if (
                window.confirm(
                  `Interaction médicamenteuse niveau ${error.payload.niveau_max} détectée. Confirmer la finalisation malgré tout ?`,
                )
              ) {
                await lancerFinaliserOrdonnance(true);
                return;
              }
              toast.info(
                "Ordonnance non finalisée",
                "Modifiez-la ou finalisez-la à nouveau quand vous êtes prêt.",
              );
              return;
            }
            throw error;
          }
        };
        await lancerFinaliserOrdonnance(false);
        return annule;
      } catch (error) {
        toast.error(
          "Erreur",
          `Impossible d'enregistrer l'ordonnance : ${error.message}`,
        );
        return false;
      } finally {
        setSaving2(false);
      }
    },
    [items, itemId, patientId, acceptationAllergies, toast],
  );
  lancerFinaliserOrdonnanceRef.current = lancerFinaliserOrdonnance;
  const handleClick = useCallback(async () => {
    if (!items.length && !itemId) {
      return;
    }
    const itemId2 = itemId;
    setItems([]);
    setStatutOrdonnance("draft");
    setItemId(null);
    setItemId2(null);
    if (itemId2) {
      try {
        await deleteOrdonnance(itemId2);
        toast.info(
          "Ordonnance supprimée",
          "L'ordonnance en cours a été supprimée.",
        );
      } catch (error) {
        toast.error(
          "Erreur",
          `Impossible de supprimer le brouillon : ${error.message}`,
        );
      }
    }
  }, [items, itemId, toast]);
  const appliquerModele = useCallback(
    (valeur) => {
      setItems(
        valeur.lignes.map((ligne) => ({
          ...ligne,
          id: crypto.randomUUID(),
          medicamentId: indexMedicaments[ligne.designation],
        })),
      );
      setStatutOrdonnance("draft");
      setItemId2(null);
      setApercuImpression(false);
      toast.info(
        "Ordonnance renouvelée",
        `${valeur.lignes.length} médicament${valeur.lignes.length > 1 ? "s" : ""} copié${valeur.lignes.length > 1 ? "s" : ""} avec posologie, durée et quantité.`,
      );
    },
    [toast],
  );
  const handleRenew = useCallback(
    (valeur) => {
      if (items.length > 0) {
        setConfirmation({
          title: "Remplacer l'ordonnance ?",
          message: `Les ${items.length} médicament${items.length > 1 ? "s" : ""} déjà ajouté${items.length > 1 ? "s" : ""} seront remplacés par ceux de cette ordonnance antérieure.`,
          preview: <LignesPreview lignes={valeur.lignes} />,
          onConfirm: () => {
            appliquerModele(valeur);
            setConfirmation(null);
          },
        });
      } else {
        appliquerModele(valeur);
      }
    },
    [items, appliquerModele],
  );
  const handleAddModele = useCallback((valeur) => {
    setItems((prev) => {
      const ensemble = new Set(prev.map((ligne) => ligne.designation));
      const lignesFiltresMappes = valeur.lignes
        .filter((ligne) => !ensemble.has(ligne.designation))
        .map((ligne) => ({
          ...ligne,
          id: crypto.randomUUID(),
          medicamentId: indexMedicaments[ligne.designation],
        }));
      return [...prev, ...lignesFiltresMappes];
    });
  }, []);
  const handleSave = useCallback(
    (name) => {
      const objet = {
        id: crypto.randomUUID(),
        name,
        lignes: items.map(({ id, ...reste }) => ({
          ...reste,
        })),
        createdAt: new Date(),
      };
      setModeles((prev) => [objet, ...prev]);
      setNomModeleOuvert(false);
      toast.success(
        "Modèle enregistré",
        `"${name}" — ${objet.lignes.length} médicament${objet.lignes.length > 1 ? "s" : ""}.`,
      );
    },
    [items, toast],
  );
  const handleDeleteModele = useCallback(
    (valeur) => {
      setModeles((prev) => {
        const item = prev.find((item) => item.id === valeur);
        if (item) {
          toast.success("Modèle supprimé", `"${item.name}" a été supprimé.`);
        }
        return prev.filter((item) => item.id !== valeur);
      });
    },
    [toast],
  );
  const catalogue = useMemo(
    () =>
      lignesMappes
        .map((ligne, index) => ({
          m: ligne,
          index,
          favori: favorisSet.has(ligne.name),
        }))
        .sort(
          (a, b) => Number(b.favori) - Number(a.favori) || a.index - b.index,
        )
        .map((ligne) => ligne.m),
    [lignesMappes, favorisSet],
  );
  const patient2 = patient;
  const valeur4 = statutConsultation === "final";
  const estFinal = statutOrdonnance === "final";
  const nonNonPatient =
    !isMobile &&
    matches &&
    new Set(["consultation", "ordonnance"]).has(activeId) &&
    !chargement &&
    !!patient2;
  const tabs = [
    {
      id: "consultation",
      label: "Consultation",
      icon: Stethoscope,
    },
    {
      id: "ordonnance",
      label: "Ordonnance",
      icon: FileText,
    },
  ];
  const patient3 = !chargement && patient2;
  const ActionsOrdonnance = () => {
    const nonItemId = !items.length && !itemId;
    const saving = saving2 || statutOrdonnance === "final" || nonItemId;
    const estFinal2 = items.length === 0 || estFinal;
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <button
          type="button"
          className="card-icon-btn"
          disabled={!itemId2}
          onClick={() => setApercuImpression(true)}
          aria-label="Imprimer l’ordonnance"
          title={
            itemId2
              ? "Imprimer l’ordonnance (A5, souches au choix)"
              : "Enregistrez d’abord l’ordonnance pour l’imprimer"
          }
        >
          <Printer size={14} />
        </button>
        <button
          type="button"
          className="card-icon-btn"
          disabled={estFinal2}
          onClick={() => setNomModeleOuvert(true)}
          aria-label="Enregistrer comme modèle"
          title="Enregistrer cette prescription comme modèle"
        >
          <Save size={14} />
        </button>
        <button
          type="button"
          className="card-icon-btn card-icon-btn--danger"
          disabled={saving}
          onClick={handleClick}
          aria-label="Vider l’ordonnance"
          title="Vider l’ordonnance et supprimer l’enregistrement en cours"
        >
          <Trash2 size={14} />
        </button>
      </span>
    );
  };
  const getActionsOnglet = () => {
    switch (activeId) {
      case "ordonnance":
        return {
          tabId: "ordonnance",
          status: statutOrdonnance,
          onFinalize: () => {
            lancerFinaliserOrdonnance();
          },
          onSave: () => {
            enregistrerOrdonnance();
          },
          saveLabel: "Enregistrer l’ordonnance",
          saving: saving2,
          saved: !!itemId,
          finalizing: saving2,
          finalizeLabel: "Finaliser",
          finalizeIcon: <CircleCheck size={14} />,
        };
      default:
        return {
          tabId: "consultation",
          status: statutConsultation,
          onFinalize: () => {
            lancerCreateConsultation2();
          },
          onSave: () => {
            lancerUpdateConsultation();
          },
          saveLabel: "Enregistrer la consultation",
          saving,
          saved: !!consultationId2,
          finalizing: saving,
        };
    }
  };
  const renderHistorique = () => {
    if (!nonNonPatient) {
      return null;
    }
    switch (activeId) {
      case "consultation":
        return (
          <HistoriquePanel
            title="Historique"
            history={history}
            isOpen={isOpen}
            onToggle={() => setIsOpen((prev) => !prev)}
            getItems={(valeur) => valeur.items}
            formatItems={(valeur) => {
              const resultat = valeur[0] ? retirerParentheses(valeur[0]) : "";
              const resultat2 = valeur[1] ? retirerParentheses(valeur[1]) : "";
              return [resultat, resultat2].filter(Boolean).join(" → ");
            }}
          />
        );
      case "ordonnance":
        return (
          <HistoriqueOrdonnances
            history={history2}
            onRenew={handleRenew}
            isOpen={isOpen2}
            onToggle={() => setIsOpen2((prev) => !prev)}
          />
        );
      default:
        return null;
    }
  };
  return !chargement && enErreur ? (
    <div
      style={{
        padding: "var(--spacing-6)",
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--spacing-1)",
          height: "var(--btn-h-md)",
          padding: "0 var(--spacing-3)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          background: "var(--color-white)",
          color: "var(--color-text-secondary)",
          fontFamily: "inherit",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        <ChevronLeft size={13} />
        Retour
      </button>
      <div
        style={{
          marginTop: "var(--spacing-6)",
        }}
      >
        <EmptyState
          icon={<User size={24} />}
          title="Patient introuvable"
          body="Impossible de charger."
          size="sm"
        />
      </div>
    </div>
  ) : (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          height: "100%",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: "1 1 0%",
            minWidth: 0,
            minHeight: 0,
            overflow: "hidden",
            borderRight: isMobile
              ? "none"
              : "1px solid var(--color-border-subtle)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "stretch",
              borderBottom: "1px solid var(--color-border-subtle)",
              flexShrink: 0,
              background: "var(--color-white)",
            }}
          >
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour"
              style={{
                width: isMobile ? "var(--touch-target)" : 44,
                minWidth: isMobile ? "var(--touch-target)" : 44,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                borderRight: "1px solid var(--color-border-subtle)",
                color: "var(--color-text-muted)",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <div
              style={{
                flex: "1 1 0%",
                minWidth: 0,
                overflow: "hidden",
              }}
            >
              {chargement || !patient2 ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-3)",
                    padding: "var(--spacing-3) var(--spacing-4)",
                    height: "100%",
                  }}
                >
                  <Skeleton variant="text" width={80} height={14} subtle />
                  <Skeleton variant="text" width={60} height={14} subtle />
                  <Skeleton variant="text" width={70} height={14} subtle />
                </div>
              ) : (
                <Tabs
                  tabs={tabs}
                  activeId={activeId}
                  onChange={(valeur) => setActiveId(valeur)}
                  variant="folder"
                  isMobile={isMobile}
                />
              )}
            </div>
            {!isMobile && numeroVisite && (
              <div
                title={`Visite ${numeroVisite} — ouverte à l'entrée dans le dossier`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexShrink: 0,
                  padding: "0 var(--spacing-4)",
                  borderLeft: "1px solid var(--color-border-subtle)",
                  color: "var(--color-text-faint)",
                }}
              >
                <FileText size={12} aria-hidden="true" />
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    letterSpacing: "0.01em",
                  }}
                >
                  {numeroVisite}
                </span>
              </div>
            )}
          </div>
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "row",
              overflow: "hidden",
            }}
          >
            <div
              className="scroll-thin-auto"
              style={{
                flex: "1 1 0%",
                minWidth: 0,
                minHeight: 0,
                overflowY: "auto",
                padding: isMobile ? "var(--spacing-3)" : "var(--spacing-5)",
                boxSizing: "border-box",
              }}
            >
              {chargement && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingTop: "var(--spacing-10)",
                  }}
                >
                  <Skeleton variant="text" width="40%" height={16} subtle />
                </div>
              )}
              {!chargement && patient2 && activeId === "consultation" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-4)",
                    maxWidth: CONSULTATION_BREAKPOINT,
                  }}
                >
                  <SectionCard
                    title="Constantes vitales"
                    action={
                      libelleImc ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "var(--color-text-muted)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {libelleImc}
                        </span>
                      ) : undefined
                    }
                    bodyStyle={{
                      padding: isMobile
                        ? "var(--spacing-3)"
                        : "var(--spacing-4)",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: isMobile
                          ? "repeat(3, minmax(0, 1fr))"
                          : "repeat(9, minmax(0, 1fr))",
                        gap: "var(--spacing-3) var(--spacing-2)",
                      }}
                    >
                      {CHAMPS_CONSTANTES.map((item) => (
                        <div
                          key={item.key}
                          style={{
                            minWidth: 0,
                          }}
                        >
                          <label
                            style={{
                              display: "block",
                              marginBottom: 3,
                              textAlign: "center",
                              fontSize: 10,
                              fontWeight: 700,
                              letterSpacing: "0.02em",
                              textTransform: "uppercase",
                              color: "var(--color-text-faint)",
                            }}
                          >
                            {item.label}
                          </label>
                          <input
                            type={item.type}
                            step={item.step}
                            inputMode={item.step ? "decimal" : "numeric"}
                            value={valeur2[item.key]}
                            onChange={(event) =>
                              setValeur2((prev) => ({
                                ...prev,
                                [item.key]: event.target.value,
                              }))
                            }
                            placeholder={item.placeholder}
                            disabled={valeur4}
                            aria-label={item.label}
                            style={{
                              ...getInputStyle(valeur4),
                              padding: "0 4px",
                              textAlign: "center",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                  <SectionCard title={"Motif & examen"}>
                    <div
                      style={{
                        minWidth: 0,
                      }}
                    >
                      <ChampLabel>Motif de consultation</ChampLabel>
                      <MotifSelect
                        value={motifLibelle}
                        onSelect={(valeur, valeur2) => {
                          setMotifLibelle(valeur);
                          setMotifId(valeur2);
                        }}
                        motifs={motifs}
                        disabled={valeur4}
                      />
                      {!valeur4 && motifId && (
                        <div
                          style={{
                            marginTop: 4,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            color: "var(--color-success)",
                          }}
                        >
                          <CircleCheck size={11} />
                          {" Motif validé"}
                        </div>
                      )}
                      {!valeur4 && !motifId && motifLibelle.trim() !== "" && (
                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 11,
                            color: "var(--color-warn)",
                            fontWeight: 600,
                          }}
                        >
                          Motif libre — sélectionnez-le dans la liste pour le
                          lier au dossier
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        minWidth: 0,
                      }}
                    >
                      <ChampLabel>Examen clinique</ChampLabel>
                      <textarea
                        value={examenClinique}
                        onChange={(event) =>
                          setExamenClinique(event.target.value)
                        }
                        rows={3}
                        disabled={valeur4}
                        style={getTextareaStyle(valeur4)}
                        placeholder="Observations, examen physique…"
                      />
                    </div>
                    <div
                      style={{
                        height: 1,
                        background: "var(--color-border-subtle)",
                      }}
                    />
                    <div
                      style={{
                        minWidth: 0,
                      }}
                    >
                      <ChampLabel>Diagnostic · facultatif</ChampLabel>
                      <DiagnosticSelect
                        value={valeur}
                        onSelect={(valeur, valeur2) => {
                          setValeur(valeur);
                          setDiagnosticId(valeur2);
                        }}
                        autorises={autorises2}
                        specialiteId={specialiteId}
                        disabled={valeur4}
                      />
                      {!valeur4 && diagnosticId && (
                        <div
                          style={{
                            marginTop: 4,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            color: "var(--color-success)",
                          }}
                        >
                          <CircleCheck size={11} />
                          {" Diagnostic validé"}
                        </div>
                      )}
                      {!valeur4 && !diagnosticId && valeur.trim() !== "" && (
                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 11,
                            color: "var(--color-text-faint)",
                            fontWeight: 600,
                          }}
                        >
                          Sélection d’un diagnostic non requise pour finaliser
                        </div>
                      )}
                    </div>
                  </SectionCard>
                </div>
              )}
              {!chargement && patient2 && activeId === "ordonnance" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-4)",
                    maxWidth: CONSULTATION_BREAKPOINT,
                  }}
                >
                  <SectionCard
                    title="Prescription"
                    action={
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: 11,
                            fontWeight: 700,
                            color: "var(--color-text-muted)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <Package size={12} />
                          {items.length === 0
                            ? "aucune ligne"
                            : `${items.length} ligne${items.length > 1 ? "s" : ""}`}
                        </span>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 1,
                            height: 16,
                            background: "var(--color-border)",
                            margin: "0 2px",
                          }}
                        />
                        <ActionsOrdonnance />
                      </span>
                    }
                    gap="var(--spacing-3)"
                  >
                    <MedicamentSearch
                      designations={items.map((ligne) => ligne.designation)}
                      catalogue={catalogue}
                      favoris={favoris}
                      onToggleFavori={toggleFavori}
                      onAdd={(valeur) => {
                        lancerVerifierAllergieMedicament(valeur);
                      }}
                      onAddModele={handleAddModele}
                      modeles={modeles}
                      onDeleteModele={handleDeleteModele}
                      disabled={estFinal}
                    />
                    <LignesOrdonnance
                      items={items}
                      onSave={(valeur, valeur2) =>
                        setItems((prev) =>
                          prev.map((item) =>
                            item.id === valeur
                              ? {
                                  ...item,
                                  ...valeur2,
                                }
                              : item,
                          ),
                        )
                      }
                      onRemove={(valeur) =>
                        setItems((prev) =>
                          prev.filter((item) => item.id !== valeur),
                        )
                      }
                      onMove={(valeur, valeur2) =>
                        setItems((prev) => {
                          const index = prev.findIndex(
                            (item) => item.id === valeur,
                          );
                          const calcul = index + valeur2;
                          if (
                            index < 0 ||
                            calcul < 0 ||
                            calcul >= prev.length
                          ) {
                            return prev;
                          }
                          const liste = [...prev];
                          [liste[index], liste[calcul]] = [
                            liste[calcul],
                            liste[index],
                          ];
                          return liste;
                        })
                      }
                      disabled={estFinal}
                      favorisSet={favorisSet}
                      onToggleFavori={toggleFavori}
                    />
                  </SectionCard>
                </div>
              )}
            </div>
            {renderHistorique()}
          </div>
          {patient3 && (
            <FinalisationBar {...getActionsOnglet()} isMobile={isMobile} />
          )}
        </div>
        {!isMobile && (
          <aside
            style={{
              width: 300,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              height: "100%",
              overflow: "hidden",
              background: "var(--color-white)",
            }}
          >
            {chargement || !patient2 ? (
              <div
                style={{
                  padding: "var(--spacing-4)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "var(--spacing-3)",
                  paddingTop: "var(--spacing-6)",
                }}
              >
                <Skeleton variant="avatar" width={64} height={64} subtle />
                <Skeleton variant="text" width="70%" height={17} subtle />
                <Skeleton variant="text" width="50%" height={12} subtle />
              </div>
            ) : (
              <div
                className="scroll-thin-auto"
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                }}
              >
                <PatientBanner
                  p={patient2}
                  antecedents={antecedents}
                  allergies={allergies}
                  loadingAntecedents={loadingAntecedents}
                />
              </div>
            )}
          </aside>
        )}
      </div>
      <OrdonnancePrintModal
        ordonnanceId={apercuImpression ? itemId2 : null}
        patient={
          patient2
            ? {
                nom: patient2.nom,
                prenom: patient2.prenom,
                sexe: patient2.sexe,
                date_naissance: patient2.date_naissance,
                adresse: patient2.adresse,
                numero_dossier: patient2.numero_dossier,
              }
            : {
                nom: "",
                prenom: "",
              }
        }
        onClose={() => setApercuImpression(false)}
        typeImpression={
          typeOrdonnance === "psychotrope" ? "trois_souches" : "simple"
        }
      />
      {nomModeleOuvert && (
        <NomModeleModal
          items={items.map((ligne) => ligne.designation)}
          onSave={handleSave}
          onClose={() => setNomModeleOuvert(false)}
          unitSingular="médicament"
          unitPlural="médicaments"
          includedTitle="Médicaments inclus"
        />
      )}
      {confirmation && (
        <ConfirmationModal
          title={confirmation.title}
          message={confirmation.message}
          preview={confirmation.preview}
          onConfirm={confirmation.onConfirm}
          onCancel={() => setConfirmation(null)}
        />
      )}
      {facturationOuverte && consultationAFacturer && (
        <NouvelleFactureModal
          patientId={patientId}
          patientNom={patient ? `${patient.prenom} ${patient.nom}` : "Patient"}
          medecinId={consultation?.medecin_id ?? medecinId ?? "med-001"}
          consultationId={consultationAFacturer.id}
          numeroConsultation={consultationAFacturer.numero}
          onClose={() => {
            terminerSansFacture();
          }}
          onCreated={(valeur) => {
            toast.success("Facturation enregistrée", valeur);
            terminerSansFacture();
          }}
        />
      )}
    </>
  );
};
