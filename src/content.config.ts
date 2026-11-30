import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
 * Schemas for all the site content.
 * Fields marked "TODO" are pending gaps: the schema accepts free text
 * so the site still builds until the final data is in.
 * Objects are strict: a misspelt key fails the build with a clear message
 * instead of silently disappearing. The order of the sections is set by src/pages/index.astro.
 */

const timelineItem = z
  .object({
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format, e.g. 17:00'),
    icon: z.enum(['arrival', 'ceremony', 'banquet', 'party']),
    title: z.string(),
    text: z.string().optional(),
  })
  .strict();

// Link with visible text and URL. Always opens in a new tab (see the components).
const link = z
  .object({
    label: z.string(),
    url: z.string(),
  })
  .strict();

// Highlighted accommodation block (the village): text + link. The photo lives in the component.
const feature = z
  .object({
    title: z.string(),
    text: z.string(),
    link,
  })
  .strict();

// Accommodation card: name (in script), short text and link.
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

      // 01 · Hero and countdown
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

      // 02 · Venue and date
      placeName: z.string().optional(),
      mapsUrl: z.string().optional(),
      mapsLabel: z.string().optional(),
      parking: z.string().optional(),

      // 03 · The wedding
      timeline: z.array(timelineItem).default([]),
      note: z.string().optional(),

      // 04 · Dress code and weather
      weather: z
        .object({
          afternoon: z.string(),
          night: z.string(),
          text: z.string(),
        })
        .strict()
        .optional(),
      footwear: z.string().optional(),

      // 05 · Accommodation
      feature: feature.optional(),
      stays: z.array(stay).default([]),

      // 06 · Transport
      routeTitle: z.string().optional(),
      route: z
        .array(z.object({ name: z.string(), note: z.string().optional(), url: z.string().optional() }).strict())
        .default([]),

      // 08 · FAQ
      faq: z.array(faqItem).default([]),

      // 09 · Gifts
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
