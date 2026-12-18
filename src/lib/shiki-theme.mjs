/**
 * Code highlighting shared by Markdown code fences and <Code> blocks.
 *
 * github-light has four token colours under WCAG AA (4.5:1) on our #fafafa
 * code background. This transformer swaps them for the matching darker GitHub
 * Primer shades in the light theme only; the `--shiki-dark` values are left
 * alone. Done as a transformer so it needs no direct theme import.
 */
const LIGHT_REPLACEMENTS = {
  e36209: 'bc4c00', // orange: variables, parameters (3.3 → 4.8)
  d73a49: 'cf222e', // red: keywords, operators (4.4 → 5.1)
  '22863a': '1a7f37', // green: tags, inserted text (4.4 → 5.0)
  '6a737d': '636c76', // grey: comments (4.6 → 5.2)
};

const LIGHT_COLOR = /(^|;)(\s*color:\s*#)([0-9a-f]{6})\b/i;

function darken(node) {
  const style = node.properties?.style;
  if (typeof style === 'string') {
    node.properties.style = style.replace(LIGHT_COLOR, (m, sep, prefix, hex) => {
      const swap = LIGHT_REPLACEMENTS[hex.toLowerCase()];
      return swap ? `${sep}${prefix}${swap}` : m;
    });
  }
  for (const child of node.children ?? []) darken(child);
}

/** @type {import('shiki').ShikiTransformer} */
export const contrastTransformer = {
  name: 'shoutrrr:aa-contrast',
  root(root) {
    darken(root);
  },
};

/** @type {{ light: 'github-light'; dark: 'github-dark' }} */
export const codeThemes = { light: 'github-light', dark: 'github-dark' };
