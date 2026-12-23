import { DocsBody, DocsPage } from 'fumadocs-ui/page';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApiExamples } from '@/components/openapi/examples';
import { ApiRequest } from '@/components/openapi/request';
import { ApiResponses } from '@/components/openapi/responses';
import { PageHeader } from '@/components/docs/page-header';
import { buildMetadata } from '@/lib/metadata';
import { operations } from '@/lib/openapi/spec';
import { source } from '@/lib/source';

type Props = { params: Promise<{ operation: string }> };

function getApiPage(slug: string) {
  const page = source.getPage(['server', 'api', slug]);
  return page?.type === 'api' ? page : undefined;
}

export default async function Page(props: Props) {
  const page = getApiPage((await props.params).operation);
  if (!page) notFound();
  const { operation } = page.data;

  return (
    <DocsPage full>
      <PageHeader page={page} />
      <DocsBody className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 @4xl:grid-cols-[minmax(0,1fr)_26rem] @4xl:grid-rows-[auto_1fr]">
          <div>
            <ApiRequest operation={operation} />
          </div>
          <div className="@4xl:sticky @4xl:top-24 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:self-start">
            <ApiExamples operation={operation} />
          </div>
          <div>
            <ApiResponses operation={operation} />
          </div>
        </div>
      </DocsBody>
    </DocsPage>
  );
}

export const dynamicParams = false;

export function generateStaticParams() {
  return operations.map((operation) => ({ operation: operation.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = getApiPage((await props.params).operation);
  if (!page) return {};
  return buildMetadata({
    title: page.data.title,
    description: page.data.description,
    path: page.url,
  });
}
