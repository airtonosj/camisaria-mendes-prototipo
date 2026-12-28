import { test, expect } from '@playwright/test';

test('public pages are readable without scripts and negotiate Markdown', async ({ request, page }) => {
  const map = await (await request.get('/sitemap.xml')).text();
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
