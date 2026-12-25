import { mockBilans } from "../../data/mock/examens.js";
import { mockFactures } from "../../data/mock/facturation.js";
import { mockOrdonnances } from "../../data/mock/ordonnances.js";
import { aujourdhui, decalerDate, decalerDateHeure, ok } from "../core.js";
import { db, utilisateurCourantId } from "../db.js";
import { toBilanAttente, toOrdonnanceResume, toRappelApi } from "../mappers.js";
import { get, patch, post, put } from "../router.js";

get("/api/v1/dashboard", () => {
  const resultat = aujourdhui();
  const nbRdvsFiltres = db.rdvs.filter(
    (rdv) => decalerDate(rdv.date_rdv) === resultat && rdv.statut !== "annulé",
  ).length;
  const consultationsJour = 4;
  const bilansFiltres = mockBilans.filter(
    (bilan) => (bilan.statut ?? "en_attente") === "en_attente",
  );
  return ok({
    stats: {
      consultations_jour: consultationsJour,
      rdv_jour: nbRdvsFiltres,
      bilans_en_attente: bilansFiltres.length,
      ca_jour: 18500,
      ca_mois: 412300,
      factures_impayees: mockFactures.filter(
        (facture) =>
          (facture.statut ?? "") !== "payee" &&
          (facture.statut ?? "") !== "payée",
      ).length,
    },
    rappels: db.rappels.slice(0, 8).map(toRappelApi),
    bilans: bilansFiltres.slice(0, 8).map(toBilanAttente),
    chroniques: mockOrdonnances.slice(0, 8).map(toOrdonnanceResume),
  });
});

get("/api/v1/dashboard/proprietaire", () =>
  ok({
    verrous_orphelins: [],
    caisses_non_cloturees: [],
  }),
);

get("/api/v1/notifications", (req) => {
  const lu = req.url.searchParams.get("lu");
  let notifications = db.notifications;
  if (lu === "false" || lu === "0") {
    notifications = notifications.filter((notification) => !notification.lu);
  }
  if (lu === "true" || lu === "1") {
    notifications = notifications.filter((notification) => notification.lu);
  }
  notifications = notifications.map((notification) => ({
    ...notification,
    date_creation: decalerDateHeure(notification.date_creation),
    date_lecture: decalerDateHeure(notification.date_lecture),
    date_expiration: decalerDateHeure(notification.date_expiration),
  }));
  return ok({
    notifications,
    unread_count: db.notifications.filter((notification) => !notification.lu)
      .length,
  });
});

post("/api/v1/notifications/toutes-lues", () => {
  db.notifications = db.notifications.map((notification) => ({
    ...notification,
    lu: true,
    date_lecture: new Date().toISOString(),
  }));
  return ok({
    success: true,
  });
});

get("/api/v1/notifications/sse-stats", () =>
  ok({
    total: db.notifications.length,
    byUser: {
      [utilisateurCourantId]: db.notifications.length,
    },
  }),
);

const marquerLue = (notificationId) => {
  const index = db.notifications.findIndex(
    (notification) => notification.notification_id === notificationId,
  );
  if (index >= 0) {
    db.notifications[index] = {
      ...db.notifications[index],
      lu: true,
      date_lecture: new Date().toISOString(),
    };
  }
  return ok({
    success: true,
  });
};

patch("/api/v1/notifications/:id/lue", (req) => marquerLue(req.params[0]));

post("/api/v1/notifications/:id/lue", (req) => marquerLue(req.params[0]));

put("/api/v1/notifications/:id/lue", (req) => marquerLue(req.params[0]));
