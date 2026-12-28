import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicCampaignDocumentHtml } from '../../api/modules/media/public-campaign-html.mjs';
import { validApiResponse } from '../../shared/response-contracts.mjs';

const shell = '<html><head><title>Original</title></head><body><div id="root"></div></body></html>';

test('public listing exposes crawlable campaign and next-page links without injecting titles', async () => {
  const html = await publicCampaignDocumentHtml(shell, '/campanhas', 'https://camisaria.example/', async () => ({
    campaigns: [{ code: 'TURMA-1', title: '<script>Turma</script>', subtitle: 'Arte & turma' }],
    pageSize: 12, total: 24,
  }));
  assert.match(html, /href="https:\/\/camisaria\.example\/\?campanha=TURMA-1"/);
  assert.match(html, /href="\/campanhas\?pagina=2"/);
  assert.match(html, /&lt;script&gt;Turma&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>Turma<\/script>/);
  assert.match(html, /rel="canonical"/);
});

test('filtered listing is not indexed as a duplicate page', async () => {
  const html = await publicCampaignDocumentHtml(shell, '/campanhas?busca=turma', 'https://camisaria.example/', async () => ({ campaigns: [], pageSize: 12, total: 0 }));
  assert.match(html, /name="robots" content="noindex"/);
});

test('browser accepts the public catalog response and rejects incomplete items', () => {
  const payload = { campaigns: [{ code: 'TURMA-1', title: 'Turma 1', subtitle: null, deadlineAt: '2027-12-31T00:00:00.000Z', imageUrl: '/uploads/photo.webp' }], total: 1, page: 1, pageSize: 12 };
  assert.equal(validApiResponse('/campaigns/public?pagina=1', 'GET', payload), true);
  assert.equal(validApiResponse('/campaigns/public?pagina=1', 'GET', { ...payload, campaigns: [{ code: 'TURMA-1' }] }), false);
});

test('public documents isolate private data and escape campaign text in every format', async () => {
  const { frontendDocument } = await import('../../api/modules/media/public-campaign-html.mjs');
  const base = 'https://camisaria.example';
  const campaign = {
    title: '</script><script>bad()</script>', code: 'ABC', phase: 'receiving_orders',
    deadlineAt: '2099-01-01', representativeWhatsapp: 'PRIVATE_CONTACT',
    variants: [{ model: { name: 'Tradicional', code: 'T' }, color: { name: 'Azul' }, unitPriceCents: 4590 }],
  };
  const load = async () => campaign;
  const hidden = await frontendDocument(shell, '/?campanha=ABC', base, load);
  assert.match(hidden.html, /noindex/);
  assert.equal(hidden.markdown, undefined);
  campaign.isPublic = true;
  const doc = await frontendDocument(shell, '/?campanha=ABC&utm_source=tracking', base, load);
  assert.doesNotMatch(doc.html + doc.markdown, /PRIVATE_CONTACT|<script>bad|utm_source/);
  assert.match(doc.markdown, /45,90/);
  const graph = JSON.parse(doc.html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  assert.equal(graph.find(n => n['@type'] === 'Product').offers.price, '45.90');
  for (const query of ['retomar=SECRET', 'cupom=SECRET', 'pedido=SECRET']) {
    const result = await frontendDocument(shell, '/?campanha=ABC&' + query, base, load);
    assert.equal(result.markdown, undefined);
    assert.doesNotMatch(result.html, /SECRET|ld\+json/);
    assert.match(result.html, /noindex/);
  }
});

test('organization publishes only the approved locality in its postal address', async () => {
  const { frontendDocument } = await import('../../api/modules/media/public-campaign-html.mjs');
  const { html } = await frontendDocument(shell, '/', 'https://camisaria.example');
  const graph = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  assert.deepEqual(graph.find(node => node['@type'] === 'Organization').address, {
    '@type': 'PostalAddress', addressLocality: 'São Luís', addressRegion: 'MA', addressCountry: 'BR',
  });
});
