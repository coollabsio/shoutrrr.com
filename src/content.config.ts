import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

// Docs are authored as MDX under src/content/docs. fumadocs-core consumes the
// same files (see src/lib/docs/source.ts) to build the page tree and search.
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    // Lower numbers sort first within a folder; ties fall back to title.
    order: z.number().optional(),
    // Hide from the sidebar/search while keeping the page reachable.
    hidden: z.boolean().optional(),
    // Render a titled section divider above this page in the sidebar.
    separator: z.string().optional(),
    // When set, the page renders the OpenAPI reference for this tag and its
    // operation headings are merged into the on-page table of contents.
    apiTag: z.string().optional(),
    // <title> override for search results, when the page title alone is too
    // short to say what the page is (defaults to "<title> — Shoutrrr Docs").
    metaTitle: z.string().optional(),
    // Free-form tags used to filter search results (e.g. ["setup", "cli"]).
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = { docs };
