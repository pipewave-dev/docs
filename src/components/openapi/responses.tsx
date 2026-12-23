import Link from 'next/link';
import type { ApiOperation } from '@/lib/openapi/spec';
import { Code } from './code';
import { Fields } from './fields';
import { Markdown } from './markdown';

/** Every status code the endpoint returns, with its fields and examples. */
export function ApiResponses({ operation }: { operation: ApiOperation }) {
  return (
    <>
      <h2 id="responses">Responses</h2>
      {operation.responses.some((response) => response.body?.isErrorEnvelope) && (
        <p>
          JSON errors use the <Link href="/docs/server/api/#errors">shared error format</Link>.
        </p>
      )}
      {operation.responses.map(({ status, description, headers, body }) => (
        <section key={status}>
          <h3 id={`response-${status}`}>
            <code>{status}</code>
          </h3>
          <Markdown>{description}</Markdown>
          {headers.length > 0 && (
            <ul>
              {headers.map((header) => (
                <li key={header.name}>
                  <Markdown>{`Header \`${header.name}\`: ${header.description}`}</Markdown>
                </li>
              ))}
            </ul>
          )}
          {body && body.fields.length > 0 && <Fields fields={body.fields} />}
          {body?.examples.map((example, index) => (
            <Code
              key={index}
              lang={example.lang}
              code={example.code}
              title={example.title ?? body.contentType}
            />
          ))}
        </section>
      ))}
    </>
  );
}
