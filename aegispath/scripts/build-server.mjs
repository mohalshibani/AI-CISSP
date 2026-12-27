import esbuild from 'esbuild';
import fs from 'node:fs';

fs.mkdirSync('dist-server', { recursive: true });

await esbuild.build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: 'dist-server/index.mjs',
  external: [
    'express',
    'cors',
    'dotenv',
    'zod',
    'node:sqlite',
    'node:fs',
    'node:path',
    'node:crypto',
    'node:url',
  ],
  sourcemap: true,
});

console.log('Built server bundle -> dist-server/index.mjs');
