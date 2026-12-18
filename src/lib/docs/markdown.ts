import type { CollectionEntry } from 'astro:content';
import { getReleasesMarkdown, SHOUTRRR_REPO } from './github-releases';
import { apiTagMarkdown } from '../api/markdown.js';

/**
 * One doc page as clean Markdown: title, description, body. Shared by the
 * /docs/<id>.md twins and llms-full.txt so both say the same thing.
 * - The changelog's MDX body is a component import, so its releases are
 *   generated instead.
 * - API tag pages render their operations from the OpenAPI spec, so those are
 *   appended here (the MDX body is only the intro).
 */
export async function docMarkdown(entry: CollectionEntry<'docs'>): Promise<string> {
  const desc = entry.data.description ? `> ${entry.data.description}\n\n` : '';
  let source =
    entry.id === 'changelog'
      ? await getReleasesMarkdown(SHOUTRRR_REPO)
      : (entry.body?.trim() ?? '');
  if (entry.data.apiTag) {
    // Some intros end on their own "## Endpoints" heading; the generated block
    // brings one, so drop the duplicate.
    source = source.replace(/\n+## Endpoints\s*$/, '');
    const endpoints = apiTagMarkdown(entry.data.apiTag);
    if (endpoints) source = `${source}\n\n${endpoints}`.trim();
  }
  return `# ${entry.data.title}\n\n${desc}${source}`;
}
