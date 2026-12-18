import { API_BASE_URL, getApiTags } from './openapi.js';
import { flattenSchema } from './schema.js';

// Markdown rendering of the API reference, for the /docs/<page>.md twins and
// llms-full.txt. The HTML reference is built from the spec at render time, so
// without this a tag page's Markdown copy would hold only its intro text.

/** Escape a table cell: pipes break columns, newlines break rows. */
function cell(text) {
  return String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}

/** Rows from flattenSchema, with nested fields named by their dotted path. */
function fieldRows(schema) {
  const path = [];
  return flattenSchema(schema).map((row) => {
    path.length = row.depth;
    path[row.depth] = row.name;
    const name = path.slice(0, row.depth + 1).join('.');
    const type = row.nullable ? `${row.type} | null` : row.type;
    const notes = [row.description, ...row.constraints].filter(Boolean).join('. ');
    return `| \`${name}\` | ${cell(type)} | ${row.required ? 'yes' : 'no'} | ${cell(notes)} |`;
  });
}

function fieldTable(schema) {
  const rows = fieldRows(schema);
  if (rows.length === 0) return '';
  return ['| Field | Type | Required | Description |', '| --- | --- | --- | --- |', ...rows].join('\n');
}

function paramsSchema(params) {
  return {
    type: 'object',
    required: params.filter((p) => p.required).map((p) => p.name),
    properties: Object.fromEntries(
      params.map((p) => [p.name, { ...p.schema, description: p.description }])
    ),
  };
}

function operationMarkdown(op) {
  const out = [`### ${op.method} ${op.path}`, ''];
  if (op.summary) out.push(op.summary.trim(), '');

  const pathParams = op.parameters.filter((p) => p.in === 'path');
  const queryParams = op.parameters.filter((p) => p.in === 'query');
  if (pathParams.length) out.push('Path parameters:', '', fieldTable(paramsSchema(pathParams)), '');
  if (queryParams.length) out.push('Query parameters:', '', fieldTable(paramsSchema(queryParams)), '');

  for (const [type, media] of Object.entries(op.requestBody?.content ?? {})) {
    const table = fieldTable(media.schema);
    if (table) out.push(`Request body (\`${type}\`):`, '', table, '');
  }

  const statuses = Object.entries(op.responses);
  if (statuses.length) {
    out.push('Responses:', '');
    for (const [status, res] of statuses) {
      out.push(`- \`${status}\`${res?.description ? `: ${cell(res.description)}` : ''}`);
    }
    out.push('');
  }
  return out.join('\n').trim();
}

/** Every operation under one tag, as Markdown, or '' for an unknown tag. */
export function apiTagMarkdown(tag) {
  const group = getApiTags().find((g) => g.tag === tag);
  if (!group) return '';
  return [
    '## Endpoints',
    '',
    `Base URL: \`${API_BASE_URL}\` (self-hosted: \`https://<your-domain>/api/v1\`). Send \`Authorization: Bearer <token>\` on every request.`,
    '',
    ...group.operations.map(operationMarkdown).flatMap((md) => [md, '']),
  ]
    .join('\n')
    .trim();
}
