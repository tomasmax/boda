// Dates for the site copy. Source: src/content/site/site.md; this file only formats them.

const deadlineFormat = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

/** RSVP deadline formatted in Spanish, e.g. "30 de abril de 2027" (Madrid calendar). */
export const formatDeadline = (date: Date): string => deadlineFormat.format(date);
