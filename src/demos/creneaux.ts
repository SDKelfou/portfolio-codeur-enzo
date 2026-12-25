export type Jour = { date: Date; heures: { heure: string; libre: boolean }[] };

export function agenda(depuis: Date, prises: (jour: Date, minute: number) => boolean) {
  const jours: Jour[] = [];
  const date = new Date(depuis);

  while (jours.length < 5) {
    date.setDate(date.getDate() + 1);
    const ferme = date.getDay() === 0 || date.getDay() === 1;
    if (ferme) continue;

    const heures = [];
    for (let minute = 9 * 60; minute < 18 * 60; minute += 60) {
      const pause = minute === 12 * 60 || minute === 13 * 60;
      if (pause) continue;
      const heure = `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
      heures.push({ heure, libre: !prises(date, minute) });
    }
    jours.push({ date: new Date(date), heures });
  }
  return jours;
}
