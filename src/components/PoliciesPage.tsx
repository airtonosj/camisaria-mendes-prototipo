import pages from '../../shared/public-pages.json';
import { buildRoute } from '../navigation';
import { whatsappCampaignUrl } from "../data";
import { Brand } from "./Brand";

export type PolicyKind = "privacy" | "exchanges" | "support";

const updatedAt = "11 de agosto de 2026";
const whatsappSupportUrl = whatsappCampaignUrl.replace(
  /text=[^&]*/,
  "text=Ol%C3%A1%2C%20preciso%20de%20atendimento%20sobre%20um%20pedido%20da%20Camisaria%20Mendes.",
);

const policyMeta = {
  privacy: pages['/privacidade'],
  exchanges: pages['/?rota=politica-trocas'],
  support: pages['/?rota=politica-atendimento'],
};

export function InformationPage({ path }: { path: '/sobre' | '/contato' | '/termos' }) {
  const page = pages[path];
  return <div className="policy-page">
    <header className="policy-header"><a href="/"><Brand compact /></a><a href="/">Voltar ao site</a></header>
    <main className="policy-main">
      <div className="policy-intro"><span className="kicker">{page.kicker}</span><h1>{page.title}</h1><p>{page.introduction}</p></div>
      <nav className="policy-tabs" aria-label="Informações"><a href="/sobre">Sobre</a><a href="/contato">Contato</a><a href="/termos">Termos</a></nav>
      <article className="policy-content">
        {page.sections.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
        <section><h2>Políticas da camisaria</h2><p><a href="/privacidade">Privacidade</a> · <a href="/?rota=politica-trocas">Trocas e reembolso</a> · <a href="/?rota=politica-atendimento">Atendimento</a></p></section>
      </article>
      <aside className="policy-contact"><strong>Fale com a Camisaria Mendes</strong><a href={path === '/sobre' ? whatsappCampaignUrl : whatsappSupportUrl}>Abrir WhatsApp</a></aside>
    </main>
  </div>;
}

export function PoliciesPage({ kind }: { kind: PolicyKind }) {
  const meta = policyMeta[kind];
  return (
    <div className="policy-page">
      <header className="policy-header">
        <a href={buildRoute()} aria-label="Voltar ao início"><Brand compact /></a>
        <a href={buildRoute()}>Voltar ao site</a>
      </header>
      <main className="policy-main">
        <div className="policy-intro"><span className="kicker">{meta.kicker}</span><h1>{meta.title}</h1><p>{meta.introduction}</p><small>Última atualização: {updatedAt}</small></div>
        <nav className="policy-tabs" aria-label="Políticas da Camisaria Mendes">
          <a className={kind === "privacy" ? "is-active" : ""} href={buildRoute("politica-privacidade")}>Privacidade</a>
          <a className={kind === "exchanges" ? "is-active" : ""} href={buildRoute("politica-trocas")}>Trocas e reembolso</a>
          <a className={kind === "support" ? "is-active" : ""} href={buildRoute("politica-atendimento")}>Atendimento</a>
        </nav>
        <article className="policy-content">
          {meta.sections.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
        </article>
        <aside className="policy-contact"><div><span className="material-symbols-rounded" aria-hidden="true">support_agent</span><div><strong>Precisa falar sobre um pedido?</strong><p>Tenha em mãos o código da compra e o WhatsApp informado no checkout.</p></div></div><a href={whatsappSupportUrl} target="_blank" rel="noreferrer">Abrir atendimento no WhatsApp</a></aside>
      </main>
    </div>
  );
}
