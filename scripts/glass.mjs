import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

export const glassFiles = ['glass.js', 'glass.css'];
export async function buildGlass() {
  const notices = await Promise.all([
    'react/LICENSE', 'react-dom/LICENSE', 'scheduler/LICENSE',
    '@zakisheriff/liquid-glass/LICENSE', '@zakisheriff/liquid-glass/THIRD_PARTY_NOTICES.md',
  ].map(path => readFile(new URL('../node_modules/' + path, import.meta.url), 'utf8')));
  return build({
    absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
    entryPoints: ['glass.jsx'], outfile: 'dist/glass.js',
    bundle: true, minify: true, format: 'esm', target: 'es2022',
    legalComments: 'inline', define: { 'process.env.NODE_ENV': '"production"' },
    footer: { js: `/*\n${notices.join('\n').replaceAll('*/', '* /')}\n*/` },
  });
}
