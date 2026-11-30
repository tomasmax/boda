import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
 * Esquemas de todo el contenido de la web.
 * Los campos con "TODO" son huecos pendientes: el schema acepta texto libre
 * para que la web compile mientras no haya datos definitivos.
 * Los objetos son estrictos: una clave mal escrita falla el build con un mensaje claro
 * en lugar de desaparecer en silencio. El orden de las secciones lo fija src/pages/index.astro.
 */

const timelineItem = z
  .object({
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Usa el formato HH:MM, por ejemplo 17:00'),
    icon: z.enum(['llegada', 'ceremonia', 'banquete', 'fiesta']),
    title: z.string(),
    text: z.string().optional(),
  })
  .strict();

// Enlace con texto visible y URL. Se abre siempre en una pestaña nueva (ver los componentes).
const link = z
  .object({
    label: z.string(),
    url: z.string(),
  })
  .strict();

// Bloque destacado de alojamiento (el pueblo): texto + enlace. La foto va en el componente.
const feature = z
  .object({
    title: z.string(),
    text: z.string(),
    link,
  })
  .strict();

// Tarjeta de alojamiento: nombre (en script), texto breve y enlace.
const stay = z
  .object({
    name: z.string(),
    text: z.string(),
    link,
  })
  .strict();

const faqItem = z
  .object({
    question: z.string(),
    answer: z.string(),
  })
  .strict();

const site = defineCollection({
  loader: glob({ base: './src/content/site', pattern: 'site.md' }),
  schema: z
    .object({
      coupleNames: z.string(),
      weddingDate: z.coerce.date(),
      rsvpDeadline: z.coerce.date(),
      place: z.string(),
      region: z.string().optional(),
    })
    .strict(),
});

const sections = defineCollection({
  loader: glob({ base: './src/content/sections', pattern: '**/*.md' }),
  schema: z
    .object({
      title: z.string(),
      headline: z.string().optional(),
      align: z.enum(['left', 'center', 'right']).default('left'),

      // 01 · Hero y cuenta atrás
      hero: z
        .object({
          statement: z.string(),
          dateDisplay: z.string(),
          region: z.string(),
        })
        .strict()
        .optional(),
      countdown: z
        .object({
          label: z.string(),
          soon: z.string(),
          today: z.string(),
          after: z.string(),
        })
        .strict()
        .optional(),

      // 02 · Lugar y fecha
      placeName: z.string().optional(),
      mapsUrl: z.string().optional(),
      mapsLabel: z.string().optional(),
      parking: z.string().optional(),

      // 03 · La boda
      timeline: z.array(timelineItem).default([]),
      note: z.string().optional(),

      // 04 · Dress code y clima
      weather: z
        .object({
          afternoon: z.string(),
          night: z.string(),
          text: z.string(),
        })
        .strict()
        .optional(),
      footwear: z.string().optional(),

      // 05 · Alojamiento
      feature: feature.optional(),
      stays: z.array(stay).default([]),

      // 06 · Transporte
      routeTitle: z.string().optional(),
      route: z
        .array(z.object({ name: z.string(), note: z.string().optional(), url: z.string().optional() }).strict())
        .default([]),

      // 08 · Preguntas frecuentes
      faq: z.array(faqItem).default([]),

      // 09 · Regalos
      gift: z
        .object({
          holder: z.string(),
          iban: z.string(),
          concept: z.string(),
          zelle: z.string().optional(),
        })
        .strict()
        .optional(),
    })
    .strict(),
});

const privateContent = defineCollection({
  loader: glob({ base: './src/content/private', pattern: '*.md' }),
  schema: z
    .object({
      intro: z.string(),
      friday: z
        .object({
          title: z.string(),
          subtitle: z.string(),
          time: z.string(),
          place: z.string(),
          dress: z.string().optional(),
          text: z.string(),
        })
        .strict(),
      sunday: z
        .object({
          title: z.string(),
          subtitle: z.string(),
          time: z.string(),
          place: z.string(),
          dress: z.string().optional(),
          text: z.string(),
          plan: z.string(),
        })
        .strict(),
    })
    .strict(),
});

export const collections = {
  site,
  sections,
  private: privateContent,
};
