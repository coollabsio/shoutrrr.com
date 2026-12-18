import type { APIRoute } from 'astro';
import { getOrderedDocs } from '../lib/docs/source';
import { docMarkdown } from '../lib/docs/markdown';

export const prerender = true;

// llms-full.txt — the entire documentation inlined as one Markdown document.
export const GET: APIRoute = async () => {
  const docs = await getOrderedDocs();

  const sections = await Promise.all(docs.map(({ entry }) => docMarkdown(entry)));

  const body = ['# Shoutrrr Documentation', ...sections].join('\n\n---\n\n');

  return new Response(body + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
