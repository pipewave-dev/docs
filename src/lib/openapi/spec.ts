import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { resolveVersions } from '@/lib/versions';
import { buildSamples, type Sample } from './samples';

/**
 * Loads `openapi/pipewave-server.yaml` and turns it into the flat model the API
 * pages, the search index and the Markdown output are all rendered from.
 */
export const SPEC_PATH = 'openapi/pipewave-server.yaml';

const METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;
export type Method = (typeof METHODS)[number];

export interface Schema {
  $ref?: string;
  type?: string;
  format?: string;
  contentEncoding?: string;
  description?: string;
  enum?: string[];
  const?: unknown;
  properties?: Record<string, Schema>;
  additionalProperties?: boolean | Schema;
  required?: string[];
  items?: Schema;
  oneOf?: Schema[];
}

interface Example {
  summary?: string;
  value: unknown;
}

interface Media {
  schema?: Schema;
  example?: unknown;
  examples?: Record<string, Example>;
}

interface Parameter {
  name: string;
  in: 'path' | 'query' | 'header';
  required?: boolean;
  description?: string;
  schema?: Schema;
  example?: string;
}

interface Header {
  description?: string;
}

interface Response {
  description: string;
  headers?: Record<string, Header>;
  content?: Record<string, Media>;
}

interface Server {
  url: string;
  description: string;
}

interface SecurityScheme {
  type: 'http' | 'apiKey';
  name?: string;
  description: string;
}

type SecurityRequirement = Record<string, string[]>;

interface Operation {
  operationId: string;
  summary: string;
  description: string;
  tags: string[];
  parameters?: Parameter[];
  requestBody?: { required?: boolean; description?: string; content: Record<string, Media> };
  responses: Record<string, Response>;
  security?: SecurityRequirement[];
  servers?: Server[];
  'x-codeSamples'?: { lang: string; label: string; source: string }[];
}

type PathItem = Partial<Record<Method, Operation>> & {
  parameters?: Parameter[];
  servers?: Server[];
};

export interface OpenAPIDocument {
  openapi: string;
  info: { title: string; version: string; description: string };
  servers: Server[];
  tags: { name: string; description: string }[];
  security: SecurityRequirement[];
  paths: Record<string, PathItem>;
  components: { securitySchemes: Record<string, SecurityScheme> } & Record<
    string,
    Record<string, unknown>
  >;
}

export interface Field {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface ApiBody {
  contentType: string;
  /** The error envelope is the same everywhere and documented once, on the index page. */
  isErrorEnvelope: boolean;
  /** Empty for the error envelope. */
  fields: Field[];
  examples: { title?: string; lang: string; code: string }[];
}

export interface ApiResponse {
  status: string;
  description: string;
  headers: { name: string; description: string }[];
  body?: ApiBody;
}

export interface ApiOperation {
  slug: string;
  method: Method;
  path: string;
  tag: string;
  title: string;
  /** First paragraph of the description, as plain text. */
  summary: string;
  /** The rest of the description, as Markdown. */
  details: string;
  server: Server;
  auth?: { id: string; location: string; description: string };
  parameters: { name: string; in: string; required: boolean; description: string }[];
  requestBody?: ApiBody & { description?: string };
  responses: ApiResponse[];
  samples: Sample[];
}

export const spec = parse(
  resolveVersions(readFileSync(join(process.cwd(), SPEC_PATH), 'utf8')),
) as OpenAPIDocument;

/** Resolves a local `#/components/...` reference. */
function deref<T extends object>(value: T): T {
  if (!('$ref' in value) || typeof value.$ref !== 'string') return value;
  const target = value.$ref
    .replace(/^#\//, '')
    .split('/')
    .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], spec);
  if (!target) throw new Error(`${SPEC_PATH}: cannot resolve ${value.$ref}`);
  return deref(target as T);
}

function typeOf(input: Schema): string {
  const schema = deref(input);
  if (schema.enum) return schema.enum.map((value) => `"${value}"`).join(' | ');
  if (schema.type === 'array') return `${schema.items ? typeOf(schema.items) : 'any'}[]`;
  if (schema.contentEncoding) return `string (${schema.contentEncoding})`;
  if (schema.format && schema.format !== 'int64') return `${schema.type} (${schema.format})`;
  if (typeof schema.additionalProperties === 'object')
    return `map of string to ${typeOf(schema.additionalProperties)}`;
  return schema.type ?? 'any';
}

/** Flattens nested objects to dotted names: `push.title`, `sessions[].status`. */
function fieldsOf(input: Schema | undefined, prefix = ''): Field[] {
  if (!input) return [];
  const schema = deref(input);
  if (schema.oneOf) {
    // A field that only some of the variants have is not always present.
    const seen = new Map<string, Field>();
    for (const variant of schema.oneOf)
      for (const field of fieldsOf(variant, prefix))
        seen.set(field.name, { ...field, required: false });
    return [...seen.values()];
  }
  return Object.entries(schema.properties ?? {}).flatMap(([key, child]) => {
    const property = deref(child);
    const name = `${prefix}${key}`;
    const field: Field = {
      name,
      type: typeOf(property),
      required: schema.required?.includes(key) ?? false,
      description: property.description ?? '',
    };
    const nested =
      property.type === 'array'
        ? fieldsOf(property.items, `${name}[].`)
        : fieldsOf(property, `${name}.`);
    return [field, ...nested];
  });
}

function bodyOf(content: Record<string, Media> | undefined): ApiBody | undefined {
  const entry = Object.entries(content ?? {})[0];
  if (!entry) return undefined;
  const [contentType, media] = entry;
  const isErrorEnvelope = media.schema?.$ref === '#/components/schemas/Error';
  const isJson = contentType === 'application/json';
  const examples: Example[] = media.examples
    ? Object.values(media.examples)
    : media.example !== undefined
      ? [{ value: media.example }]
      : [];
  return {
    contentType,
    isErrorEnvelope,
    fields: isErrorEnvelope ? [] : fieldsOf(media.schema),
    examples: examples.map(({ summary, value }) => ({
      title: summary,
      lang: isJson ? 'json' : 'text',
      code: isJson ? JSON.stringify(value, null, 2) : String(value),
    })),
  };
}

function authOf(requirements: SecurityRequirement[]): ApiOperation['auth'] {
  const id = Object.keys(requirements[0] ?? {})[0];
  if (!id) return undefined;
  const scheme = spec.components.securitySchemes[id];
  if (!scheme) throw new Error(`${SPEC_PATH}: unknown security scheme ${id}`);
  return {
    id,
    location:
      scheme.type === 'http' ? 'Authorization: Bearer <token>' : `?${scheme.name}=<token>`,
    description: scheme.description,
  };
}

function buildOperation(path: string, item: PathItem, method: Method): ApiOperation {
  const operation = item[method]!;
  const where = `${SPEC_PATH}: ${method.toUpperCase()} ${path}`;
  const [summary, ...rest] = operation.description.trim().split(/\n{2,}/);
  if (!operation.operationId || !operation.summary || !summary)
    throw new Error(`${where} needs operationId, summary and description`);

  const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])].map(deref);
  const server = (operation.servers ?? item.servers ?? spec.servers)[0]!;
  const auth = authOf(operation.security ?? spec.security);
  const requestBody = bodyOf(operation.requestBody?.content);

  return {
    slug: operation.operationId,
    method,
    path,
    tag: operation.tags[0]!,
    title: operation.summary,
    summary: summary.replace(/\s+/g, ' '),
    details: rest.join('\n\n'),
    server,
    auth,
    parameters: parameters.map((parameter) => ({
      name: parameter.name,
      in: parameter.in,
      required: parameter.required ?? false,
      description: parameter.description ?? '',
    })),
    requestBody: requestBody && {
      ...requestBody,
      description: operation.requestBody?.description,
    },
    responses: Object.entries(operation.responses).map(([status, value]) => {
      const response = deref(value);
      return {
        status,
        description: response.description,
        headers: Object.entries(response.headers ?? {}).map(([name, header]) => ({
          name,
          description: header.description ?? '',
        })),
        body: bodyOf(response.content),
      };
    }),
    samples:
      operation['x-codeSamples']?.map(({ lang, label, source }) => ({
        lang,
        label,
        code: source.trim(),
      })) ??
      buildSamples({
        method,
        url:
          server.url +
          path.replace(
            /\{(\w+)\}/g,
            (_, name: string) =>
              parameters.find((parameter) => parameter.name === name)?.example ?? `{${name}}`,
          ),
        headers: parameters
          .filter((parameter) => parameter.in === 'header' && parameter.example)
          .map((parameter) => [parameter.name, parameter.example!]),
        auth: auth?.id === 'adminApiKey' ? 'admin' : auth ? 'user' : 'none',
        json:
          operation.requestBody && deref(operation.requestBody).content['application/json']?.example,
      }),
  };
}

export const operations: ApiOperation[] = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((method) => item[method]).map((method) => buildOperation(path, item, method)),
);

export function getOperation(slug: string): ApiOperation | undefined {
  return operations.find((operation) => operation.slug === slug);
}
