// Portage adapté de SmartClinic : lib/clinic-hours.ts + lib/agenda-slots.ts +
// lib/agenda-free-runs.ts + lib/doctor-absence.ts, sur le modèle Doctor
// (médecins = medecins mock, absences = congés `db.conges`).
//
// Le Doctor stockait des RDV fixes dans le mock mais ne générait aucun créneau :
// pas d'horaires de cabinet, pas de grille réservable, pas de plages libres.
// Ici les créneaux sont générés de façon déterministe (id `g~date~HHMM~medecinId`,
// même schéma que SmartClinic) comme intersection horaires cabinet ∩ médecin,
// moins les congés ; les réservations existantes restent visibles même si la
// grille a changé depuis leur création.

export const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
export const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// Défauts SmartClinic : lun–ven 08:00–17:00, samedi matin 09:00–12:00, dimanche fermé.
export const CLINIC_HOURS = {
  days: [
    { on: true, open: "08:00", close: "17:00" },
    { on: true, open: "08:00", close: "17:00" },
    { on: true, open: "08:00", close: "17:00" },
    { on: true, open: "08:00", close: "17:00" },
    { on: true, open: "08:00", close: "17:00" },
    { on: true, open: "09:00", close: "12:00" },
    { on: false, open: "09:00", close: "12:00" },
  ],
};

export const SLOT_CHOICES = [10, 15, 20, 30, 45, 60];
export const DEFAULT_SLOT_MINUTES = 20; // durée des RDV seed du Doctor (09:00, 09:20…)
export const MAX_RUN_GAP_MINUTES = 30;
export const RUN_SUMMARY_THRESHOLD = 3;

export function minutesOf(time) {
  const [h, m] = String(time ?? "").split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
}

export function clockOf(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// "2026-10-19" -> 0 lundi … 6 dimanche (index dans CLINIC_HOURS.days)
export function weekdayIndex(date) {
  return (new Date(`${date}T00:00:00`).getDay() + 6) % 7;
}

export function addDays(date, amount) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Un congé couvre [date_debut, date_fin] inclus (statuts confirmés par défaut).
export function doctorUnavailable(conges, medecinId, date, time = "00:00", durationMinutes = 0, minuteOf = minutesOf) {
  if (!Array.isArray(conges)) return false;
  return conges.some((conge) => {
    if (conge.medecin_id !== medecinId) return false;
    if (conge.statut && /annul/i.test(String(conge.statut))) return false;
    if (date < conge.date_debut || date > conge.date_fin) return false;
    // Congé à la journée (modèle Doctor) : toute la journée est            bloquée.
    if (!conge.heure_debut) return true;
    const start = minuteOf(time);
    const end = start + (durationMinutes || 0);
    return start < minuteOf(conge.heure_fin ?? "23:59") && end > minuteOf(conge.heure_debut);
  });
}

// Génère les créneaux réservables d'une date pour les médecins donnés.
// settings: { hours, slotMinutes, conges, medecins:[{medecin_id, ...}] }
export function generateAgendaSlots(date, settings) {
  const { hours = CLINIC_HOURS, slotMinutes = DEFAULT_SLOT_MINUTES, conges = [], medecins = [] } = settings ?? {};
  const index = weekdayIndex(date);
  const clinic = hours.days[index];
  if (!clinic?.on) return [];
  const slots = [];
  for (const medecin of medecins) {
    const medecinId = medecin.medecin_id ?? medecin.id;
    if (!medecinId || medecin.archived) continue;
    const start = minutesOf(clinic.open);
    const end = minutesOf(clinic.close);
    if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) continue;
    for (let at = start; at + slotMinutes <= end; at += slotMinutes) {
      const time = clockOf(at);
      if (doctorUnavailable(conges, medecinId, date, time, slotMinutes)) continue;
      slots.push({
        id: `g~${date}~${time.replace(":", "")}~${encodeURIComponent(medecinId)}`,
        slot_id: `g~${date}~${time.replace(":", "")}~${encodeURIComponent(medecinId)}`,
        date_rdv: date,
        heure_debut: time,
        heure_fin: clockOf(at + slotMinutes),
        medecin_id: medecinId,
        duree_minutes: slotMinutes,
      });
    }
  }
  return slots.sort((a, b) => `${a.heure_debut} ${a.medecin_id}`.localeCompare(`${b.heure_debut} ${b.medecin_id}`));
}

export function resolveAgendaSlot(id) {
  const match = /^g~(\d{4}-\d{2}-\d{2})~([01]\d|2[0-3])([0-5]\d)~([^~]+)$/.exec(String(id ?? ""));
  if (!match) return undefined;
  let medecinId;
  try { medecinId = decodeURIComponent(match[4]); } catch { return undefined; }
  const parsed = new Date(`${match[1]}T12:00:00`);
  if (Number.isNaN(parsed.getTime()) || !medecinId) return undefined;
  if (`${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}` !== match[1]) return undefined;
  return { id, date_rdv: match[1], heure_debut: `${match[2]}:${match[3]}`, medecin_id: medecinId };
}

// Plages libres de la vue Jour (règles SmartClinic agenda-free-runs) :
// réservé = ligne propre qui coupe ; libre non réservable = coupure silencieuse ;
// deux libres du même médecin à ≤30 min se résument en une plage.
export function dayListItems(periodSlots, { isBooked, isBookable, doctorOf }) {
  const items = [];
  let open = null;
  for (const slot of periodSlots) {
    if (isBooked(slot)) {
      items.push({ kind: "slot", slot });
      open = null;
      continue;
    }
    if (!isBookable(slot)) {
      open = null;
      continue;
    }
    const tail = open?.slots[open.slots.length - 1];
    const gap = tail ? minutesOf(slot.heure_debut) - minutesOf(tail.heure_debut) : NaN;
    if (open && tail && doctorOf(slot) === doctorOf(tail) && gap > 0 && gap <= MAX_RUN_GAP_MINUTES) {
      open.slots.push(slot);
      continue;
    }
    open = { key: slot.id, slots: [slot] };
    items.push({ kind: "run", run: open });
  }
  return items;
}

export const isSummarisedRun = (run) => run.slots.length >= RUN_SUMMARY_THRESHOLD;

// Résumé plat des plages libres (consommé par l'API /agenda/creneaux et l'écran Agenda).
export function summariseFreeRuns(slots, isBooked) {
  const items = dayListItems(slots, {
    isBooked,
    isBookable: () => true,
    doctorOf: (s) => s.medecin_id,
  });
  return items
    .filter((item) => item.kind === "run" && item.run.slots.length >= 2)
    .map((item) => {
      const first = item.run.slots[0];
      const last = item.run.slots[item.run.slots.length - 1];
      return {
        medecin_id: first.medecin_id,
        heure_debut: first.heure_debut,
        heure_fin: last.heure_fin,
        nb_creneaux: item.run.slots.length,
      };
    });
}
