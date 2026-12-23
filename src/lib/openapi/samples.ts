export interface Sample {
  label: string;
  lang: string;
  code: string;
}

interface SampleRequest {
  method: string;
  url: string;
  headers: [name: string, value: string][];
  /** Whose credential the endpoint takes: the backend's API key or the end user's token. */
  auth: 'admin' | 'user' | 'none';
  json?: unknown;
}

const indent = (text: string, spaces: number) => text.replace(/\n/g, `\n${' '.repeat(spaces)}`);

function curl({ method, url, headers, auth, json }: SampleRequest): string {
  const lines = [`curl${method === 'get' ? '' : ` -X ${method.toUpperCase()}`} "${url}"`];
  if (auth !== 'none')
    lines.push(
      `-H "Authorization: Bearer $${auth === 'admin' ? 'PIPEWAVE_API_KEY' : 'USER_TOKEN'}"`,
    );
  for (const [name, value] of headers) lines.push(`-H "${name}: ${value}"`);
  if (json !== undefined)
    lines.push(
      '-H "Content-Type: application/json"',
      `-d '${JSON.stringify(json, null, 2).replaceAll("'", "'\\''")}'`,
    );
  return lines.join(' \\\n  ');
}

function javascript({ method, url, headers, auth, json }: SampleRequest): string {
  const headerLines = [
    ...(auth === 'none'
      ? []
      : [
          `Authorization: \`Bearer \${${auth === 'admin' ? 'process.env.PIPEWAVE_API_KEY' : 'userToken'}}\`,`,
        ]),
    ...headers.map(([name, value]) => `'${name}': '${value}',`),
    ...(json === undefined ? [] : [`'Content-Type': 'application/json',`]),
  ];
  const options = [
    ...(method === 'get' ? [] : [`method: '${method.toUpperCase()}',`]),
    ...(headerLines.length ? [`headers: {\n    ${headerLines.join('\n    ')}\n  },`] : []),
    ...(json === undefined
      ? []
      : [`body: JSON.stringify(${indent(JSON.stringify(json, null, 2), 2)}),`]),
  ];
  const args = options.length ? `, {\n  ${options.join('\n  ')}\n}` : '';
  return `const response = await fetch('${url}'${args});

if (!response.ok) throw new Error(\`Pipewave returned \${response.status}\`);
console.log(await response.json());`;
}

function pythonLiteral(value: unknown, depth = 1): string {
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (value === null) return 'None';
  if (Array.isArray(value)) return `[${value.map((item) => pythonLiteral(item, depth)).join(', ')}]`;
  if (typeof value === 'object') {
    const pad = '    '.repeat(depth + 1);
    const lines = Object.entries(value).map(
      ([key, item]) => `${pad}${JSON.stringify(key)}: ${pythonLiteral(item, depth + 1)},`,
    );
    return `{\n${lines.join('\n')}\n${'    '.repeat(depth)}}`;
  }
  return JSON.stringify(value);
}

function python({ method, url, auth, json }: SampleRequest): string {
  const args = [
    `"${url}",`,
    ...(auth === 'none'
      ? []
      : [`headers={"Authorization": f"Bearer {os.environ['PIPEWAVE_API_KEY']}"},`]),
    ...(json === undefined ? [] : [`json=${pythonLiteral(json)},`]),
    'timeout=10,',
  ];
  return `${auth === 'none' ? '' : 'import os\n\n'}import requests

response = requests.${method}(
    ${args.join('\n    ')}
)
response.raise_for_status()
print(response.json())`;
}

export function buildSamples(request: SampleRequest): Sample[] {
  const samples: Sample[] = [
    { label: 'cURL', lang: 'bash', code: curl(request) },
    { label: 'JavaScript', lang: 'javascript', code: javascript(request) },
  ];
  // Endpoints that take the end user's token are called from the client app.
  if (request.auth !== 'user')
    samples.push({ label: 'Python', lang: 'python', code: python(request) });
  return samples;
}
