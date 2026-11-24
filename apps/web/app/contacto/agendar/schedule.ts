export const bookingZone = 'America/Santiago';
export const slotDuration = 30 * 60_000;
const hourMs = 60 * 60_000;
const dayMs = 24 * hourMs;
const schedule = new Intl.DateTimeFormat('en-GB', {
  timeZone: bookingZone, timeZoneName: 'shortOffset', hour: '2-digit',
});

export function candidateSlots(now = Date.now()) {
  const first = now + dayMs;
  const last = first + 21 * dayMs;
  const slots: string[] = [];
  for (let day = Math.floor(first / dayMs) * dayMs; day < last; day += dayMs) {
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    // Santiago's office hours use the same offset as local morning on that date.
    const zone = schedule.formatToParts(day + 12 * hourMs).find(part => part.type === 'timeZoneName')?.value;
    const offset = zone?.match(/^GMT([+-]\d{1,2})$/)?.[1];
    if (!offset) continue;
    const opens = day + (10 - Number(offset)) * hourMs;
    for (let time = opens; time < opens + 7 * hourMs; time += slotDuration) {
      if (time >= first && time < last) slots.push(new Date(time).toISOString());
    }
  }
  return slots;
}
