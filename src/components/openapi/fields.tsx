import type { Field } from '@/lib/openapi/spec';
import { Markdown } from './markdown';

/** Field list of a request or response body, or of parameters. */
export function Fields({
  fields,
  showRequired = false,
}: {
  fields: Field[];
  showRequired?: boolean;
}) {
  return (
    <dl className="not-prose my-4 divide-y divide-fd-border border-y text-sm">
      {fields.map((field) => (
        <div key={field.name} className="py-3">
          <dt className="flex flex-wrap items-baseline gap-x-3">
            <code className="font-medium">{field.name}</code>
            <span className="font-mono text-xs text-fd-muted-foreground">{field.type}</span>
            {showRequired && field.required && <span className="text-xs">required</span>}
          </dt>
          {field.description && (
            <dd className="mt-1 text-fd-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
              <Markdown>{field.description}</Markdown>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
