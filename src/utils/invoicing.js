// Portage adapté de SmartClinic `lib/invoicing.ts` sur la facture Doctor
// (montant_total, montant_paye, statut, consultation_id, date_facture/date_echeance).
//
// Règles retenues de SmartClinic :
// - payé = montant borné à [0, total] (une saisie aberrante ne crée ni négatif ni trop-perçu) ;
// - reste = total − payé ;
// - le délai : une facture impayée dont l'échéance (ou, à défaut, la date) est passée
//   est « en_retard » — sans jamais déclarer en retard une facture annulée/brouillon ;
// - revenu INDIVIDUEL : chaque encaissement revient au médecin de la facture.
//   Aucun transfert au remplaçant/titulaire (règle AUDIT_REVENUS_INDIVIDUELS).

const arrondir = (v) => Math.round((Number(v) || 0) * 100) / 100;

export function paidOf(facture) {
  const total = arrondir(facture?.montant_total ?? facture?.total ?? 0);
  const amount = arrondir(facture?.montant_paye ?? facture?.paid ?? 0);
  return Math.max(0, Math.min(total, amount));
}

export function owedOf(facture) {
  return arrondir(arrondir(facture?.montant_total ?? facture?.total ?? 0) - paidOf(facture));
}

// "payee" | "partielle" | "en_attente" | "en_retard" — champ ADDITIONNEL `statut_detail`
// (le `statut` existant de l'API Doctor n'est pas modifié).
export function invoiceDetailStatus(facture, today) {
  const statut = String(facture?.statut ?? "").toLowerCase();
  if (/annul|brouillon|rembours/.test(statut)) return statut.includes("annul") ? "annulee" : "brouillon";
  const reste = owedOf(facture);
  if (reste <= 0) return "payee";
  const refToday = today ?? new Date().toISOString().slice(0, 10);
  const deadline = (facture.date_echeance || facture.date_facture || "").slice(0, 10);
  // Doctor : l'échéance explicite fait foi ; sans échéance, pas de retard automatique
  // (même prudence que SmartClinic pour ses factures de session).
  if (facture.date_echeance && deadline && deadline < refToday) return "en_retard";
  return paidOf(facture) > 0 ? "partielle" : "en_attente";
}

// Revenus individuels par médecin + totaux cabinet.
// Retourne : { nb_factures, total_facture, total_encaisse, total_reste, par_medecin:[...] }
export function resumeFinances(factures = [], depenses = []) {
  const parMedecin = new Map();
  const row = (medecinId) => {
    if (!parMedecin.has(medecinId)) {
      parMedecin.set(medecinId, {
        medecin_id: medecinId,
        nb_factures: 0, total_facture: 0, total_encaisse: 0, total_reste: 0,
        charges_depense: 0,
      });
    }
    return parMedecin.get(medecinId);
  };
  let totalFacture = 0, totalEncaisse = 0, totalReste = 0;
  for (const facture of factures ?? []) {
    const statut = String(facture.statut ?? "").toLowerCase();
    if (/annul|brouillon/.test(statut)) continue;
    const total = arrondir(facture.montant_total ?? facture.total ?? 0);
    const encaisse = paidOf(facture);
    const reste = arrondir(total - encaisse);
    totalFacture = arrondir(totalFacture + total);
    totalEncaisse = arrondir(totalEncaisse + encaisse);
    totalReste = arrondir(totalReste + reste);
    const r = row(facture.medecin_id ?? "—");
    r.nb_factures += 1;
    r.total_facture = arrondir(r.total_facture + total);
    r.total_encaisse = arrondir(r.total_encaisse + encaisse);
    r.total_reste = arrondir(r.total_reste + reste);
  }
  let totalDepenses = 0, totalDepensesVentilees = 0;
  for (const depense of depenses ?? []) {
    const montant = arrondir(depense.montant ?? depense.amount ?? 0);
    totalDepenses = arrondir(totalDepenses + montant);
    for (const alloc of depense.allocations ?? []) {
      const part = arrondir(alloc.montant ?? alloc.amount ?? 0);
      totalDepensesVentilees = arrondir(totalDepensesVentilees + part);
      row(alloc.medecin_id ?? alloc.doctorId).charges_depense =
        arrondir(row(alloc.medecin_id ?? alloc.doctorId).charges_depense + part);
    }
  }
  return {
    nb_factures: parMedecin.size ? (factures ?? []).filter((f) => !/annul|brouillon/i.test(String(f.statut ?? ""))).length : 0,
    total_facture: totalFacture,
    total_encaisse: totalEncaisse,
    total_reste: totalReste,
    total_depenses: totalDepenses,
    total_depenses_ventilees: totalDepensesVentilees,
    solde_estime: arrondir(totalEncaisse - totalDepenses),
    par_medecin: [...parMedecin.values()].sort((a, b) => b.total_encaisse - a.total_encaisse),
  };
}
