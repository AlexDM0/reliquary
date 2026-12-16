import { defineConfig } from 'tsdown';

export default defineConfig({
  entry:     ['src/index.ts', 'src/anti-slop-plugin.ts', 'src/alignment-plugin.ts'],
  format:    ['esm'],
  dts:       true,
  clean:     true,
  sourcemap: true,
  external:  ['oxlint', '@oxlint/plugins'],
});
