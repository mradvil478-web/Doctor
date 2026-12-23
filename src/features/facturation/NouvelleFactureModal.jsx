import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CopyPlus,
  LoaderCircle,
  PenLine,
  Plus,
  Receipt,
  Settings2,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useToast } from "../../components/ui/Toast.jsx";
import { facturationApi } from "../../services/facturationApi.js";
import { paiementsApi } from "../../services/paiementsApi.js";
import {
  MODES_PAIEMENT,
  MODES_PAIEMENT_ACTIFS,
  formatMontant,
} from "../../utils/facturation.js";

const factureButtonBase = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-1)",
  height: "var(--btn-h-md)",
  borderRadius: "var(--radius-md)",
  fontFamily: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontSize: "var(--text-base)",
  border: "none",
  flexShrink: 0,
};

const facturePrimaryButton = {
  ...factureButtonBase,
  padding: "0 var(--spacing-4)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

const factureSecondaryButton = {
  ...factureButtonBase,
  padding: "0 var(--spacing-3)",
  border: "1px solid var(--color-border)",
  background: "var(--color-white)",
  color: "var(--color-text-secondary)",
};

const factureSmallButton = {
  ...factureButtonBase,
  height: "var(--btn-h-sm)",
  padding: "0 var(--spacing-2)",
  fontSize: "var(--text-sm)",
  background: "var(--color-primary)",
  color: "var(--color-white)",
};

function getFactureInputStyle() {
  return {
    width: "100%",
    height: "var(--btn-h-md)",
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--color-border)",
    background: "var(--color-white)",
    padding: "0 var(--spacing-2)",
    fontFamily: "inherit",
    fontSize: "var(--text-base)",
    color: "var(--color-text)",
    outline: "none",
    boxSizing: "border-box",
  };
}

const FactureLabel = ({ children }) => (
  <div
    style={{
      fontSize: "var(--text-xs)",
      fontWeight: 700,
      textTransform: "uppercase",
      letterSpacing: "0.05em",
      color: "var(--color-text-faint)",
      marginBottom: 4,
    }}
  >
    {children}
  </div>
);

export const NouvelleFactureModal = ({
  patientId,
  patientNom,
  medecinId,
  consultationId,
  numeroConsultation,
  onClose,
  onCreated,
}) => {
  const toast = useToast();
  const [actesMedecin, setActesMedecin] = useState([]);
  const [lignes, setLignes] = useState([
    {
      designation: "Consultation",
      quantite: 1,
      prix: 2000,
    },
  ]);
  const [mesActesOuvert, setMesActesOuvert] = useState(false);
  const [acte, setActe] = useState(null);
  const [codeActe, setCodeActe] = useState("");
  const [nomActe, setNomActe] = useState("");
  const [tarifBase, setTarifBase] = useState("");
  const [enregistrementActe, setEnregistrementActe] = useState(false);
  const [checked, setChecked] = useState(true);
  const [modePaiement, setModePaiement] = useState("especes");
  const [montantSaisi, setMontantSaisi] = useState("");
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const chargerActesMedecin = useCallback(async () => {
    try {
      const actesMedecin = await facturationApi.getActesMedecin(medecinId);
      setActesMedecin(actesMedecin);
      return actesMedecin;
    } catch {
      return [];
    }
  }, [medecinId]);
  useEffect(() => {
    let annule = false;
    chargerActesMedecin()
      .then((resultat) => {
        if (annule || !resultat.length) {
          return;
        }
        const item =
          resultat.find(
            (medecin) =>
              medecin.medecin_id === medecinId &&
              medecin.code_acte === "CONS-MG",
          ) ??
          resultat.find(
            (acte) =>
              acte.medecin_id === medecinId &&
              /consultation/i.test(acte.nom_acte),
          ) ??
          resultat.find((item) => item.code_acte === "CONS-MG") ??
          resultat.find((acte) => /consultation/i.test(acte.nom_acte)) ??
          resultat.find((medecin) => medecin.medecin_id === medecinId) ??
          resultat[0];
        if (item) {
          setLignes([
            {
              acte_id: item.acte_id,
              designation: item.nom_acte,
              quantite: 1,
              prix: item.tarif_base,
            },
          ]);
        }
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [chargerActesMedecin, medecinId]);
  const valeur = useMemo(
    () =>
      lignes.reduce(
        (acc, item) =>
          acc + (Number(item.quantite) || 0) * (Number(item.prix) || 0),
        0,
      ),
    [lignes],
  );
  const valeur2 = valeur;
  const valeur3 = montantSaisi === "" ? valeur2 : Number(montantSaisi) || 0;
  const actesMedecinFiltres = actesMedecin.filter(
    (medecin) => medecin.medecin_id === medecinId,
  );
  const actesMedecinFiltres2 = actesMedecin.filter(
    (medecin) => medecin.medecin_id !== medecinId,
  );
  const handleClick = () => {
    setActe(null);
    setCodeActe("");
    setNomActe("");
    setTarifBase("");
  };
  const modifierActe = (acte) => {
    setActe(acte);
    setCodeActe(acte.code_acte ?? "");
    setNomActe(acte.nom_acte);
    setTarifBase(String(Number(acte.tarif_base) || 0));
  };
  const dupliquerActe = (acte) => {
    setActe(null);
    setCodeActe(acte.code_acte ?? "");
    setNomActe(acte.nom_acte);
    setTarifBase(String(Number(acte.tarif_base) || 0));
  };
  const lancerCreerActe = async () => {
    const nomActe2 = nomActe.trim();
    const tarifBase2 = Number(tarifBase);
    if (!nomActe2) {
      toast.error("Acte incomplet", "Le nom de l’acte est requis.");
      return;
    }
    if (!Number.isFinite(tarifBase2) || tarifBase2 < 0) {
      toast.error("Tarif invalide", "Le tarif doit être positif ou nul.");
      return;
    }
    try {
      setEnregistrementActe(true);
      const objet = {
        medecin_id: medecinId,
        code_acte: codeActe.trim() || undefined,
        nom_acte: nomActe2,
        tarif_base: tarifBase2,
        remboursable: false,
      };
      if (acte) {
        await facturationApi.modifierActe(acte.acte_id, objet);
      } else {
        await facturationApi.creerActe(objet);
      }
      await chargerActesMedecin();
      handleClick();
      toast.success(
        acte ? "Acte personnel mis à jour." : "Acte ajouté à votre liste.",
      );
    } catch (error) {
      toast.error("Acte non enregistré", error.message);
    } finally {
      setEnregistrementActe(false);
    }
  };
  const supprimerActe = async (acte2) => {
    try {
      await facturationApi.supprimerActe(acte2.acte_id);
      await chargerActesMedecin();
      if (acte?.acte_id === acte2.acte_id) {
        handleClick();
      }
      toast.success("Acte retiré de votre liste.");
    } catch (error) {
      toast.error("Suppression impossible", error.message);
    }
  };
  const ajouterActe = (acteId) => {
    const item = actesMedecin.find((acte) => acte.acte_id === acteId);
    if (item) {
      setLignes((prev) => [
        ...prev,
        {
          acte_id: item.acte_id,
          designation: item.nom_acte,
          quantite: 1,
          prix: item.tarif_base,
        },
      ]);
    }
  };
  const handleClick2 = async () => {
    const lignesFiltres = lignes.filter((ligne) => ligne.designation.trim());
    if (!lignesFiltres.length) {
      toast.error("Aucune ligne", "Ajoutez au moins un acte à facturer.");
      return;
    }
    if (checked && valeur3 > valeur2) {
      toast.error(
        "Montant invalide",
        "Le montant encaissé dépasse le total de la facture.",
      );
      return;
    }
    setEnvoiEnCours(true);
    try {
      const facture = await facturationApi.creerFacture({
        patient_id: patientId,
        medecin_id: medecinId,
        consultation_id: consultationId,
        lignes: lignesFiltres.map((ligne) => ({
          acte_id: ligne.acte_id,
          designation: ligne.designation.trim(),
          quantite: Math.max(1, Number(ligne.quantite) || 1),
          prix_unitaire_ht: Math.max(0, Number(ligne.prix) || 0),
        })),
      });
      if (checked && valeur3 > 0) {
        await paiementsApi.enregistrerPaiement({
          facture_id: facture.facture_id,
          patient_id: patientId,
          montant_paye: valeur3,
          mode_paiement: modePaiement,
          reference_paiement: undefined,
        });
        const libelleStatut =
          valeur3 >= valeur2
            ? "payée"
            : "partielle — reste dû " + formatMontant(valeur2 - valeur3);
        onCreated(
          `Facture ${facture.numero_facture} créée et encaissée (${MODES_PAIEMENT[modePaiement].label}, ${formatMontant(valeur3)}) — statut ${libelleStatut}.`,
        );
      } else {
        onCreated(
          `Facture ${facture.numero_facture} créée (${formatMontant(valeur2)}) — en attente de paiement.`,
        );
      }
    } catch (error) {
      toast.error(
        "Erreur",
        `Impossible d'enregistrer la facturation : ${error.message}`,
      );
    } finally {
      setEnvoiEnCours(false);
    }
  };
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--spacing-4)",
      }}
    >
      <div
        onClick={envoiEnCours ? undefined : onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          backdropFilter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 640,
          maxHeight: "92vh",
          background: "var(--color-white)",
          borderRadius: "var(--radius-xl, 16px)",
          boxShadow: "var(--shadow-xl)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-3)",
            padding: "var(--spacing-4)",
            borderBottom: "1px solid var(--color-border-subtle)",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              borderRadius: "var(--radius-md)",
              background: "var(--color-primary-subtle, #eff6ff)",
              border: "1px solid var(--color-primary-border, #bfdbfe)",
              flexShrink: 0,
            }}
          >
            <Receipt
              size={16}
              style={{
                color: "var(--color-primary)",
              }}
            />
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
              Nouvelle facturation
            </div>
            <div
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-faint)",
                marginTop: 1,
              }}
            >
              {"Consultation "}
              {numeroConsultation ?? ""}
              {" — "}
              {patientNom}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={envoiEnCours}
            aria-label="Fermer"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: "transparent",
              color: "var(--color-text-faint)",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>
        <div
          style={{
            padding: "var(--spacing-4)",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-4)",
          }}
        >
          <div>
            <FactureLabel>Actes facturés</FactureLabel>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-2)",
              }}
            >
              {lignes.map((ligne, index) => (
                <div
                  key={index}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 64px 110px 96px 30px",
                    gap: "var(--spacing-2)",
                    alignItems: "center",
                  }}
                >
                  <input
                    value={ligne.designation}
                    onChange={(event) =>
                      setLignes((prev) =>
                        prev.map((item, index2) =>
                          index2 === index
                            ? {
                                ...item,
                                designation: event.target.value,
                              }
                            : item,
                        ),
                      )
                    }
                    placeholder="Désignation"
                    style={getFactureInputStyle()}
                    aria-label="Désignation"
                  />
                  <input
                    value={ligne.quantite}
                    type="number"
                    min={1}
                    onChange={(event) =>
                      setLignes((prev) =>
                        prev.map((item, index2) =>
                          index2 === index
                            ? {
                                ...item,
                                quantite: Number(event.target.value),
                              }
                            : item,
                        ),
                      )
                    }
                    style={{
                      ...getFactureInputStyle(),
                      textAlign: "center",
                    }}
                    aria-label="Quantité"
                  />
                  <input
                    value={ligne.prix || ""}
                    type="number"
                    min={0}
                    onChange={(event) =>
                      setLignes((prev) =>
                        prev.map((item, index2) =>
                          index2 === index
                            ? {
                                ...item,
                                prix: Number(event.target.value),
                              }
                            : item,
                        ),
                      )
                    }
                    placeholder="Prix DA"
                    style={{
                      ...getFactureInputStyle(),
                      textAlign: "right",
                    }}
                    aria-label="Prix unitaire en DA"
                  />
                  <span
                    style={{
                      fontSize: "var(--text-sm)",
                      fontWeight: 700,
                      color: "var(--color-text-secondary)",
                      textAlign: "right",
                    }}
                  >
                    {formatMontant(
                      (Number(ligne.quantite) || 0) * (Number(ligne.prix) || 0),
                    )}
                  </span>
                  <button
                    type="button"
                    aria-label="Retirer la ligne"
                    disabled={lignes.length === 1}
                    onClick={() =>
                      setLignes((prev) =>
                        prev.filter((item, index2) => index2 !== index),
                      )
                    }
                    style={{
                      ...factureSecondaryButton,
                      width: 30,
                      height: 30,
                      padding: 0,
                      opacity: lignes.length === 1 ? 0.4 : 1,
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                gap: "var(--spacing-2)",
                marginTop: "var(--spacing-2)",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                style={factureSmallButton}
                onClick={() =>
                  setLignes((prev) => [
                    ...prev,
                    {
                      designation: "",
                      quantite: 1,
                      prix: 0,
                    },
                  ])
                }
              >
                <Plus size={12} />
                {" Ligne libre"}
              </button>
              {actesMedecin.length > 0 && (
                <select
                  aria-label="Ajouter un acte du catalogue"
                  defaultValue=""
                  onChange={(event) => {
                    ajouterActe(event.target.value);
                    event.target.value = "";
                  }}
                  style={{
                    ...getFactureInputStyle(),
                    width: "auto",
                    cursor: "pointer",
                  }}
                >
                  <option value="" disabled>
                    Ajouter un acte…
                  </option>
                  {actesMedecinFiltres.length > 0 && (
                    <optgroup label="Mes actes">
                      {actesMedecinFiltres.map((acte) => (
                        <option key={acte.acte_id} value={acte.acte_id}>
                          {acte.nom_acte}
                          {" — "}
                          {formatMontant(acte.tarif_base)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {actesMedecinFiltres2.length > 0 && (
                    <optgroup
                      label={
                        actesMedecinFiltres.length > 0
                          ? "Catalogue du cabinet"
                          : "Actes"
                      }
                    >
                      {actesMedecinFiltres2.map((acte) => (
                        <option key={acte.acte_id} value={acte.acte_id}>
                          {acte.nom_acte}
                          {" — "}
                          {formatMontant(acte.tarif_base)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              )}
              <button
                type="button"
                style={factureSecondaryButton}
                onClick={() => setMesActesOuvert(true)}
              >
                <Settings2 size={13} />
                {" Gérer mes actes"}
              </button>
            </div>
          </div>
          {mesActesOuvert && (
            <div
              style={{
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "var(--radius-lg)",
                padding: "var(--spacing-3)",
                background: "var(--color-surface)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  marginBottom: "var(--spacing-2)",
                }}
              >
                <Settings2
                  size={15}
                  style={{
                    color: "var(--color-primary)",
                  }}
                />
                <div
                  style={{
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: "var(--text-base)",
                      color: "var(--color-text)",
                    }}
                  >
                    Mes actes à facturer
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-faint)",
                    }}
                  >
                    Liste et tarifs propres à ce médecin.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMesActesOuvert(false);
                    handleClick();
                  }}
                  aria-label="Fermer la gestion des actes"
                  style={{
                    display: "flex",
                    width: 28,
                    height: 28,
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "var(--color-text-faint)",
                  }}
                >
                  <X size={15} />
                </button>
              </div>
              {actesMedecinFiltres.length > 0 ? (
                actesMedecinFiltres.map((acte) => (
                  <div
                    key={acte.acte_id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-2)",
                      padding: "var(--spacing-2) 0",
                      borderBottom: "1px solid var(--color-border-subtle)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "var(--text-xs)",
                        fontWeight: 800,
                        color: "var(--color-primary)",
                        background: "var(--color-white)",
                        border: "1px solid var(--color-primary)",
                        borderRadius: "var(--radius-full)",
                        padding: "1px 7px",
                      }}
                    >
                      Mon acte
                    </span>
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          fontSize: "var(--text-sm)",
                          fontWeight: 700,
                          color: "var(--color-text)",
                        }}
                      >
                        {acte.nom_acte}
                      </div>
                      <div
                        style={{
                          fontSize: "var(--text-xs)",
                          color: "var(--color-text-faint)",
                        }}
                      >
                        {acte.code_acte ?? "Sans code"}
                        {" — "}
                        {formatMontant(acte.tarif_base)}
                      </div>
                    </div>
                    <button
                      type="button"
                      style={{
                        ...factureSmallButton,
                        background: "var(--color-white)",
                        color: "var(--color-primary)",
                        border: "1px solid var(--color-border)",
                      }}
                      onClick={() => modifierActe(acte)}
                    >
                      <PenLine size={12} />
                      {" Modifier"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Supprimer ${acte.nom_acte}`}
                      onClick={() => void supprimerActe(acte)}
                      style={{
                        ...factureSecondaryButton,
                        width: 30,
                        height: 30,
                        padding: 0,
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    fontSize: "var(--text-sm)",
                    color: "var(--color-text-faint)",
                    padding: "var(--spacing-2) 0",
                  }}
                >
                  Aucun acte personnel pour le moment.
                </div>
              )}
              {actesMedecinFiltres2.length > 0 && (
                <>
                  <FactureLabel>Partir d’un acte du cabinet</FactureLabel>
                  {actesMedecinFiltres2.map((acte) => (
                    <div
                      key={acte.acte_id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        padding: "3px 0",
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          fontSize: "var(--text-sm)",
                          color: "var(--color-text)",
                        }}
                      >
                        {acte.nom_acte}{" "}
                        <span
                          style={{
                            color: "var(--color-text-faint)",
                          }}
                        >
                          {"— "}
                          {formatMontant(acte.tarif_base)}
                        </span>
                      </div>
                      <button
                        type="button"
                        style={{
                          ...factureSmallButton,
                          background: "var(--color-white)",
                          color: "var(--color-primary)",
                          border: "1px solid var(--color-border)",
                        }}
                        onClick={() => dupliquerActe(acte)}
                      >
                        <CopyPlus size={12} />
                        {" Personnaliser"}
                      </button>
                    </div>
                  ))}
                </>
              )}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "110px 1fr 120px",
                  gap: "var(--spacing-2)",
                  marginTop: "var(--spacing-3)",
                }}
              >
                <div>
                  <FactureLabel>Code</FactureLabel>
                  <input
                    value={codeActe}
                    onChange={(event) => setCodeActe(event.target.value)}
                    placeholder="Optionnel"
                    style={getFactureInputStyle()}
                    aria-label="Code de l’acte"
                  />
                </div>
                <div>
                  <FactureLabel>Nom de l’acte *</FactureLabel>
                  <input
                    value={nomActe}
                    onChange={(event) => setNomActe(event.target.value)}
                    placeholder="Ex. Consultation de contrôle"
                    style={getFactureInputStyle()}
                    aria-label="Nom de l’acte"
                  />
                </div>
                <div>
                  <FactureLabel>Tarif (DA) *</FactureLabel>
                  <input
                    value={tarifBase}
                    onChange={(event) => setTarifBase(event.target.value)}
                    type="number"
                    min={0}
                    placeholder="0"
                    style={{
                      ...getFactureInputStyle(),
                      textAlign: "right",
                    }}
                    aria-label="Tarif en DA"
                  />
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "var(--spacing-2)",
                  marginTop: "var(--spacing-2)",
                }}
              >
                <button
                  type="button"
                  style={{
                    ...factureSmallButton,
                    opacity: enregistrementActe ? 0.7 : 1,
                  }}
                  disabled={enregistrementActe}
                  onClick={() => void lancerCreerActe()}
                >
                  {enregistrementActe ? (
                    <>
                      <LoaderCircle size={13} />
                      {" Enregistrement…"}
                    </>
                  ) : acte ? (
                    "Mettre à jour"
                  ) : (
                    "Ajouter à mes actes"
                  )}
                </button>
                {(acte || nomActe || codeActe || tarifBase) && (
                  <button
                    type="button"
                    style={{
                      ...factureSecondaryButton,
                      height: "var(--btn-h-sm)",
                    }}
                    onClick={handleClick}
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: "var(--spacing-3)",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text-faint)",
              }}
            >
              {"Sous-total des actes : "}
              <strong
                style={{
                  color: "var(--color-text)",
                }}
              >
                {formatMontant(valeur)}
              </strong>
            </div>
            <div
              style={{
                flex: 1,
              }}
            />
            <div
              style={{
                textAlign: "right",
              }}
            >
              <div
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-faint)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Total à payer
              </div>
              <div
                style={{
                  fontSize: "var(--text-xl, 20px)",
                  fontWeight: 800,
                  color: "var(--color-text)",
                }}
              >
                {formatMontant(valeur2)}
              </div>
            </div>
          </div>
          <div
            style={{
              border: "1px solid var(--color-border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "var(--spacing-3)",
              background: "var(--color-surface)",
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "var(--text-base)",
                color: "var(--color-text)",
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
                aria-label="Encaisser maintenant"
              />
              <Wallet
                size={14}
                style={{
                  color: "var(--color-primary)",
                }}
              />
              Encaisser maintenant
            </label>
            {checked && (
              <div
                style={{
                  display: "flex",
                  gap: "var(--spacing-2)",
                  marginTop: "var(--spacing-3)",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    flex: "1 1 160px",
                  }}
                >
                  <FactureLabel>Mode de paiement</FactureLabel>
                  <select
                    value={modePaiement}
                    onChange={(event) => setModePaiement(event.target.value)}
                    style={{
                      ...getFactureInputStyle(),
                      cursor: "pointer",
                    }}
                    aria-label="Mode de paiement"
                  >
                    {MODES_PAIEMENT_ACTIFS.map((item) => (
                      <option key={item} value={item}>
                        {MODES_PAIEMENT[item].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div
                  style={{
                    flex: "1 1 130px",
                  }}
                >
                  <FactureLabel>Montant encaissé (DA)</FactureLabel>
                  <input
                    value={montantSaisi === "" ? valeur2 || "" : montantSaisi}
                    type="number"
                    min={0}
                    max={valeur2}
                    onChange={(event) => setMontantSaisi(event.target.value)}
                    style={getFactureInputStyle()}
                    aria-label="Montant encaissé en dinars"
                  />
                </div>
              </div>
            )}
            {checked && valeur3 < valeur2 && valeur3 > 0 && (
              <div
                style={{
                  marginTop: "var(--spacing-2)",
                  fontSize: "var(--text-sm)",
                  color: "var(--color-warn)",
                  fontWeight: 600,
                }}
              >
                {"Encaissement partiel — reste dû : "}
                {formatMontant(valeur2 - valeur3)}
              </div>
            )}
            {!checked && (
              <div
                style={{
                  marginTop: "var(--spacing-2)",
                  fontSize: "var(--text-sm)",
                  color: "var(--color-text-faint)",
                }}
              >
                La facture restera « en attente » et pourra être encaissée plus
                tard depuis le dossier patient.
              </div>
            )}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: "var(--spacing-2)",
            justifyContent: "flex-end",
            padding: "var(--spacing-3) var(--spacing-4)",
            borderTop: "1px solid var(--color-border-subtle)",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            style={factureSecondaryButton}
            disabled={envoiEnCours}
            onClick={onClose}
          >
            Plus tard
          </button>
          <button
            type="button"
            style={{
              ...facturePrimaryButton,
              opacity: envoiEnCours ? 0.7 : 1,
            }}
            disabled={envoiEnCours}
            onClick={handleClick2}
          >
            {envoiEnCours ? (
              <>
                <LoaderCircle size={14} />
                {" Enregistrement…"}
              </>
            ) : checked ? (
              "Facturer et encaisser"
            ) : (
              "Enregistrer la facture"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
