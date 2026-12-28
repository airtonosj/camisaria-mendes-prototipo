import { test, expect } from '@playwright/test';

test('public pages are readable without scripts and negotiate Markdown', async ({ request, page }) => {
  const map = await (await request.get('/sitemap.xml')).text();
  expect(map.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)).toHaveLength(map.match(/<loc>/g).length);
  const responseHome = await request.get('/');
  const home = await responseHome.text();
  const graph = JSON.parse(home.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  const org = graph.find(node => node['@type'] === 'Organization');
  expect(org.sameAs).toContain('https://www.instagram.com/camisariamendes/');
  expect(org.logo).toBe(new URL('/logo-mendes.webp', responseHome.url()).href);
  expect((await request.get('/logo-mendes.webp')).headers()['content-type']).toContain('image/webp');
  const guide = await request.get('/llms.txt');
  expect(guide.headers()['content-type']).toContain('text/plain');
  expect(await guide.text()).toMatch(/^# Camisaria Mendes\n\n> /);
  expect(await (await request.get('/robots.txt')).text()).toContain('Content-Signal: search=yes, ai-train=no');
  for (const path of ['/', '/campanhas', '/sobre', '/contato', '/termos', '/privacidade', '/?rota=politica-trocas', '/?rota=politica-atendimento']) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers().link).toContain('/llms.txt');
    expect(response.headers().vary).toContain('Accept');
    const html = await response.text();
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('application/ld+json');
    expect(map).toContain('<loc>' + response.url() + '</loc>');
    const alternate = await request.get(path, { headers: { Accept: 'text/markdown' } });
    expect(alternate.headers()['content-type']).toContain('text/markdown');
    expect(await alternate.text()).toMatch(/^# /);
  }
  expect((await request.get('/pagina-inexistente')).status()).toBe(404);
  expect((await request.get('/?rota=admin')).headers()['x-robots-tag']).toBe('noindex');
  for (const path of ['/sobre', '/contato', '/termos', '/privacidade']) {
    await page.goto(path);
    await expect(page.locator('.policy-header')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.locator('html').evaluate(element => element.scrollWidth <= element.clientWidth)).toBeTruthy();
  }
});
