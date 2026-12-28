import pages from '../../../shared/public-pages.json' with { type: 'json' };
import { publicCampaignCatalog } from '../campaigns/service.mjs';
import { campaignPreviewHtml } from './campaign-preview.mjs';

const home = {
  title: 'A camisa da sua turma, do seu jeito.',
  introduction: 'A Camisaria Mendes cria camisetas personalizadas para turmas, cursos e formandos.',
  sections: [
    ['Já recebeu o acesso da sua turma?', 'Abra o link ou use o código enviado pelo representante. Escolha modelo, cor e tamanho e confira o pedido antes de pagar.'],
    ['Quer criar uma campanha?', 'Fale com a equipe pelo WhatsApp para começar a campanha da sua turma.'],
  ],
};
const phone = '+559887780960';
const whatsapp = 'https://wa.me/' + phone.slice(1);
const links = {
  '/': 'Camisaria Mendes', '/campanhas': 'Campanhas abertas', '/sobre': 'Sobre nós',
  '/contato': 'Contato', '/termos': 'Termos de uso e compra', '/privacidade': 'Privacidade',
  '/?rota=politica-trocas': 'Trocas e reembolso', '/?rota=politica-atendimento': 'Atendimento',
};
export const publicPaths = Object.keys(links);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const md = value => String(value).replace(/[\r\n]+/g, ' ').replace(/[\\*`_<>[\]#|]/g, '\\$&');
const mdLink = (label, url) => '- [' + md(label) + '](' + url + ')';

export function llmsText(base) {
  const entries = publicPaths.map(path => mdLink(links[path], new URL(path, base).href));
  return ['# Camisaria Mendes', '', '> ' + home.introduction, '', '## Campanhas e contato', '',
    ...entries.slice(0, 4), '', '## Termos e políticas', '', ...entries.slice(4), ''].join('\n');
}

function schema(base, href, page, products) {
  const org = base + '/#organizacao';
  const site = base + '/#site';
  const graph = [
    { '@type': 'Organization', '@id': org, name: 'Camisaria Mendes', url: base + '/', telephone: phone,
      address: { '@type': 'PostalAddress', addressLocality: 'São Luís', addressRegion: 'MA', addressCountry: 'BR' },
      logo: new URL('/logo-mendes.webp', base).href,
      sameAs: ['https://www.instagram.com/camisariamendes/'],
      description: home.introduction, contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', url: whatsapp, telephone: phone } },
    { '@type': 'WebSite', '@id': site, name: 'Camisaria Mendes', url: base + '/', inLanguage: 'pt-BR', publisher: { '@id': org } },
    { '@type': page.type || 'WebPage', name: page.title, url: href, description: page.introduction,
      isPartOf: { '@id': site }, inLanguage: 'pt-BR' },
  ];
  if (href !== base + '/') {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [base + '/', href].map((item, i) =>
      ({ '@type': 'ListItem', position: i + 1, item, name: i ? page.title : 'Camisaria Mendes' })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [...graph, ...products] }).replace(/</g, '\\u003c');
}

function render(html, base, path, page, { preview = false, filtered = false, products = [] } = {}) {
  const href = new URL(path, base).href;
  const { title, introduction, sections } = page;
  const nav = Object.entries({ ...links, [whatsapp]: 'WhatsApp da Camisaria Mendes' });
  const markdown = ['# ' + md(title), '', md(introduction), '',
    ...sections.flatMap(([name, text, link]) => [link ? mdLink(name, new URL(link, base).href) : '## ' + md(name), '', md(text), '']),
    '## Links', '', ...nav.map(([url, label]) => mdLink(label, new URL(url, base).href)), ''].join('\n');
  const anchor = (url, label) => '<a href="' + escapeHtml(url) + '">' + escapeHtml(label) + '</a>';
  const body = '<div class="policy-page"><main class="policy-main"><div class="policy-intro"><h1>' +
    escapeHtml(title) + '</h1><p>' + escapeHtml(introduction) + '</p></div><article class="policy-content">' +
    sections.map(([name, text, link]) => '<section><h2>' + (link ? anchor(link, name) : escapeHtml(name)) +
      '</h2><p>' + escapeHtml(text) + '</p></section>').join('') + '</article><nav class="policy-tabs">' +
    nav.map(([url, label]) => anchor(url, label)).join('') + '</nav></main></div>';
  let tags = '';
  if (!preview) {
    tags = filtered ? '<meta name="robots" content="noindex" />' : '<link rel="canonical" href="' + escapeHtml(href) + '" />';
    if (path !== '/') html = html.replace(/<title>[\s\S]*?<\/title>/i, () => '<title>' + escapeHtml(title) + ' | Camisaria Mendes</title>')
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?\s*>/i, () => '<meta name="description" content="' + escapeHtml(introduction) + '" />');
  }
  tags += '<script type="application/ld+json">' + schema(base, href, page, products) + '</script>';
  return { html: html.replace('</head>', () => tags + '</head>').replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>'), markdown };
}

async function catalogDocument(html, url, base, loader) {
  const number = Number(url.searchParams.get('pagina'));
  const page = Number.isSafeInteger(number) && number > 0 && number <= 10000 ? number : 1;
  const search = url.searchParams.get('busca') ?? '';
  let catalog;
  try { catalog = await loader({ page, search }); } catch { return noIndex(html); }
  const sections = catalog.campaigns.map(c => [c.title, c.subtitle || '', new URL('/?campanha=' + encodeURIComponent(c.code), base).href]);
  if (page * catalog.pageSize < catalog.total) {
    sections.push(['Próxima página', '', '/campanhas?pagina=' + (page + 1) + (search ? '&busca=' + encodeURIComponent(search) : '')]);
  }
  return render(html, base, '/campanhas' + (page > 1 ? '?pagina=' + page : ''), {
    title: 'Campanhas abertas', type: 'CollectionPage', sections,
    introduction: catalog.total ? 'Escolha uma campanha para conhecer os modelos disponíveis.' : 'Nenhuma campanha encontrada.',
  }, { filtered: Boolean(search) });
}

export async function publicCampaignDocumentHtml(html, requestUrl, base, loader = publicCampaignCatalog) {
  const url = new URL(requestUrl, base);
  if (url.pathname.replace(/\/$/, '') !== '/campanhas') return html;
  return (await catalogDocument(html, url, base, loader)).html;
}

function noIndex(html, status = 200) {
  return { html: html.includes('name="robots"') ? html : html.replace('</head>', '<meta name="robots" content="noindex"></head>'), status };
}

export async function frontendDocument(html, requestUrl, base, getCampaign) {
  const url = new URL(requestUrl, base);
  const params = url.searchParams;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const route = params.get('rota');
  if (['/acesso-camisaria', '/acompanhar-pedido'].includes(path)) return noIndex(html);
  if (!publicPaths.includes(path) && path !== '/index.html') {
    return { status: 404, html: '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Página não encontrada</title><h1>Página não encontrada</h1><a href="/">Voltar à Camisaria Mendes</a></html>' };
  }
  if (route) {
    const key = route === 'politica-privacidade' ? '/privacidade' : '/?rota=' + route;
    return Object.hasOwn(pages, key) ? render(html, base, key, pages[key]) : noIndex(html);
  }
  if (path === '/campanhas') return catalogDocument(html, url, base, publicCampaignCatalog);
  if (Object.hasOwn(pages, path)) return render(html, base, path, { ...pages[path],
    type: path === '/sobre' ? 'AboutPage' : path === '/contato' ? 'ContactPage' : 'WebPage' });
  const code = params.get('campanha')?.trim().toUpperCase();
  const personal = ['pedido','retomar','token','cupom'].some(key => params.has(key));
  if (!code) return personal ? noIndex(html) : render(html, base, '/', home);
  if (code.length > 100) return noIndex(html, 404);
  let campaign;
  try { campaign = await getCampaign(code); } catch (error) {
    return noIndex(html, error.status === 404 ? 404 : 200);
  }
  const preview = await campaignPreviewHtml(html, requestUrl, base, async () => campaign);
  if (personal || !campaign.isPublic || campaign.phase !== 'receiving_orders' || !(Date.parse(campaign.deadlineAt) >= Date.now())) return noIndex(preview);
  const canonical = '/?campanha=' + encodeURIComponent(campaign.code);
  const products = campaign.variants.map(v => {
    const stocks = campaign.skuStocks?.filter(s => s.modelCode === v.model.code && s.colorName === v.color.name);
    const offers = { '@type': 'Offer', priceCurrency: 'BRL', price: (v.unitPriceCents / 100).toFixed(2), url: new URL(canonical, base).href };
    if (stocks?.length) offers.availability = 'https://schema.org/' + (stocks.every(s => s.soldOut) ? 'OutOfStock' : 'InStock');
    return { '@type': 'Product', name: v.model.name + ' · ' + v.color.name, color: v.color.name, offers };
  });
  return render(preview, base, canonical, {
    title: campaign.title, introduction: campaign.subtitle || 'Modelos da campanha',
    sections: products.map(p => [p.name, 'R$ ' + p.offers.price.replace('.', ',') + (p.offers.availability?.endsWith('OutOfStock') ? ' · Esgotado' : '')]),
  }, { preview: true, products });
}
