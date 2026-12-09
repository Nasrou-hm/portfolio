import { readFile, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true }
});

try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const renderedApp = renderToString(createElement(App));
  const indexPath = new URL('../dist/index.html', import.meta.url);
  const indexHtml = await readFile(indexPath, 'utf8');
  const emptyRoot = '<div id="root"></div>';

  if (!indexHtml.includes(emptyRoot)) {
    throw new Error('Could not find the empty #root element in dist/index.html.');
  }

  await writeFile(
    indexPath,
    indexHtml.replace(emptyRoot, `<div id="root">${renderedApp}</div>`),
    'utf8'
  );

  const lastmod = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://nasrou-hm-portfolio.vercel.app/</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
</urlset>
`;
  await writeFile(new URL('../dist/sitemap.xml', import.meta.url), sitemap, 'utf8');
} finally {
  await server.close();
}
