// Everything into one file you can double-click: plus-one.html
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dir, '..');
export async function build() {
  const r = await Bun.build({ entrypoints: [join(root, 'src/main.js')], target: 'browser', minify: true });
  if (!r.success) { console.error(r.logs.join('\n')); throw new Error('build failed'); }
  const js = (await r.outputs[0].text()).replace(/<\/script/g, '<\\/script'), css = await Bun.file(join(root, 'src/style.css')).text();
  const font = async n => { const b = Buffer.from(await Bun.file(join(root, `assets/${n}`)).arrayBuffer()).toString('base64'); return b; };
  const fonts = `@font-face{font-family:Inter;font-weight:400;src:url(data:font/ttf;base64,${await font('Inter-400.ttf')})}@font-face{font-family:Inter;font-weight:500;src:url(data:font/ttf;base64,${await font('Inter-500.ttf')})}`;
  const html = (await Bun.file(join(root, 'src/page.html')).text()).replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  await Bun.write(join(root, 'plus-one.html'), html); return html.length;
}
if (import.meta.main) console.log('plus-one.html', ((await build()) / 1024).toFixed(0) + ' KB');
