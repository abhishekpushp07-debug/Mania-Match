import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), 'mania-match-'));
const outputDirectory = join(root, '.local');
const output = join(outputDirectory, process.argv.includes('--template') ? 'portable.template' : 'Mania-Match.html');
const live = process.env.BOLLYPOP_LIVE_ORIGIN || '';
if (live && (new URL(live).protocol !== 'https:' || new URL(live).origin !== live)) {
  throw new Error('BOLLYPOP_LIVE_ORIGIN requires a bare HTTPS origin without a trailing slash.');
}

async function bundle(entry, outputName, options = []) {
  const destination = join(temporary, outputName);
  const metafile = `${destination}.json`;
  const result = spawnSync('esbuild', [entry, '--bundle', '--minify', '--charset=utf8', '--log-level=warning',
    '--log-override:unsupported-dynamic-import=error',
    `--metafile=${metafile}`, `--outfile=${destination}`, ...options], {
    cwd: root, stdio: 'inherit',
  });
  if (result.error?.code === 'ENOENT') throw new Error('Install esbuild and put it on PATH to export the game.');
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`esbuild could not bundle ${entry}.`);

  const { outputs } = JSON.parse(await readFile(metafile, 'utf8'));
  const files = Object.values(outputs);
  const imports = files.flatMap(file => file.imports.map(dependency => dependency.path))
    .filter(path => !path.startsWith('data:'));
  if (imports.length) throw new Error(`Unbundled references in ${entry}: ${imports.join(', ')}`);
  if (files.length !== 1) throw new Error(`Expected one output from ${entry}, received ${files.length}.`);
  return (await readFile(destination, 'utf8')).trim();
}

function replaceTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`Could not find ${pattern} in public/index.html.`);
  return html.replace(pattern, () => replacement);
}

function assertInlineAssets(html) {
  const references = html.matchAll(/\b(?:src|srcset|href|poster|action)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi);
  for (const [, doubleQuoted, singleQuoted, unquoted] of references) {
    const value = doubleQuoted ?? singleQuoted ?? unquoted;
    if (!/^(?:data:|#)/i.test(value)) throw new Error(`Unbundled HTML reference: ${value}`);
  }
}

try {
  const [template, icon, js, css] = await Promise.all([
    readFile(join(root, 'public/index.html'), 'utf8'),
    readFile(join(root, 'public/icons/icon-192.png')),
    bundle('public/app.mjs', 'app.js', [
      '--format=iife', '--define:globalThis.BOLLYPOP_LIVE_ORIGIN=' + JSON.stringify(live),
      '--define:location.protocol="file:"', '--define:window.location.protocol="file:"',
    ]),
    bundle('public/styles.css', 'styles.css', ['--loader:.png=dataurl', '--loader:.webp=dataurl', '--loader:.svg=dataurl', '--loader:.woff2=dataurl']),
  ]);

  // The portable build keeps all resource types inside the document.
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
  let html = template
    .replace(/^[ \t]*<link\b(?=[^>]*\brel=["'](?:manifest|apple-touch-icon)["'])[^>]*>\r?\n?/gim, '')
    .replace(/^[ \t]*<script\b(?=[^>]*\bsrc=["'](?:\.\/|\/)?pwa\.mjs["'])[^>]*>\s*<\/script>\r?\n?/gim, '');
  html = replaceTag(html, /<link\b(?=[^>]*\brel=["']icon["'])[^>]*>/i,
    `<meta http-equiv="Content-Security-Policy" content="${policy}">\n  <link rel="icon" type="image/png" href="data:image/png;base64,${icon.toString('base64')}">`);
  html = replaceTag(html, /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](?:\.\/|\/)?styles\.css["'])[^>]*>/i, '');
  html = replaceTag(html, /<script\b(?=[^>]*\bsrc=["'](?:\.\/|\/)?app\.mjs["'])[^>]*>\s*<\/script>/i, '');
  assertInlineAssets(html);

  html = replaceTag(html, /<\/head>/i, `  <style>${css}</style>\n</head>`);
  html = replaceTag(html, /<\/body>/i, `  <script>${js}</script>\n</body>`);
  // Keep the full Fredoka license in portable and native distributions.
  const license = await readFile(join(root, 'public/OFL.txt'), 'utf8');
  html = html.replace('</body>', () => '<template id="fredoka-license">' + license + '</template>\n</body>');
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(output, html);
  console.log(output);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
