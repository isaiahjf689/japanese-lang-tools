import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// One id per build. The app compares its own id with dist/version.json to know a newer deploy is live.
const BUILD_ID = (process.env.GITHUB_SHA || '').slice(0, 10) || Date.now().toString(36);

// Fills sw.js with this build's files and a version hash, so installed copies update on every deploy.
function serviceWorkerManifest() {
  let outDir;
  return {
    name: 'sw-manifest',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    writeBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const guide = readdirSync(join(outDir, 'guide')).map((f) => `guide/${f}`); // the whole guide, for offline reading
      const files = ['./', ...built, ...guide, 'tok-worker.js', 'vendor/kuromoji.js', 'data.json', 'manifest.webmanifest',
        'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
      // Hash file contents (not just names) so a data.json or worker change is a new version too.
      const hash = createHash('sha256');
      for (const f of files.slice(1).sort()) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = hash.digest('hex').slice(0, 10);
      const path = join(outDir, 'sw.js');
      const src = readFileSync(path, 'utf8')
        .replace("'__VERSION__'", JSON.stringify('jptools-' + version))
        .replace("['__FILES__']", JSON.stringify(files));
      writeFileSync(path, src);
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ version: BUILD_ID }));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorkerManifest()],
  define: { __APP_VERSION__: JSON.stringify(process.env.VITEST ? 'test-build' : BUILD_ID) },
  test: {
    environment: 'jsdom',
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
