import { ShieldAlert } from "lucide-react";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { ConsultationPage } from "../features/consultation/ConsultationPage.jsx";
import { ListesConsultationPage } from "../features/listes-consultation/ListesConsultationPage.jsx";
import { MonEspacePage } from "../features/mon-espace/MonEspacePage.jsx";
import { ParametresPage } from "../features/parametres/ParametresPage.jsx";
import { DossierPatientPage } from "../features/patients/DossierPatientPage.jsx";
import { PatientsPage } from "../features/patients/PatientsPage.jsx";
import { UtilisateursPage } from "../features/utilisateurs/UtilisateursPage.jsx";
import { AgendaPage } from "../features/agenda/AgendaPage.jsx";
import { SalleAttentePage } from "../features/agenda/SalleAttentePage.jsx";
import { FinancesPage } from "../features/finances/FinancesPage.jsx";

export function renderPage(
  valeur,
  personne,
  OpenDossier,
  Back,
  NouvelleConsultation,
  onRetourDossier,
  Facturer,
  isMobile,
  onNavigate,
) {
  switch (valeur.route) {
    case "Patients":
      return <PatientsPage onOpenDossier={OpenDossier} />;
    case "Dossier":
      return valeur.patientId ? (
        <DossierPatientPage
          patientId={valeur.patientId}
          onBack={Back}
          medecinId={personne.medecinId}
          currentUserName={`${personne.prenom} ${personne.nom}`}
          canVoirAntecedents={
            personne.permissions.has("*") ||
            personne.permissions.has("antecedents.voir")
          }
          canVoirAllergies={
            personne.permissions.has("*") ||
            personne.permissions.has("allergies.voir")
          }
          onNouvelleConsultation={NouvelleConsultation}
          initialOnglet={valeur.ouvrirFacturation ? "facturation" : undefined}
        />
      ) : null;
    case "Visite":
      return valeur.patientId ? (
        <ConsultationPage
          patientId={valeur.patientId}
          medecinId={personne.medecinId}
          specialiteId={personne.specialiteId}
          currentUserName={`${personne.prenom} ${personne.nom}`}
          consultationId={valeur.consultationId}
          rdvId={valeur.rdvId}
          onBack={() => onRetourDossier(valeur.patientId)}
          onTerminee={() => onRetourDossier(valeur.patientId)}
          onFacturer={Facturer}
        />
      ) : null;
    case "Utilisateurs":
      return personne.estProprietaire ? (
        <UtilisateursPage isMobile={isMobile} />
      ) : (
        <EmptyState
          icon={<ShieldAlert size={20} />}
          title="Accès réservé au propriétaire"
          body="La gestion des comptes et des permissions est réservée au médecin propriétaire du cabinet."
        />
      );
    case "Parametres":
      return personne.estProprietaire ? (
        <ParametresPage
          canEdit={personne.estProprietaire}
          isMobile={isMobile}
        />
      ) : (
        <EmptyState
          icon={<ShieldAlert size={20} />}
          title="Accès réservé au propriétaire"
          body="La configuration du cabinet est réservée au médecin propriétaire."
        />
      );
    case "ListesConsultation":
      return (
        <ListesConsultationPage
          medecinId={personne.medecinId}
          specialiteId={personne.specialiteId}
          nomSpecialite={personne.nomSpecialite}
          isMobile={isMobile}
        />
      );
    case "Agenda":
      return (
        <AgendaPage
          medecinId={personne.medecinId}
          onNavigate={onNavigate}
          isMobile={isMobile}
        />
      );
    case "SalleAttente":
      return (
        <SalleAttentePage onNavigate={onNavigate} isMobile={isMobile} />
      );
    case "Finances":
      return personne.permissions.has("*") ||
        personne.permissions.has("caisse.voir") ||
        personne.permissions.has("compta.voir_perso") ? (
        <FinancesPage isMobile={isMobile} />
      ) : (
        <EmptyState
          icon={<ShieldAlert size={20} />}
          title="Accès finances restreint"
          body="La consultation des finances nécessite la permission de caisse du cabinet."
        />
      );
    case "MonEspace":
      return (
        <MonEspacePage
          utilisateurId={personne.utilisateurId}
          medecinId={personne.medecinId}
          nomComplet={`${personne.prenom} ${personne.nom}`}
          email={personne.email}
          roleLabel={
            personne.estProprietaire
              ? "Propriétaire"
              : personne.role === "medecin"
                ? "Médecin"
                : "Assistant"
          }
          nomSpecialite={personne.nomSpecialite}
          estProprietaire={personne.estProprietaire}
          isMobile={isMobile}
          onOpenParametres={
            personne.estProprietaire
              ? () =>
                  onNavigate({
                    route: "Parametres",
                  })
              : undefined
          }
        />
      );
    default:
      valeur.route;
      return null;
  }
}
