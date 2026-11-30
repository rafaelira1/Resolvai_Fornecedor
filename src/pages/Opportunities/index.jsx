import { useCallback, useEffect, useState } from 'react'
import { useProviderData } from '../../hooks/useProviderData'
import { providerCacheKeys } from '../../services/providerCacheData'
import { prefetchOpportunity } from '../../services/opportunityPrefetch'
import { formatOpportunityDate, getOpportunities, getUrgency } from '../../services/opportunities'
import { getOpenProposals } from '../../services/proposals'
import '../../styles/opportunities.css'

const tabs = [
  { id: 'oportunidades', href: '/oportunidades', label: 'Oportunidades' },
  { id: 'propostas', href: '/oportunidades?aba=propostas', label: 'Propostas enviadas' },
]
const proposalsPageSize = 10
const currency = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
const categoryClass = category => `opportunities-category category-${category.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, '')}`

function currentTab() {
  return new URLSearchParams(window.location?.search ?? '').get('aba') === 'propostas' ? 'propostas' : 'oportunidades'
}

function OpportunitiesPage() {
  const tab = currentTab()

  useEffect(() => {
    document.title = `${tab === 'propostas' ? 'Propostas enviadas' : 'Oportunidades'} | ResolvAI Fornecedor`
  }, [tab])

  return (
    <div className="opportunities-page">
      <div className="opportunities-content">
        <header className="opportunities-heading">
          <h1>{tab === 'propostas' ? 'Propostas enviadas' : 'Feed de Pedidos'}</h1>
          <p>{tab === 'propostas'
            ? 'Propostas aguardando a decisão do cliente. Você pode ajustá-las enquanto não forem escolhidas.'
            : 'Pedidos abertos compatíveis com as especialidades do seu perfil profissional.'}</p>
        </header>
        <nav className="opportunities-tabs" aria-label="Seções de oportunidades">
          {tabs.map(item => <a key={item.id} href={item.href} aria-current={tab === item.id ? 'page' : undefined}>{item.label}</a>)}
        </nav>
        {tab === 'propostas' ? <SentProposals /> : <OpportunityFeed />}
      </div>
    </div>
  )
}

function OpportunityFeed() {
  const [filters, setFilters] = useState({ search: '', category: '', sort: 'recent', page: 1 })
  const [search, setSearch] = useState('')
  // Orders that already have this provider's proposal live in the "Propostas enviadas" tab.
  const query = { ...filters, excludeMine: true }
  const load = useCallback(options => getOpportunities({ ...query, ...options }), [filters]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data, error, loading, reload, previousData, refreshing } = useProviderData(load, { cacheKey: providerCacheKeys.opportunities(query) })
  const specialties = data?.specialties ?? previousData?.specialties ?? []
  const items = data?.items ?? []
  const total = data?.totalItems ?? 0

  function updateFilter(field, value) {
    setFilters(previous => previous[field] === value && previous.page === 1 ? previous : ({ ...previous, [field]: value, page: 1 }))
  }

  function submitSearch(event) {
    event.preventDefault()
    updateFilter('search', search.trim())
  }

  return <>
    <section className="opportunities-stats" aria-label="Resumo das oportunidades">
      <article className="opportunities-stat available">
        <strong>{data ? total : '—'}</strong>
        <span>Pedidos encontrados</span>
        <small>Compatíveis com seu perfil{filters.search || filters.category ? ' e os filtros' : ''}</small>
      </article>
      <article className="opportunities-stat matches">
        <strong>{data ? specialties.length : '—'}</strong>
        <span>Suas especialidades ativas</span>
        <small><a href="/meu-perfil">Gerenciar especialidades</a></small>
      </article>
    </section>

    <section className="opportunities-board" aria-label="Lista de oportunidades" aria-busy={loading}>
      <div className="opportunities-toolbar">
        <form className="opportunities-search-form" onSubmit={submitSearch} role="search">
          <label className="opportunities-search">
            <span className="sr-only">Buscar pedidos</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
            <input type="search" value={search} maxLength={200} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar pedidos..." />
          </label>
          <button className="opportunities-control" type="submit">Buscar</button>
        </form>

        <div className="opportunities-filters" aria-label="Filtrar por categoria">
          {[{ codigo: '', nome: 'Todos' }, ...specialties].map((item) => (
            <button key={item.codigo} className={filters.category === item.codigo ? 'active' : ''} type="button" onClick={() => updateFilter('category', item.codigo)} aria-pressed={filters.category === item.codigo}>
              {item.nome}
            </button>
          ))}
        </div>

        <label className="opportunities-sort">
          <span className="sr-only">Ordenar pedidos</span>
          <select value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)}>
            <option value="recent">Ordenar: Mais recentes</option>
            <option value="proposals">Ordenar: Menos propostas</option>
          </select>
        </label>
      </div>

      {loading && <div className="opportunities-empty" role="status">Carregando oportunidades…</div>}
      {!loading && refreshing && <p role="status">Atualizando oportunidades…</p>}
      {error && <div className="opportunities-empty opportunities-error" role="alert"><strong>{error.message}</strong><button className="opportunities-control" type="button" onClick={reload}>Tentar novamente</button></div>}
      {items.length > 0 && <div className="opportunities-table-scroll">
        <div className="opportunities-table" role="table" aria-label="Todos os pedidos">
          <div className="opportunities-row opportunities-table-head" role="row">
            <span role="columnheader">Pedido</span>
            <span role="columnheader">Categoria</span>
            <span role="columnheader">Localização</span>
            <span role="columnheader">Propostas</span>
            <span role="columnheader">Urgência</span>
            <span role="columnheader">Ação</span>
          </div>

          {items.map((opportunity) => (
            <div className="opportunities-row" role="row" key={opportunity.id}>
              <div className="opportunities-request" role="cell">
                <strong>{opportunity.title}</strong>
                <small>Publicado em {formatOpportunityDate(opportunity.createdAt)}</small>
              </div>
              <div role="cell"><span className={categoryClass(opportunity.category)}>{opportunity.category}</span></div>
              <span role="cell">{opportunity.location || 'Não informada'}</span>
              <div role="cell"><span className={`opportunities-proposals ${opportunity.proposalsCount === 0 ? 'empty' : ''}`}>{opportunity.proposalsCount} {opportunity.proposalsCount === 1 ? 'enviada' : 'enviadas'}</span></div>
              <div role="cell"><span className={`opportunities-urgency urgency-${getUrgency(opportunity.urgency).tone}`}>{getUrgency(opportunity.urgency).label}</span></div>
              <div role="cell"><a className="opportunities-view-button primary" href={`/oportunidades/detalhes?id=${opportunity.id}`} onMouseEnter={() => prefetchOpportunity(opportunity.id)} onFocus={() => prefetchOpportunity(opportunity.id)} onPointerDown={() => prefetchOpportunity(opportunity.id)}>Ver Pedido</a></div>
            </div>
          ))}
        </div>
      </div>}

      {data && !error && items.length === 0 && (
        <div className="opportunities-empty" role="status">
          <strong>Nenhuma oportunidade encontrada</strong>
          <span>{specialties.length === 0 ? 'Adicione especialidades ativas ao seu perfil para receber oportunidades.'
            : filters.search || filters.category ? 'Tente buscar outro termo ou alterar os filtros.' : 'Ainda não há pedidos abertos nas suas especialidades sem proposta sua. Confira Propostas enviadas ou atualize.'}</span>
          {filters.page > 1 && <button className="opportunities-control" type="button" onClick={() => updateFilter('page', 1)}>Voltar à primeira página</button>}
        </div>
      )}

      {data && total > 0 && (
        <footer className="opportunities-footer">
          <span>Exibindo {items.length} de {total} oportunidades</span>
          <nav className="opportunities-pagination" aria-label="Páginas de oportunidades">
            <button className="opportunities-control" type="button" disabled={filters.page <= 1} onClick={() => setFilters(previous => ({ ...previous, page: previous.page - 1 }))}>Anterior</button>
            <span>Página {data.page} de {data.totalPages}</span>
            <button className="opportunities-control" type="button" disabled={filters.page >= data.totalPages} onClick={() => setFilters(previous => ({ ...previous, page: previous.page + 1 }))}>Próxima</button>
          </nav>
        </footer>
      )}
    </section>
  </>
}

function SentProposals() {
  const [page, setPage] = useState(1)
  const load = useCallback(options => getOpenProposals(options), [])
  const { data, error, loading, reload, refreshing } = useProviderData(load, { cacheKey: providerCacheKeys.openProposals })
  const proposals = data ?? []
  const totalPages = Math.max(1, Math.ceil(proposals.length / proposalsPageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = proposals.slice((currentPage - 1) * proposalsPageSize, currentPage * proposalsPageSize)
  const viewed = proposals.filter(proposal => proposal.status === 'Viewed').length

  return <>
    <section className="opportunities-stats" aria-label="Resumo das propostas enviadas">
      <article className="opportunities-stat available">
        <strong>{data ? proposals.length : '—'}</strong>
        <span>Propostas em aberto</span>
        <small>Aguardando a decisão do cliente</small>
      </article>
      <article className="opportunities-stat matches">
        <strong>{data ? viewed : '—'}</strong>
        <span>Visualizadas pelo cliente</span>
        <small>O cliente já abriu estas propostas</small>
      </article>
    </section>

    <section className="opportunities-board" aria-label="Lista de propostas enviadas" aria-busy={loading}>
      <div className="opportunities-toolbar opportunities-toolbar-compact">
        <span className="opportunities-toolbar-note">Propostas aceitas aparecem em <a href="/pedidos">Meus Pedidos</a>.</span>
      </div>

      {loading && <div className="opportunities-empty" role="status">Carregando propostas enviadas…</div>}
      {!loading && refreshing && <p role="status">Atualizando propostas…</p>}
      {error && <div className="opportunities-empty opportunities-error" role="alert"><strong>{error.message}</strong><button className="opportunities-control" type="button" onClick={reload}>Tentar novamente</button></div>}
      {visible.length > 0 && <div className="opportunities-table-scroll">
        <div className="opportunities-table" role="table" aria-label="Propostas enviadas">
          <div className="opportunities-row opportunities-proposal-row opportunities-table-head" role="row">
            <span role="columnheader">Pedido</span>
            <span role="columnheader">Categoria</span>
            <span role="columnheader">Valor</span>
            <span role="columnheader">Prazo</span>
            <span role="columnheader">Situação</span>
            <span role="columnheader">Ação</span>
          </div>
          {visible.map(proposal => {
            const target = `/oportunidades/proposta?id=${encodeURIComponent(proposal.orderId)}&proposta=${encodeURIComponent(proposal.id)}&modo=ver`
            return <div className="opportunities-row opportunities-proposal-row" role="row" key={proposal.id}>
              <div className="opportunities-request" role="cell">
                <strong>{proposal.orderTitle}</strong>
                <small>Enviada em {formatOpportunityDate(proposal.createdAt)}{proposal.orderLocation ? ` · ${proposal.orderLocation}` : ''}</small>
              </div>
              <div role="cell">{proposal.orderCategory ? <span className={categoryClass(proposal.orderCategory)}>{proposal.orderCategory}</span> : '—'}</div>
              <strong role="cell" className="opportunities-value">{currency(proposal.value)}</strong>
              <span role="cell">{proposal.deadline || (proposal.deadlineDays ? `${proposal.deadlineDays} dias` : 'Não informado')}</span>
              <div role="cell"><span className={`opportunities-proposal-status status-${proposal.status.toLowerCase()}`}>{proposal.status === 'Viewed' ? 'Visualizada' : 'Enviada'}</span></div>
              <div role="cell"><a className="opportunities-view-button primary" href={target} aria-label={`Ver proposta para ${proposal.orderTitle}`}>Ver</a></div>
            </div>
          })}
        </div>
      </div>}

      {data && !error && proposals.length === 0 && (
        <div className="opportunities-empty" role="status">
          <strong>Nenhuma proposta em aberto</strong>
          <span>As propostas que você enviar aparecem aqui até o cliente decidir.</span>
          <a className="opportunities-view-button primary opportunities-empty-action" href="/oportunidades">Ver oportunidades</a>
        </div>
      )}

      {proposals.length > 0 && (
        <footer className="opportunities-footer">
          <span>Exibindo {visible.length} de {proposals.length} propostas</span>
          {totalPages > 1 && <nav className="opportunities-pagination" aria-label="Páginas de propostas">
            <button className="opportunities-control" type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Anterior</button>
            <span>Página {currentPage} de {totalPages}</span>
            <button className="opportunities-control" type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Próxima</button>
          </nav>}
        </footer>
      )}
    </section>
  </>
}

export default OpportunitiesPage
