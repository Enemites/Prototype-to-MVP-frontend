// Node resolve hook: `import x from '../model'` → try .js / /index.js like Vite does.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(spec, ctx, next) {
  if ((spec.startsWith('./') || spec.startsWith('../')) && !/\.[mc]?jsx?$/.test(spec) && ctx.parentURL) {
    for (const ext of ['.js', '/index.js']) {
      const u = new URL(spec + ext, ctx.parentURL);
      if (existsSync(fileURLToPath(u))) return next(u.href, ctx);
    }
  }
  return next(spec, ctx);
}
