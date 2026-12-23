import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Banknote,
  Building2,
  Check,
  Clock,
  CreditCard,
  Globe,
  Hash,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  TriangleAlert,
} from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { useToast } from "../../components/ui/Toast.jsx";
import {
  FieldGrid,
  NumberInput,
  ParametreField,
  ParametreSection,
  TextArea,
  TextInput,
} from "./ParametresFields.jsx";
import {
  EMAIL_CABINET_REGEX,
  ONGLETS_PARAMETRES,
  OPTIONS_DEVISES,
  OPTIONS_FORMATS_DATE,
  OPTIONS_FUSEAUX,
  OPTIONS_LANGUES,
  asNumber,
  heureEnMinutes,
  isSameJson,
  toCabinetForm,
  toGeneralForm,
  toPaiementsForm,
  toSecuriteForm,
} from "./parametresUtils.js";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import {
  LIBELLES_MODES_PAIEMENT,
  getConfiguration,
  updateCabinet,
  updateConfigurationGenerale,
  updateConfigurationPaiements,
  updateConfigurationSecurite,
} from "../../services/configurationApi.js";
import { formatNumero } from "../../utils/numero.js";

export const ParametresPage = ({ canEdit, isMobile }) => {
  const toast = useToast();
  const isMobile2 = useIsMobile();
  const isMobile3 = isMobile ?? isMobile2;
  const [activeId, setActiveId] = useState("cabinet");
  const [valeur, setValeur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState(null);
  const [valeur2, setValeur2] = useState(null);
  const [valeur3, setValeur3] = useState(null);
  const [valeur4, setValeur4] = useState(null);
  const [valeur5, setValeur5] = useState(null);
  const [ordonnanceNumeroDebut, setOrdonnanceNumeroDebut] = useState(1);
  const [objet, setObjet] = useState({});
  const [objet2, setObjet2] = useState({});
  const [objet3, setObjet3] = useState({});
  const [enregistrementOnglet, setEnregistrementOnglet] = useState(null);
  const chargerConfiguration = useCallback(async () => {
    setChargement(true);
    setMessage(null);
    try {
      const configuration = await getConfiguration();
      setValeur(configuration);
      setValeur2(toCabinetForm(configuration));
      setValeur3(toGeneralForm(configuration));
      setValeur4(toSecuriteForm(configuration));
      setValeur5(toPaiementsForm(configuration));
      setOrdonnanceNumeroDebut(
        asNumber(configuration.ordonnance_numero_debut, 1),
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur inconnue.";
      setMessage(message);
      toast.error("Chargement impossible", message);
    } finally {
      setChargement(false);
    }
  }, [toast]);
  useEffect(() => {
    chargerConfiguration();
  }, [chargerConfiguration]);
  const autre = useMemo(
    () => (valeur ? toCabinetForm(valeur) : null),
    [valeur],
  );
  const autre2 = useMemo(
    () => (valeur ? toGeneralForm(valeur) : null),
    [valeur],
  );
  const autre3 = useMemo(
    () => (valeur ? toSecuriteForm(valeur) : null),
    [valeur],
  );
  const autre4 = useMemo(() => (valeur ? toPaiementsForm() : null), [valeur]);
  const resultat = useMemo(
    () => asNumber(valeur?.ordonnance_numero_debut, 1),
    [valeur],
  );
  const nonNonNonResultat = !!(valeur2 && autre && !isSameJson(valeur2, autre));
  const nonNonNonResultat2 = !!(
    valeur3 &&
    autre2 &&
    !isSameJson(valeur3, autre2)
  );
  const nonNonNonResultat3 = !!(
    valeur4 &&
    autre3 &&
    !isSameJson(valeur4, autre3)
  );
  const nonNonNonResultat4 = !!(
    valeur5 &&
    autre4 &&
    !isSameJson(valeur5, autre4)
  );
  const condition = ordonnanceNumeroDebut !== resultat;
  const nonNonNonResultat5 =
    activeId === "cabinet"
      ? nonNonNonResultat
      : activeId === "general"
        ? nonNonNonResultat2
        : activeId === "securite"
          ? nonNonNonResultat3
          : activeId === "paiements"
            ? nonNonNonResultat4
            : activeId === "impression"
              ? condition
              : false;
  const lancerUpdateCabinet = async () => {
    if (!valeur2 || !canEdit) {
      return;
    }
    const objet = {};
    if (!valeur2.nom_cabinet.trim()) {
      objet.nom_cabinet = "Le nom du cabinet est obligatoire.";
    }
    if (
      valeur2.email.trim() &&
      !EMAIL_CABINET_REGEX.test(valeur2.email.trim())
    ) {
      objet.email = "Adresse e-mail invalide.";
    }
    setObjet(objet);
    if (Object.keys(objet).length) {
      toast.error("Formulaire incomplet", "Corrigez les champs signalés.");
      return;
    }
    const valeur3 = {
      nom_cabinet: valeur2.nom_cabinet.trim(),
      adresse: valeur2.adresse.trim() || null,
      ville: valeur2.ville.trim() || null,
      telephone: valeur2.telephone.trim() || null,
      email: valeur2.email.trim() || null,
      site_web: valeur2.site_web.trim() || null,
      numero_fiscal: valeur2.numero_fiscal.trim() || null,
      description: valeur2.description.trim() || null,
      afficher_logo: valeur2.afficher_logo,
      afficher_entete: valeur2.afficher_entete,
      afficher_pied: valeur2.afficher_pied,
    };
    setEnregistrementOnglet("cabinet");
    try {
      const resultat = await updateCabinet(valeur3);
      const valeur2 = {
        ...valeur,
        ...resultat,
      };
      setValeur(valeur2);
      setValeur2(toCabinetForm(valeur2));
      setObjet({});
      toast.success(
        "Cabinet enregistré",
        "L’identité du cabinet a été mise à jour.",
      );
    } catch (error) {
      toast.error(
        "Échec de l’enregistrement",
        error instanceof Error ? error.message : "Erreur inconnue.",
      );
    } finally {
      setEnregistrementOnglet(null);
    }
  };
  const lancerUpdateConfigurationGenerale = async () => {
    if (!valeur3 || !canEdit) {
      return;
    }
    const objet = {};
    if (
      heureEnMinutes(valeur3.heure_fermeture) <=
      heureEnMinutes(valeur3.heure_ouverture)
    ) {
      objet.heure_fermeture =
        "L’heure de fermeture doit suivre l’heure d’ouverture.";
    }
    if (valeur3.duree_rdv_defaut < 5 || valeur3.duree_rdv_defaut > 240) {
      objet.duree_rdv_defaut = "Durée attendue entre 5 et 240 minutes.";
    }
    setObjet2(objet);
    if (Object.keys(objet).length) {
      toast.error("Formulaire incomplet", "Corrigez les champs signalés.");
      return;
    }
    setEnregistrementOnglet("general");
    try {
      const resultat = await updateConfigurationGenerale(valeur3);
      const valeur2 = {
        ...valeur,
        ...resultat,
      };
      setValeur(valeur2);
      setValeur3(toGeneralForm(valeur2));
      setObjet2({});
      toast.success("Paramètres généraux enregistrés");
    } catch (error) {
      toast.error(
        "Échec de l’enregistrement",
        error instanceof Error ? error.message : "Erreur inconnue.",
      );
    } finally {
      setEnregistrementOnglet(null);
    }
  };
  const lancerUpdateConfigurationSecurite = async () => {
    if (!valeur4 || !canEdit) {
      return;
    }
    const objet = {};
    if (valeur4.sessions_max_medecin < 1 || valeur4.sessions_max_medecin > 10) {
      objet.sessions_max_medecin = "Entre 1 et 10 sessions.";
    }
    if (
      valeur4.sessions_max_proprietaire < 1 ||
      valeur4.sessions_max_proprietaire > 10
    ) {
      objet.sessions_max_proprietaire = "Entre 1 et 10 sessions.";
    }
    if (
      valeur4.timeout_inactivite_min < 1 ||
      valeur4.timeout_inactivite_min > 120
    ) {
      objet.timeout_inactivite_min = "Entre 1 et 120 minutes.";
    }
    if (
      valeur4.archivage_seuil_annees < 1 ||
      valeur4.archivage_seuil_annees > 50
    ) {
      objet.archivage_seuil_annees = "Entre 1 et 50 ans.";
    }
    if (
      valeur4.retention_dossier_annees < 1 ||
      valeur4.retention_dossier_annees > 50
    ) {
      objet.retention_dossier_annees = "Entre 1 et 50 ans.";
    }
    if (valeur4.retention_dossier_annees < valeur4.archivage_seuil_annees) {
      objet.retention_dossier_annees =
        "La conservation doit être ≥ au seuil d’archivage.";
    }
    setObjet3(objet);
    if (Object.keys(objet).length) {
      toast.error("Formulaire incomplet", "Corrigez les champs signalés.");
      return;
    }
    setEnregistrementOnglet("securite");
    try {
      const resultat = await updateConfigurationSecurite(valeur4);
      const valeur2 = {
        ...valeur,
        ...resultat,
      };
      setValeur(valeur2);
      setValeur4(toSecuriteForm(valeur2));
      setObjet3({});
      toast.success("Politique de sécurité enregistrée");
    } catch (error) {
      toast.error(
        "Échec de l’enregistrement",
        error instanceof Error ? error.message : "Erreur inconnue.",
      );
    } finally {
      setEnregistrementOnglet(null);
    }
  };
  const lancerUpdateConfigurationGenerale2 = async () => {
    if (!(!canEdit || !condition)) {
      if (
        !Number.isInteger(ordonnanceNumeroDebut) ||
        ordonnanceNumeroDebut < 1 ||
        ordonnanceNumeroDebut > 999999
      ) {
        toast.error(
          "Numéro invalide",
          "Le numéro de départ doit être un entier entre 1 et 999 999.",
        );
        return;
      }
      setEnregistrementOnglet("impression");
      try {
        const resultat = await updateConfigurationGenerale({
          ordonnance_numero_debut: ordonnanceNumeroDebut,
        });
        const objet = {
          ...valeur,
          ...resultat,
        };
        setValeur(objet);
        setOrdonnanceNumeroDebut(
          asNumber(objet.ordonnance_numero_debut, ordonnanceNumeroDebut),
        );
        toast.success(
          "Réglages d’impression enregistrés",
          "Numérotation des ordonnances mise à jour.",
        );
      } catch (error) {
        toast.error(
          "Échec de l’enregistrement",
          error instanceof Error ? error.message : "Erreur inconnue.",
        );
      } finally {
        setEnregistrementOnglet(null);
      }
    }
  };
  const lancerUpdateConfigurationPaiements = async () => {
    if (!(!canEdit || !nonNonNonResultat4 || !valeur5)) {
      setEnregistrementOnglet("paiements");
      try {
        const resultat = await updateConfigurationPaiements();
        const valeur2 = {
          ...valeur,
          ...resultat,
        };
        setValeur(valeur2);
        setValeur5(toPaiementsForm(valeur2));
        toast.success(
          "Modes de paiement enregistrés",
          "Espèces (Cash) reste le mode unique.",
        );
      } catch (error) {
        toast.error(
          "Échec de l’enregistrement",
          error instanceof Error ? error.message : "Erreur inconnue.",
        );
      } finally {
        setEnregistrementOnglet(null);
      }
    }
  };
  const handleClick = () => {
    if (activeId === "cabinet") {
      lancerUpdateCabinet();
      return;
    }
    if (activeId === "general") {
      lancerUpdateConfigurationGenerale();
      return;
    }
    if (activeId === "securite") {
      lancerUpdateConfigurationSecurite();
      return;
    }
    if (activeId === "impression") {
      lancerUpdateConfigurationGenerale2();
      return;
    }
    if (activeId === "paiements") {
      lancerUpdateConfigurationPaiements();
      return;
    }
  };
  const handleClick2 = () => {
    if (activeId === "cabinet" && autre) {
      setValeur2(autre);
      setObjet({});
    }
    if (activeId === "general" && autre2) {
      setValeur3(autre2);
      setObjet2({});
    }
    if (activeId === "securite" && autre3) {
      setValeur4(autre3);
      setObjet3({});
    }
    if (activeId === "impression") {
      setOrdonnanceNumeroDebut(resultat);
    }
    toast.info(
      "Modifications annulées",
      "Les valeurs enregistrées ont été restaurées.",
      {
        duration: 2500,
      },
    );
  };
  const renderCabinet = () => {
    if (!valeur2) {
      return null;
    }
    const valeur = valeur2;
    const modifier = (valeur) =>
      setValeur2(
        (prev) =>
          prev && {
            ...prev,
            ...valeur,
          },
      );
    const nonCanEdit = !canEdit;
    return (
      <>
        <ParametreSection
          icon={<Building2 size={16} />}
          title="Identité du cabinet"
          description="Ces informations apparaissent sur les ordonnances, factures et certificats."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField
              label="Nom du cabinet"
              required
              error={objet.nom_cabinet}
              style={{
                gridColumn: isMobile3 ? undefined : "1 / -1",
              }}
            >
              <TextInput
                value={valeur.nom_cabinet}
                onChange={(nomCabinet) =>
                  modifier({
                    nom_cabinet: nomCabinet,
                  })
                }
                disabled={nonCanEdit}
                hasError={!!objet.nom_cabinet}
                placeholder="Cabinet Médical Al-Chifa"
                icon={<Building2 size={14} />}
              />
            </ParametreField>
            <ParametreField
              label="Adresse"
              hint="Rue, commune, wilaya"
              style={{
                gridColumn: isMobile3 ? undefined : "1 / -1",
              }}
            >
              <TextInput
                value={valeur.adresse}
                onChange={(adresse) =>
                  modifier({
                    adresse,
                  })
                }
                disabled={nonCanEdit}
                icon={<MapPin size={14} />}
              />
            </ParametreField>
            <ParametreField
              label="Ville"
              hint="Imprimée avant la date sur l'ordonnance (ex : Alger, 22 octobre 2026)"
            >
              <TextInput
                value={valeur.ville}
                onChange={(ville) =>
                  modifier({
                    ville,
                  })
                }
                disabled={nonCanEdit}
                placeholder="Alger"
                icon={<MapPin size={14} />}
              />
            </ParametreField>
            <ParametreField label="Téléphone">
              <TextInput
                value={valeur.telephone}
                onChange={(telephone) =>
                  modifier({
                    telephone,
                  })
                }
                disabled={nonCanEdit}
                icon={<Phone size={14} />}
              />
            </ParametreField>
            <ParametreField label="E-mail" error={objet.email}>
              <TextInput
                value={valeur.email}
                onChange={(email) =>
                  modifier({
                    email,
                  })
                }
                disabled={nonCanEdit}
                hasError={!!objet.email}
                icon={<Mail size={14} />}
              />
            </ParametreField>
            <ParametreField label="Site web">
              <TextInput
                value={valeur.site_web}
                onChange={(siteWeb) =>
                  modifier({
                    site_web: siteWeb,
                  })
                }
                disabled={nonCanEdit}
                icon={<Globe size={14} />}
              />
            </ParametreField>
            <ParametreField label="Numéro fiscal (NIF)">
              <TextInput
                value={valeur.numero_fiscal}
                onChange={(numeroFiscal) =>
                  modifier({
                    numero_fiscal: numeroFiscal,
                  })
                }
                disabled={nonCanEdit}
                icon={<Hash size={14} />}
              />
            </ParametreField>
            <ParametreField
              label="Description"
              style={{
                gridColumn: isMobile3 ? undefined : "1 / -1",
              }}
            >
              <TextArea
                value={valeur.description}
                onChange={(description) =>
                  modifier({
                    description,
                  })
                }
                disabled={nonCanEdit}
                rows={2}
                placeholder="Présentation courte du cabinet…"
              />
            </ParametreField>
          </FieldGrid>
        </ParametreSection>
      </>
    );
  };
  const renderGeneral = () => {
    if (!valeur3) {
      return null;
    }
    const valeur = valeur3;
    const modifier = (valeur) =>
      setValeur3(
        (prev) =>
          prev && {
            ...prev,
            ...valeur,
          },
      );
    const nonCanEdit = !canEdit;
    return (
      <>
        <ParametreSection
          icon={<Globe size={16} />}
          title="Localisation"
          description="Langue, devise et formats utilisés dans toute l’application."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField label="Langue de l’interface">
              <Select
                value={valeur.langue}
                onChange={(langue) =>
                  modifier({
                    langue,
                  })
                }
                options={OPTIONS_LANGUES}
                disabled={nonCanEdit}
                isMobile={isMobile3}
              />
            </ParametreField>
            <ParametreField label="Devise">
              <Select
                value={valeur.devise}
                onChange={(devise) =>
                  modifier({
                    devise,
                  })
                }
                options={OPTIONS_DEVISES}
                disabled={nonCanEdit}
                isMobile={isMobile3}
              />
            </ParametreField>
            <ParametreField label="Format de date">
              <Select
                value={valeur.format_date}
                onChange={(formatDate2) =>
                  modifier({
                    format_date: formatDate2,
                  })
                }
                options={OPTIONS_FORMATS_DATE}
                disabled={nonCanEdit}
                isMobile={isMobile3}
              />
            </ParametreField>
            <ParametreField label="Fuseau horaire">
              <Select
                value={valeur.fuseau_horaire}
                onChange={(fuseauHoraire) =>
                  modifier({
                    fuseau_horaire: fuseauHoraire,
                  })
                }
                options={OPTIONS_FUSEAUX}
                disabled={nonCanEdit}
                isMobile={isMobile3}
              />
            </ParametreField>
          </FieldGrid>
        </ParametreSection>
        <ParametreSection
          icon={<Clock size={16} />}
          title={"Horaires & rendez-vous"}
          description="Amplitude d’ouverture et durée par défaut des créneaux."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField label="Heure d’ouverture">
              <TextInput
                type="time"
                value={valeur.heure_ouverture}
                onChange={(heureOuverture) =>
                  modifier({
                    heure_ouverture: heureOuverture,
                  })
                }
                disabled={nonCanEdit}
              />
            </ParametreField>
            <ParametreField
              label="Heure de fermeture"
              error={objet2.heure_fermeture}
            >
              <TextInput
                type="time"
                value={valeur.heure_fermeture}
                onChange={(heureFermeture) =>
                  modifier({
                    heure_fermeture: heureFermeture,
                  })
                }
                disabled={nonCanEdit}
                hasError={!!objet2.heure_fermeture}
              />
            </ParametreField>
            <ParametreField
              label="Durée d’un rendez-vous"
              hint="Valeur par défaut proposée lors de la prise de rendez-vous."
              error={objet2.duree_rdv_defaut}
            >
              <NumberInput
                value={valeur.duree_rdv_defaut}
                onChange={(dureeRdvDefaut) =>
                  modifier({
                    duree_rdv_defaut: dureeRdvDefaut,
                  })
                }
                min={5}
                max={240}
                step={5}
                suffix="minutes"
                disabled={nonCanEdit}
                hasError={!!objet2.duree_rdv_defaut}
              />
            </ParametreField>
          </FieldGrid>
        </ParametreSection>
      </>
    );
  };
  const renderImpression = () => {
    const nonCanEdit = !canEdit;
    const modifier =
      !Number.isInteger(ordonnanceNumeroDebut) ||
      ordonnanceNumeroDebut < 1 ||
      ordonnanceNumeroDebut > 999999
        ? "Numéro entier attendu entre 1 et 999 999."
        : undefined;
    return (
      <>
        <ParametreSection
          icon={<Hash size={16} />}
          title="Numérotation des ordonnances"
          description="Chaque ordonnance finalisée reçoit un numéro de série unique, imprimé en haut du document."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField
              label="Numéro de départ"
              hint="Premier numéro de la séquence — la numérotation ne revient jamais en arrière."
              error={modifier}
            >
              <NumberInput
                value={ordonnanceNumeroDebut}
                onChange={setOrdonnanceNumeroDebut}
                min={1}
                max={999999}
                step={1}
                disabled={nonCanEdit}
                hasError={!!modifier}
              />
            </ParametreField>
            <ParametreField
              label="Aperçu"
              hint="Format imprimé sur l’ordonnance."
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: "var(--btn-h-md)",
                  padding: "0 var(--spacing-3)",
                  border: "1.5px dashed var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  background: "var(--color-surface)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "var(--text-md)",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                  color: "var(--color-text)",
                }}
              >
                {formatNumero(Math.max(1, Math.trunc(ordonnanceNumeroDebut)))}
              </div>
            </ParametreField>
          </FieldGrid>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--spacing-2)",
              marginTop: "var(--spacing-3)",
              padding: "var(--spacing-2) var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              background: "var(--color-primary-light)",
              color: "var(--color-text-secondary)",
              fontSize: "var(--text-sm)",
              lineHeight: "var(--leading-snug)",
            }}
          >
            <Info
              size={14}
              style={{
                flexShrink: 0,
                marginTop: 1,
                color: "var(--color-primary)",
              }}
              aria-hidden="true"
            />
            <span>
              Le numéro comporte 6 chiffres (N°000001). Si des ordonnances
              portent déjà un numéro supérieur, la séquence reprend après le
              dernier numéro utilisé — un numéro n’est jamais réattribué.
            </span>
          </div>
        </ParametreSection>
      </>
    );
  };
  const renderSecurite = () => {
    if (!valeur4) {
      return null;
    }
    const valeur = valeur4;
    const modifier = (valeur) =>
      setValeur4(
        (prev) =>
          prev && {
            ...prev,
            ...valeur,
          },
      );
    const nonCanEdit = !canEdit;
    return (
      <>
        <ParametreSection
          icon={<KeyRound size={16} />}
          title={"Mots de passe & sessions"}
          description="Politique d’authentification appliquée à tous les comptes du cabinet. Les mots de passe n’expirent jamais."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField
              label="Délai d’inactivité"
              hint="Déconnexion automatique après cette période sans action."
              error={objet3.timeout_inactivite_min}
            >
              <NumberInput
                value={valeur.timeout_inactivite_min}
                onChange={(timeoutInactiviteMin) =>
                  modifier({
                    timeout_inactivite_min: timeoutInactiviteMin,
                  })
                }
                min={1}
                max={120}
                suffix="minutes"
                disabled={nonCanEdit}
                hasError={!!objet3.timeout_inactivite_min}
              />
            </ParametreField>
            <ParametreField
              label="Sessions simultanées — médecin"
              hint="Un même compte médecin peut être connecté sur 2 appareils ou navigateurs en même temps (ex. ordinateur du cabinet + tablette). Au-delà, la connexion supplémentaire est refusée."
              error={objet3.sessions_max_medecin}
            >
              <NumberInput
                value={valeur.sessions_max_medecin}
                onChange={(sessionsMaxMedecin) =>
                  modifier({
                    sessions_max_medecin: sessionsMaxMedecin,
                  })
                }
                min={1}
                max={10}
                suffix="sessions"
                disabled={nonCanEdit}
                hasError={!!objet3.sessions_max_medecin}
              />
            </ParametreField>
            <ParametreField
              label="Sessions simultanées — propriétaire"
              hint="Le compte propriétaire (administrateur du cabinet) peut ouvrir 3 sessions simultanées (ex. ordinateur, tablette et téléphone). Au-delà, la connexion supplémentaire est refusée."
              error={objet3.sessions_max_proprietaire}
            >
              <NumberInput
                value={valeur.sessions_max_proprietaire}
                onChange={(sessionsMaxProprietaire) =>
                  modifier({
                    sessions_max_proprietaire: sessionsMaxProprietaire,
                  })
                }
                min={1}
                max={10}
                suffix="sessions"
                disabled={nonCanEdit}
                hasError={!!objet3.sessions_max_proprietaire}
              />
            </ParametreField>
          </FieldGrid>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--spacing-2)",
              marginTop: "var(--spacing-3)",
              padding: "var(--spacing-2) var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              background: "var(--color-primary-light)",
              border: "1px solid var(--color-primary-xl)",
              color: "var(--color-primary-darker)",
              fontSize: "var(--text-sm)",
              lineHeight: "var(--leading-snug)",
            }}
          >
            <Info
              size={14}
              style={{
                flexShrink: 0,
                marginTop: 2,
              }}
              aria-hidden="true"
            />
            <span>
              Une « session » = un appareil ou un navigateur connecté avec le
              même compte. Ces limites ne réduisent pas le nombre de médecins du
              cabinet : chaque médecin utilise son propre compte. Le
              propriétaire dispose d’une session supplémentaire pour administrer
              le cabinet depuis un autre poste sans fermer sa session de
              consultation.
            </span>
          </div>
        </ParametreSection>
        <ParametreSection
          icon={<Archive size={16} />}
          title={"Archivage & conservation"}
          description="Durées légales de conservation des dossiers patients."
          isMobile={isMobile3}
        >
          <FieldGrid isMobile={isMobile3}>
            <ParametreField
              label="Seuil d’archivage"
              hint="Un dossier sans activité depuis cette durée est archivé."
              error={objet3.archivage_seuil_annees}
            >
              <NumberInput
                value={valeur.archivage_seuil_annees}
                onChange={(archivageSeuilAnnees) =>
                  modifier({
                    archivage_seuil_annees: archivageSeuilAnnees,
                  })
                }
                min={1}
                max={50}
                suffix="ans"
                disabled={nonCanEdit}
                hasError={!!objet3.archivage_seuil_annees}
              />
            </ParametreField>
            <ParametreField
              label="Conservation du dossier"
              hint="Doit être supérieure ou égale au seuil d’archivage."
              error={objet3.retention_dossier_annees}
            >
              <NumberInput
                value={valeur.retention_dossier_annees}
                onChange={(retentionDossierAnnees) =>
                  modifier({
                    retention_dossier_annees: retentionDossierAnnees,
                  })
                }
                min={1}
                max={50}
                suffix="ans"
                disabled={nonCanEdit}
                hasError={!!objet3.retention_dossier_annees}
              />
            </ParametreField>
          </FieldGrid>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--spacing-2)",
              marginTop: "var(--spacing-3)",
              padding: "var(--spacing-2) var(--spacing-3)",
              borderRadius: "var(--radius-md)",
              background: "var(--color-primary-light)",
              border: "1px solid var(--color-primary-xl)",
              color: "var(--color-primary-darker)",
              fontSize: "var(--text-sm)",
              lineHeight: "var(--leading-snug)",
            }}
          >
            <Info
              size={14}
              style={{
                flexShrink: 0,
                marginTop: 2,
              }}
              aria-hidden="true"
            />
            <span>
              Les dossiers archivés restent consultables. La suppression
              définitive n’est possible qu’après la durée de conservation
              configurée ici.
            </span>
          </div>
        </ParametreSection>
      </>
    );
  };
  const renderPaiements = () => {
    if (!valeur5) {
      return null;
    }
    const nonCanEdit = !canEdit;
    return (
      <>
        <ParametreSection
          icon={<CreditCard size={16} />}
          title="Modes de paiement"
          description="Moyens acceptés à la caisse et mode proposé par défaut."
          isMobile={isMobile3}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-3)",
              padding: "var(--spacing-3)",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--color-border-subtle)",
              background: "var(--color-surface)",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 38,
                height: 38,
                borderRadius: "var(--radius-md)",
                background: "var(--color-primary-subtle, #eff6ff)",
                border: "1px solid var(--color-primary-border, #bfdbfe)",
                color: "var(--color-primary)",
                flexShrink: 0,
              }}
            >
              <Banknote size={18} />
            </span>
            <div
              style={{
                flex: 1,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  fontSize: "var(--text-md)",
                  fontWeight: 800,
                  color: "var(--color-text)",
                }}
              >
                Espèces
              </div>
              <div
                style={{
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-muted)",
                }}
              >
                Cash · seul moyen de paiement accepté à la caisse
              </div>
            </div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 8px",
                borderRadius: "var(--radius-full)",
                background: "var(--color-success-bg)",
                color: "var(--color-success)",
                border: "1px solid var(--color-success-border)",
                fontSize: 11,
                fontWeight: 800,
                whiteSpace: "nowrap",
              }}
            >
              <Check size={12} aria-hidden="true" />
              {" Actif"}
            </span>
          </div>
          <div
            style={{
              marginTop: "var(--spacing-3)",
              maxWidth: isMobile3 ? undefined : 340,
            }}
          >
            <ParametreField
              label="Mode par défaut"
              hint="Présélectionné à l’encaissement."
            >
              <Select
                value={valeur5.defaut}
                onChange={() => {}}
                options={[
                  {
                    value: "especes",
                    label: LIBELLES_MODES_PAIEMENT.especes,
                  },
                ]}
                disabled={nonCanEdit}
                isMobile={isMobile3}
              />
            </ParametreField>
          </div>
        </ParametreSection>
      </>
    );
  };
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        padding: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
        gap: isMobile3 ? "var(--spacing-2)" : "var(--spacing-3)",
      }}
    >
      <div
        style={{
          flexShrink: 0,
        }}
      >
        <Tabs
          tabs={ONGLETS_PARAMETRES}
          activeId={activeId}
          onChange={(valeur) => setActiveId(valeur)}
          isMobile={isMobile3}
          variant="folder"
          padded={!isMobile3}
        />
      </div>
      {!canEdit && !chargement && (
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-2)",
            padding: "var(--spacing-2) var(--spacing-4)",
            background: "var(--color-warn-bg)",
            borderBottom: "1px solid var(--color-warn-border)",
            color: "var(--color-warn-dark)",
            fontSize: "var(--text-sm)",
            fontWeight: 600,
          }}
        >
          <Lock size={14} aria-hidden="true" />
          Lecture seule — seul le médecin propriétaire peut modifier les
          paramètres du cabinet.
        </div>
      )}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          background: "var(--color-white)",
          padding: isMobile3 ? "var(--spacing-3)" : "var(--spacing-4)",
        }}
      >
        {chargement ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-3)",
            }}
          >
            {[0, 1, 2].map((item) => (
              <Skeleton
                key={item}
                width="100%"
                height={isMobile3 ? 140 : 180}
                variant="rect"
              />
            ))}
          </div>
        ) : message ? (
          <EmptyState
            icon={<TriangleAlert size={20} />}
            title="Chargement impossible"
            body={message}
            action={{
              label: "Réessayer",
              onClick: () => {
                chargerConfiguration();
              },
              icon: <RotateCcw size={13} />,
            }}
          />
        ) : (
          <>
            {activeId === "cabinet" && renderCabinet()}
            {activeId === "general" && renderGeneral()}
            {activeId === "impression" && renderImpression()}
            {activeId === "securite" && renderSecurite()}
            {activeId === "paiements" && renderPaiements()}
          </>
        )}
      </div>
      {!chargement && !message && canEdit && (
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "var(--spacing-2)",
            padding: isMobile3
              ? "var(--spacing-2) var(--spacing-3)"
              : "var(--spacing-3) var(--spacing-4)",
            borderTop: "1px solid var(--color-border)",
            background: "var(--color-white)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-1)",
              fontSize: "var(--text-sm)",
              fontWeight: 600,
              color: nonNonNonResultat5
                ? "var(--color-warn-dark)"
                : "var(--color-text-faint)",
            }}
          >
            {nonNonNonResultat5 ? (
              <>
                <TriangleAlert size={13} aria-hidden="true" />
                Modifications non enregistrées
              </>
            ) : (
              <>
                <Check size={13} aria-hidden="true" />À jour
              </>
            )}
          </div>
          <div
            style={{
              display: "flex",
              gap: "var(--spacing-2)",
              marginLeft: "auto",
            }}
          >
            <Button
              variant="secondary"
              size={isMobile3 ? "sm" : "md"}
              icon={<RotateCcw size={13} />}
              onClick={handleClick2}
              disabled={!nonNonNonResultat5 || enregistrementOnglet !== null}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              size={isMobile3 ? "sm" : "md"}
              icon={<Save size={14} />}
              onClick={handleClick}
              loading={enregistrementOnglet === activeId}
              disabled={!nonNonNonResultat5 || enregistrementOnglet !== null}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
