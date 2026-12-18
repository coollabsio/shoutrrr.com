import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { docMarkdown } from '../../lib/docs/markdown';

export const prerender = true;

// Raw Markdown source for each doc, served at /docs/<id>.md — the clean,
// chrome-free version LLMs and "copy as markdown" tooling can consume.
// Keyed by entry id (so the home page is /docs/index.md, unambiguously).
export async function getStaticPaths() {
  const entries = await getCollection('docs');
  return entries.map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { entry } = props as { entry: CollectionEntry<'docs'> };
  const body = `${await docMarkdown(entry)}\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
