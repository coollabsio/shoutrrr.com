// @ts-check
import { copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { codeThemes, contrastTransformer } from './src/lib/shiki-theme.mjs';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import remarkDirective from 'remark-directive';
import remarkCallout from './src/lib/docs/remark-callout.mjs';
import rehypeHeadingAnchors from './src/lib/docs/rehype-heading-anchors.mjs';

/**
 * Serve @astrojs/sitemap's generated index at the canonical /sitemap.xml.
 *
 * The integration emits `sitemap-index.xml` — which already enumerates every
 * `sitemap-<n>.xml` shard — but can't be named `sitemap.xml` itself. We copy
 * that index verbatim, so /sitemap.xml always reflects all shards no matter how
 * many the entryLimit produces. Registered after sitemap() so its build:done
 * (which writes the index) runs first; fails the build if the index is missing.
 *
 * @returns {import('astro').AstroIntegration}
 */
function canonicalSitemap() {
  return {
    name: 'canonical-sitemap',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const index = new URL('sitemap-index.xml', dir);
        if (!existsSync(index)) {
          throw new Error(
            'Expected @astrojs/sitemap to emit sitemap-index.xml, but it was ' +
              'not found — the canonical /sitemap.xml cannot be generated.',
          );
        }
        copyFileSync(index, new URL('sitemap.xml', dir));
        logger.info('Copied sitemap-index.xml → sitemap.xml');
      },
    },
  };
}

/**
 * Source files behind a built URL, for the sitemap's <lastmod>. API tag pages
 * also change whenever the OpenAPI spec does.
 * @param {string} pathname
 * @returns {string[]}
 */
function sourcesFor(pathname) {
  const path = pathname.replace(/^\/|\/$/g, '');
  if (path === '') return ['src/pages/index.astro'];
  if (path === 'docs') return ['src/content/docs/index.mdx'];
  if (path.startsWith('docs/')) {
    const file = `src/content/docs/${path.slice('docs/'.length)}.mdx`;
    return path.startsWith('docs/api/') ? [file, 'src/data/openapi.json'] : [file];
  }
  return [`src/pages/${path}.astro`];
}

/**
 * Latest commit date across a page's sources, or undefined when git has none
 * (uncommitted file, shallow CI checkout without history).
 * @param {string} pathname
 * @returns {string | undefined}
 */
function lastCommitDate(pathname) {
  const files = sourcesFor(pathname).filter((f) => existsSync(f));
  if (files.length === 0) return undefined;
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...files], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || undefined;
  } catch {
    return undefined;
  }
}

export default defineConfig({
  site: 'https://shoutrrr.com',
  integrations: [
    svelte(),
    mdx(),
    sitemap({
      // Real last-change dates from git, so crawlers recrawl what changed.
      serialize(item) {
        const lastmod = lastCommitDate(new URL(item.url).pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
    canonicalSitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  // Astro 7 defaults to JSX whitespace rules, which drop the spaces between
  // inline elements that the marketing copy relies on. Keep HTML-aware
  // compression.
  compressHTML: true,
  // Docs MDX runs through our remark/rehype plugins, so stay on the unified()
  // pipeline (Astro 7 defaults to Sätteri). Astro keeps its built-in Shiki
  // highlighter so code blocks match the rest of the marketing site.
  markdown: {
    processor: unified({
      remarkPlugins: [remarkDirective, remarkCallout],
      rehypePlugins: [rehypeHeadingAnchors],
    }),
    shikiConfig: {
      // Dual themes: Shiki bakes light colors inline and dark colors as
      // `--shiki-dark*` custom properties; global.css activates them under
      // `html.dark` (see the .astro-code dark rule).
      // The transformer darkens github-light's few sub-AA token colours.
      themes: codeThemes,
      transformers: [contrastTransformer],
      wrap: false,
    },
  },
  server: {
    host: '0.0.0.0',
  },
});
