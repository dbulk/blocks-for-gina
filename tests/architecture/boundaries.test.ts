import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const srcDir = join(process.cwd(), 'src');

// Layers each folder must not import from. There are no per-file exceptions.
const FORBIDDEN_IMPORTS: Record<string, string[]> = {
  core: ['presentation', 'rendering', 'persistence', 'audio', 'run', 'bootstrap'],
  persistence: ['presentation', 'rendering', 'audio', 'run', 'bootstrap'],
  presentation: ['audio', 'run', 'bootstrap'],
  rendering: ['presentation', 'persistence', 'audio', 'run', 'bootstrap'],
  run: ['bootstrap']
};

const findOffenders = (layer: string, forbidden: string[]): string[] => {
  const pattern = new RegExp(`from '(@|\\.\\.|\\.\\./\\.\\.)/(${forbidden.join('|')})/`);
  return (readdirSync(join(srcDir, layer), { recursive: true }) as string[])
    .filter((name) => name.endsWith('.ts'))
    .filter((name) => pattern.test(readFileSync(join(srcDir, layer, name), 'utf8')));
};

describe('architecture boundaries', () => {
  it.each(Object.entries(FORBIDDEN_IMPORTS))('%s does not import from %s', (layer, forbidden) => {
    expect(findOffenders(layer, forbidden)).toEqual([]);
  });
});
