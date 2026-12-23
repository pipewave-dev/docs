import type { StructuredData } from 'fumadocs-core/mdx-plugins/remark-structure';
import type { ApiBody, ApiOperation, Field } from './spec';

const cell = (text: string) => text.replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ');

function fieldTable(fields: Field[], withRequired: boolean): string {
  const header = withRequired
    ? ['| Field | Type | Required | Description |', '| --- | --- | --- | --- |']
    : ['| Field | Type | Description |', '| --- | --- | --- |'];
  const rows = fields.map(
    (field) =>
      `| \`${field.name}\` | ${cell(field.type)} |${withRequired ? ` ${field.required ? 'yes' : 'no'} |` : ''} ${cell(field.description)} |`,
  );
  return [...header, ...rows].join('\n');
}

const fence = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\``;

const examples = (body: ApiBody) =>
  body.examples.map(({ title, lang, code }) =>
    title ? `${title}:\n\n${fence(lang, code)}` : fence(lang, code),
  );

/** Body of the raw Markdown version of an API page. The title and summary are added by the caller. */
export function operationMarkdown(operation: ApiOperation): string {
  const { requestBody } = operation;
  const sections: string[] = [
    fence('http', `${operation.method.toUpperCase()} ${operation.server.url}${operation.path}`),
    `Served by the ${operation.server.description.toLowerCase()}.`,
    operation.details,
    '## Authorization',
    operation.auth
      ? `\`${operation.auth.location}\`: ${operation.auth.description}`
      : 'None. This endpoint is public.',
  ];

  if (operation.parameters.length > 0)
    sections.push(
      '## Parameters',
      [
        '| Name | In | Required | Description |',
        '| --- | --- | --- | --- |',
        ...operation.parameters.map(
          (parameter) =>
            `| \`${parameter.name}\` | ${parameter.in} | ${parameter.required ? 'yes' : 'no'} | ${cell(parameter.description)} |`,
        ),
      ].join('\n'),
    );

  if (requestBody) {
    sections.push('## Request body', `Content type: \`${requestBody.contentType}\``);
    if (requestBody.description) sections.push(requestBody.description);
    if (requestBody.fields.length > 0) sections.push(fieldTable(requestBody.fields, true));
  }

  sections.push('## Example request');
  for (const sample of operation.samples)
    sections.push(`${sample.label}:`, fence(sample.lang, sample.code));

  sections.push('## Responses');
  for (const response of operation.responses) {
    sections.push(`### ${response.status}`, response.description);
    for (const header of response.headers)
      sections.push(`Header \`${header.name}\`: ${header.description}`);
    if (!response.body) continue;
    sections.push(`Content type: \`${response.body.contentType}\``);
    if (response.body.fields.length > 0) sections.push(fieldTable(response.body.fields, false));
    sections.push(...examples(response.body));
  }

  return sections.filter(Boolean).join('\n\n');
}

/** What the search index knows about an API page. */
export function operationSearchData(operation: ApiOperation): StructuredData {
  const text = (heading: string | undefined, content: string) => ({ heading, content });
  return {
    headings: [
      ...(operation.requestBody ? [{ id: 'request-body', content: 'Request body' }] : []),
      { id: 'responses', content: 'Responses' },
    ],
    contents: [
      text(undefined, `${operation.method.toUpperCase()} ${operation.path}`),
      ...operation.details
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((paragraph) => text(undefined, paragraph)),
      ...operation.parameters.map((parameter) =>
        text(undefined, `${parameter.name}: ${parameter.description}`),
      ),
      ...(operation.requestBody?.fields ?? []).map((field) =>
        text('request-body', `${field.name}: ${field.description}`),
      ),
      ...operation.responses.map((response) =>
        text('responses', `${response.status}: ${response.description}`),
      ),
    ],
  };
}
