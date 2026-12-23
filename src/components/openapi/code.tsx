import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc';

export function Code({ lang, code, title }: { lang: string; code: string; title?: string }) {
  return (
    <ServerCodeBlock
      lang={lang}
      code={code}
      themes={{ light: 'vitesse-light', dark: 'vitesse-dark' }}
      codeblock={{ title, className: 'my-4' }}
    />
  );
}
