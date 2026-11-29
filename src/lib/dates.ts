// Fechas para el texto de la web. La fuente es src/content/site/site.md; aquí solo se da formato.

const deadlineFormat = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

/** Fecha límite del RSVP en español: "30 de abril de 2027" (calendario de Madrid). */
export const formatDeadline = (date: Date): string => deadlineFormat.format(date);
