import type { ApiOperation, Method } from '@/lib/openapi/spec';
import { Fields } from './fields';
import { Markdown } from './markdown';

const METHOD_COLORS: Record<Method, string> = {
  get: 'text-green-700 dark:text-green-400',
  post: 'text-blue-600 dark:text-blue-400',
  put: 'text-yellow-700 dark:text-yellow-400',
  patch: 'text-orange-700 dark:text-orange-400',
  delete: 'text-red-600 dark:text-red-400',
};

/**
 * What to send. Rendered on the server from the OpenAPI file, not with
 * `createOpenAPIPage` from fumadocs-openapi: that one is a client component, and
 * leaves request fields and closed responses out of the exported HTML.
 */
export function ApiRequest({ operation }: { operation: ApiOperation }) {
  const { method, path, server, details, auth, parameters, requestBody } = operation;
  return (
    <>
      <div className="not-prose flex items-center gap-3 overflow-x-auto rounded-xl border bg-fd-card px-4 py-3 font-mono text-sm">
        <span className={`font-medium ${METHOD_COLORS[method]}`}>{method.toUpperCase()}</span>
        <span>{path}</span>
      </div>
      <p className="text-sm text-fd-muted-foreground">
        {server.description}, <code>{server.url}</code> by default.
      </p>
      {details && <Markdown>{details}</Markdown>}

      <h2 id="authorization">Authorization</h2>
      {auth ? (
        <>
          <p>
            <code>{auth.location}</code>
          </p>
          <Markdown>{auth.description}</Markdown>
        </>
      ) : (
        <p>None. This endpoint is public.</p>
      )}

      {parameters.length > 0 && (
        <>
          <h2 id="parameters">Parameters</h2>
          <Fields
            showRequired
            fields={parameters.map((parameter) => ({ ...parameter, type: parameter.in }))}
          />
        </>
      )}

      {requestBody && (
        <>
          <h2 id="request-body">Request body</h2>
          <p>
            Content type: <code>{requestBody.contentType}</code>
          </p>
          {requestBody.description && <Markdown>{requestBody.description}</Markdown>}
          {requestBody.fields.length > 0 && <Fields showRequired fields={requestBody.fields} />}
        </>
      )}
    </>
  );
}
