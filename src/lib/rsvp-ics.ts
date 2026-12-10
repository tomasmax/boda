// Calendar event (.ics) for the wedding. Loaded only when "Añadir al calendario" is clicked.
// 26/06/2027 from 16:20 to 02:00 (Europe/Madrid, CEST = UTC+2), in UTC to avoid depending on VTIMEZONE.
export function downloadIcs(code: string): void {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Irlanda y Tomas//RSVP//ES',
    'BEGIN:VEVENT',
    `UID:boda-${code.toLowerCase()}@boda.irlanda.tomasmadariaga.com`,
    `DTSTAMP:${stamp}`,
    'DTSTART:20270626T142000Z',
    'DTEND:20270627T000000Z',
    'SUMMARY:Boda de Irlanda & Tomas',
    'LOCATION:Casa Miralles\\, Cataluña',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'boda-irlanda-tomas.ics';
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
