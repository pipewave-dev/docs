import { Tab, Tabs } from '@/components/mdx/tabs';
import type { ApiOperation } from '@/lib/openapi/spec';
import { Code } from './code';

/** Request samples, with the credential and base URL the endpoint really takes. */
export function ApiExamples({ operation }: { operation: ApiOperation }) {
  const { samples } = operation;
  return (
    <>
      <h2 id="example-request" className="@4xl:mt-0">
        Example request
      </h2>
      {samples.length === 1 ? (
        <Code {...samples[0]!} title={samples[0]!.label} />
      ) : (
        <Tabs items={samples.map((sample) => sample.label)}>
          {samples.map((sample) => (
            <Tab key={sample.label} value={sample.label}>
              <Code lang={sample.lang} code={sample.code} />
            </Tab>
          ))}
        </Tabs>
      )}
    </>
  );
}
