import { useCallback, useEffect, useRef, useState } from 'react'
import { useProviderSession } from '../../hooks/useProviderSession'
import { useProviderData } from '../../hooks/useProviderData'
import { providerCacheKeys } from '../../services/providerCacheData'
import { getOpportunity } from '../../services/opportunities'
import { getProposal, sendProposal, updateProposal } from '../../services/proposals'
import { getOpportunityPhotoUrl } from '../../services/opportunities'
import '../../styles/send-proposal.css'

const currency = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value / 100)
const maxPhotos = 5
const maxPhotoBytes = 5 * 1024 * 1024

function FormIcon({ name }) {
  const paths = {
    arrow: <path d="M19 12H5m6-6-6 6 6 6" />,
    camera: <><path d="M3 7h5l2-3h4l2 3h5v14H3Z" /><circle cx="12" cy="13" r="4" /></>,
    send: <><path d="m3 3 18 9-18 9 4-9Z" /><path d="M7 12h14" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    document: <><path d="M14 3H5v18h14V8Zm0 0v5h5M8 12h8m-8 4h5" /></>,
    check: <path d="m5 12.5 4.5 4.5L19 7" />,
    list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>,
    pencil: <><path d="M4 20h4L19 9l-4-4L4 16Z" /><path d="m13.5 6.5 4 4" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></>,
  }
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">{paths[name]}</svg>
}

const sentProposalsHref = '/oportunidades?aba=propostas'
const formatDate = value => value ? value.split('-').reverse().join('/') : ''

function SendProposalPage() {
  const params = new URLSearchParams(window.location.search)
  const id = params.get('id')
  const view = params.get('modo') === 'ver'
  // The "Propostas enviadas" list links with the proposal id, so the page does not depend
  // on the opportunity detail reporting myProposalId.
  const linkedProposalId = params.get('proposta')
  const load = useCallback(options => getOpportunity(id, options), [id])
  const { data: opportunity, loading, error, reload } = useProviderData(load, { cacheKey: providerCacheKeys.opportunity(id) })

  if (loading) return <section className="send-proposal-card send-proposal-feedback" role="status">Carregando os dados do pedido…</section>
  if (!opportunity) return <section className="send-proposal-card send-proposal-feedback" role="alert">
    <p>{error?.status === 404 ? 'Este pedido não está disponível para receber sua proposta.' : error?.message ?? 'Este pedido não está disponível.'}</p>
    <button type="button" className="send-proposal-back" onClick={reload}>Tentar novamente</button>
    <a className="send-proposal-back" href="/oportunidades">Voltar ao feed</a>
  </section>
  const proposalId = opportunity.myProposalId ?? linkedProposalId
  if (!proposalId) return <ProposalForm key={opportunity.id} opportunity={opportunity} />
  return <ExistingProposal key={proposalId} opportunity={opportunity} proposalId={proposalId} view={view} />
}

function ExistingProposal({ opportunity, proposalId, view }) {
  const { id } = opportunity
  const load = useCallback(options => getProposal(id, proposalId, options), [id, proposalId])
  const { data: proposal, loading, error, reload } = useProviderData(load, { cacheKey: 'proposal:' + id + ':' + proposalId })
  const back = '/oportunidades/detalhes?id=' + encodeURIComponent(id)

  if (loading) return <section className="send-proposal-card send-proposal-feedback" role="status">Carregando sua proposta…</section>
  if (!proposal) return <section className="send-proposal-card send-proposal-feedback" role="alert">
    <p>{error?.message ?? 'A proposta não está disponível.'}</p>
    <button type="button" className="send-proposal-back" onClick={reload}>Tentar novamente</button>
    <a className="send-proposal-back" href={sentProposalsHref}>Voltar às propostas enviadas</a>
  </section>
  const editable = ['Sent', 'Viewed'].includes(proposal.status)
  if (!view && editable) return <ProposalForm opportunity={opportunity} existing={proposal} />
  return <section className="send-proposal-page">
    <header className="send-proposal-heading"><div><h1>Minha proposta</h1><p>{opportunity.title}</p></div>
      <a className="send-proposal-back" href={back}>Visualizar Pedido</a>
    </header>
    <article className="send-proposal-card proposal-receipt">
      <dl className="proposal-receipt-facts">
        <div><dt>Valor</dt><dd>{currency(Math.round(proposal.value * 100))}</dd></div>
        <div><dt>Prazo</dt><dd>{proposal.deadline || 'Não informado'}</dd></div>
        {proposal.startDate && <div><dt>Data de início</dt><dd>{formatDate(proposal.startDate)}</dd></div>}
        <div><dt>Garantia</dt><dd>{proposal.warranty?.text || 'Não informada'}</dd></div>
      </dl>
      <h2>Descrição</h2><p>{proposal.description || 'Não informada'}</p>
      {proposal.materials && <><h2>Materiais</h2><p>{proposal.materials}</p></>}
      <PortfolioImages photos={proposal.portfolio} />
      {editable && <a className="send-proposal-submit" href={'/oportunidades/proposta?id=' + encodeURIComponent(id) + '&proposta=' + encodeURIComponent(proposal.id)}><FormIcon name="pencil" />Ajustar proposta</a>}
    </article>
  </section>
}

function PortfolioImages({ photos }) {
  const images = photos.map(photo => ({ ...photo, url: getOpportunityPhotoUrl(photo.url) })).filter(photo => photo.url)
  if (!images.length) return null
  return <div className="send-proposal-photos">
    {images.map((photo, index) => <figure key={index}><img src={photo.url} alt={photo.name} /><figcaption>{photo.name}</figcaption></figure>)}
  </div>
}

function ProposalForm({ opportunity, existing }) {
  const session = useProviderSession()
  const { id } = opportunity
  const [priceDigits, setPriceDigits] = useState(existing ? String(Math.round(existing.value * 100)) : '')
  const [deadline, setDeadline] = useState(existing?.deadline || '3 dias')
  const [startDate, setStartDate] = useState(existing?.startDate || '')
  const [description, setDescription] = useState(existing?.description || '')
  const [materials, setMaterials] = useState(existing?.materials || '')
  const [guaranteePeriod, setGuaranteePeriod] = useState(existing?.warranty?.period ?? (existing ? '' : '90 dias'))
  const [guaranteeType, setGuaranteeType] = useState(existing?.warranty?.type ?? (existing ? '' : 'Reexecução gratuita'))
  const [guaranteeConditions, setGuaranteeConditions] = useState(existing?.warranty?.conditions || '')
  const [portfolio, setPortfolio] = useState([])
  const [portfolioError, setPortfolioError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(null)
  const [submissionError, setSubmissionError] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const sendingRef = useRef(false)
  const requestId = useRef(null)
  const photoUrls = useRef(new Set())
  const profileName = session?.profile?.nomeExibicao || session?.user.name || 'Minha conta'
  const initials = profileName.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  const amount = Number(priceDigits || 0)
  const today = new Date()
  const minimumDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  useEffect(() => {
    document.title = `Enviar Proposta${opportunity ? ` | ${opportunity.title}` : ''} | ResolvAI`
  }, [opportunity])

  useEffect(() => {
    const urls = photoUrls.current
    return () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear() }
  }, [])

  function addPhotos(files) {
    if (sendingRef.current || sent || uncertain) return
    setPortfolioError('')
    const selected = Array.from(files)
    if (selected.length + portfolio.length > maxPhotos) { setPortfolioError('Adicione no máximo 5 fotos. Remova uma imagem para escolher outra.'); return }
    if (selected.some(file => !['image/jpeg', 'image/png'].includes(file.type))) { setPortfolioError('Escolha apenas imagens JPG ou PNG.'); return }
    if (selected.some(file => file.size <= 0 || file.size > maxPhotoBytes)) { setPortfolioError('Cada imagem deve ter até 5 MB e não pode estar vazia.'); return }
    const additions = selected.map(file => {
      const url = URL.createObjectURL(file)
      photoUrls.current.add(url)
      return { id: url, name: file.name, url, file }
    })
    setPortfolio(previous => [...previous, ...additions])
  }

  function selectPhotos(event) { addPhotos(event.target.files); event.target.value = '' }
  function removePhoto(photo) {
    if (sendingRef.current || sent || uncertain) return
    URL.revokeObjectURL(photo.url)
    photoUrls.current.delete(photo.url)
    setPortfolio(previous => previous.filter(item => item.id !== photo.id))
    setPortfolioError('')
  }

  async function submitProposal(event) {
    event.preventDefault()
    if (sendingRef.current || sent) return
    if (!event.currentTarget.reportValidity()) return
    sendingRef.current = true
    setSending(true)
    setSubmissionError('')
    requestId.current ??= globalThis.crypto.randomUUID()
    try {
      const data = { valueCents: amount, deadline, startDate: startDate || undefined, description, materials,
        guaranteePeriod, guaranteeType, guaranteeConditions }
      const result = existing
        ? await updateProposal(id, existing.id, data)
        : await sendProposal(id, { ...data, requestId: requestId.current }, portfolio.map(photo => photo.file))
      setSent(result)
      setUncertain(false)
    } catch (error) {
      setSubmissionError(error.message)
      setUncertain(error.uncertain === true)
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  if (sent) return <ProposalSuccess opportunity={opportunity} updated={Boolean(existing)} proposal={sent}
    fallback={{ deadline, startDate, guaranteePeriod, guaranteeType }} onAdjust={existing ? () => setSent(null) : undefined} />

  return <section className="send-proposal-page">
    <div className="send-proposal-container">
      <header className="send-proposal-heading">
        <div><h1>{existing ? 'Editar proposta' : 'Enviar Proposta'}</h1><p>Preencha todos os campos. Garantia é obrigatória.</p></div>
        <a className="send-proposal-back" href={id ? `/oportunidades/detalhes?id=${encodeURIComponent(id)}` : '/oportunidades'}><FormIcon name="arrow" />Voltar ao Pedido</a>
      </header>
      <form className="send-proposal-layout" onSubmit={submitProposal} aria-busy={sending}>
        <div className="send-proposal-form-column">
          <div className="send-proposal-order" aria-label="Pedido selecionado"><FormIcon name="document" /><div><strong>{opportunity.title}</strong><span>{opportunity.category}{opportunity.location ? ` · ${opportunity.location}` : ''}</span></div></div>
          {submissionError && <p className="send-proposal-submit-error" role="alert">{submissionError}</p>}
          <fieldset className="send-proposal-form-fields" disabled={sending || uncertain}>
          <section className="send-proposal-card" aria-labelledby="proposal-values-title">
            <h2 id="proposal-values-title">Valores e Prazo</h2>
            <div className="send-proposal-fields">
              <label className="send-proposal-field"><span>Valor total <b>*</b></span><input name="value" type="text" inputMode="numeric" value={priceDigits ? currency(amount) : ''} onChange={event => setPriceDigits(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 11))} placeholder="R$ 0,00" required /></label>
              <label className="send-proposal-field"><span>Prazo de execução <b>*</b></span><select name="deadline" value={deadline} onChange={event => setDeadline(event.target.value)} required><option value="">Selecione o prazo</option>{['1 dia', '2 dias', '3 dias', '5 dias', '7 dias', '10 dias', '15 dias', '20 dias', '30 dias', '45 dias', '60 dias'].map(value => <option key={value}>{value}</option>)}</select></label>
              <label className="send-proposal-field full"><span>Data de início disponível</span><input name="startDate" type="date" min={existing?.startDate === startDate && startDate < minimumDate ? undefined : minimumDate} value={startDate} onChange={event => setStartDate(event.target.value)} /></label>
            </div>
          </section>
          <section className="send-proposal-card" aria-labelledby="proposal-description-title">
            <h2 id="proposal-description-title">Descrição da Proposta</h2>
            <label className="send-proposal-field"><span>O que você vai fazer <b>*</b></span><textarea name="description" rows={4} value={description} minLength={20} maxLength={2000} onChange={event => setDescription(event.target.value)} placeholder="Descreva as etapas do serviço, o que será realizado e o resultado esperado." required /></label>
            <label className="send-proposal-field"><span>Materiais incluídos</span><textarea name="materials" rows={3} value={materials} maxLength={1000} onChange={event => setMaterials(event.target.value)} placeholder="Informe os materiais incluídos no valor e quais ficarão por conta do cliente." /></label>
          </section>
          <section className="send-proposal-card" aria-labelledby="proposal-warranty-title">
            <h2 id="proposal-warranty-title">Garantia <b>*</b></h2>
            {existing?.warranty?.text && !existing.warranty.period && <p>Garantia enviada anteriormente: {existing.warranty.text}</p>}
            <div className="send-proposal-fields">
              <label className="send-proposal-field"><span>Prazo de garantia</span><select name="guaranteePeriod" value={guaranteePeriod} onChange={event => setGuaranteePeriod(event.target.value)} required><option value="">Selecione o prazo</option>{['30 dias', '60 dias', '90 dias', '180 dias', '1 ano'].map(value => <option key={value}>{value}</option>)}</select></label>
              <label className="send-proposal-field"><span>Tipo de garantia</span><select name="guaranteeType" value={guaranteeType} onChange={event => setGuaranteeType(event.target.value)} required><option value="">Selecione o tipo</option>{['Reexecução gratuita', 'Reparo sem custo', 'Manutenção sem custo', 'Reembolso do valor'].map(value => <option key={value}>{value}</option>)}</select></label>
              <label className="send-proposal-field full"><span>Condições da garantia</span><textarea name="guaranteeConditions" rows={3} value={guaranteeConditions} maxLength={1000} onChange={event => setGuaranteeConditions(event.target.value)} placeholder="Explique o que a garantia cobre, suas condições e eventuais exclusões." /></label>
            </div>
          </section>
          {!existing ? <section className="send-proposal-card" aria-labelledby="proposal-portfolio-title">
            <h2 id="proposal-portfolio-title">Portfólio <span>(Trabalhos Similares)</span></h2>
            <label className="send-proposal-upload" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); addPhotos(event.dataTransfer.files) }}>
              <FormIcon name="camera" /><strong>Clique para adicionar fotos de serviços similares</strong><span>Até 5 fotos · JPG ou PNG · Até 5 MB por foto</span>
              <input name="portfolio" aria-label="Adicionar fotos de serviços similares" type="file" accept="image/jpeg,image/png" multiple onChange={selectPhotos} disabled={portfolio.length >= maxPhotos} />
            </label>
            {portfolioError && <p className="send-proposal-photo-error" role="alert">{portfolioError}</p>}
            <div className="send-proposal-photos">
              {portfolio.map(photo => <figure key={photo.id}><img src={photo.url} alt={photo.name} /><figcaption>{photo.name}</figcaption><button type="button" onClick={() => removePhoto(photo)} aria-label={`Remover ${photo.name}`}><FormIcon name="close" /></button></figure>)}
              {portfolio.length < maxPhotos && <label className="send-proposal-add-photo"><span aria-hidden="true">+</span><span>Adicionar foto</span><input aria-label="Adicionar outra foto" type="file" accept="image/jpeg,image/png" multiple onChange={selectPhotos} /></label>}
            </div>
          </section> : <section className="send-proposal-card">
            <h2>Portfólio</h2><p>As fotos enviadas anteriormente serão mantidas.</p>
            <PortfolioImages photos={existing.portfolio} />
          </section>}
          </fieldset>
          <button className="send-proposal-submit" type="submit" disabled={sending}><FormIcon name="send" />{sending ? 'Enviando proposta…' : uncertain ? 'Verificar envio' : existing ? 'Reenviar proposta' : 'Enviar Proposta'}</button>
          {uncertain && <p className="send-proposal-unavailable">Mantenha os mesmos dados e use “Verificar envio” para confirmar a proposta sem duplicá-la.</p>}
        </div>
        <aside className="send-proposal-preview" aria-labelledby="proposal-preview-title">
          <h2 id="proposal-preview-title"><FormIcon name="document" />Prévia da Proposta</h2>
          <div className="send-proposal-preview-price"><div><strong>{currency(amount)}</strong><span>Valor total · {deadline || 'Prazo não informado'}</span></div><span className="send-proposal-warranty-badge">{guaranteePeriod ? `${guaranteePeriod} de garantia` : 'Garantia não informada'}</span></div>
          <div className="send-proposal-preview-net"><span>Valor líquido estimado (simulação com taxa de 10%)</span><strong>{currency(Math.round(amount * 0.9))}</strong></div>
          <div className="send-proposal-profile"><span>Seu perfil</span><div><span className="send-proposal-avatar" aria-hidden="true">{initials}</span><div><strong>{profileName}</strong><small>{session?.profile?.cidadeAtuacao ? `${session.profile.cidadeAtuacao} · ${session.profile.ufAtuacao}` : 'Conta profissional'}</small></div></div></div>
          <p className="send-proposal-preview-note">A taxa de 10% é ilustrativa e não é descontada do valor salvo da proposta.</p>
        </aside>
      </form>
    </div>
  </section>
}

function ProposalSuccess({ opportunity, proposal, updated, fallback, onAdjust }) {
  const titleRef = useRef(null)
  const deadline = proposal.deadline || fallback.deadline
  const startDate = proposal.startDate || fallback.startDate
  const warrantyPeriod = proposal.warranty?.period || fallback.guaranteePeriod
  const warrantyType = proposal.warranty?.type || fallback.guaranteeType
  const warranty = [warrantyPeriod, warrantyType].filter(Boolean).join(' · ') || proposal.warranty?.text || 'Não informada'
  const adjustHref = `/oportunidades/proposta?id=${encodeURIComponent(opportunity.id)}&proposta=${encodeURIComponent(proposal.id)}`

  useEffect(() => {
    document.title = `${updated ? 'Proposta atualizada' : 'Proposta enviada'} | ResolvAI`
    titleRef.current?.focus?.()
  }, [updated])

  return <section className="send-proposal-page proposal-success" aria-labelledby="proposal-success-title">
    <div className="proposal-success-card">
      <div className="proposal-success-main" role="status">
        <span className="proposal-success-icon" aria-hidden="true"><FormIcon name="check" /></span>
        <h1 id="proposal-success-title" ref={titleRef} tabIndex="-1">{updated ? 'Proposta atualizada com sucesso!' : 'Proposta enviada com sucesso!'}</h1>
        <p>{updated
          ? 'O cliente já vê os novos valores e condições da sua proposta.'
          : 'O cliente já pode analisar sua proposta. Ela fica em Propostas enviadas até a decisão dele.'}</p>
        <ol className="proposal-success-steps" aria-label="Próximos passos">
          <li><span>1</span>O cliente compara as propostas recebidas.</li>
          <li><span>2</span>Até ele escolher, você pode ajustar valor, prazo e garantia.</li>
          <li><span>3</span>Se for escolhida, o serviço aparece em Meus Pedidos.</li>
        </ol>
        <div className="proposal-success-buttons">
          <a className="send-proposal-submit" href={sentProposalsHref}><FormIcon name="list" />Ver propostas enviadas</a>
          {onAdjust
            ? <button type="button" className="send-proposal-back" onClick={onAdjust}><FormIcon name="pencil" />Ajustar novamente</button>
            : <a className="send-proposal-back" href={adjustHref}><FormIcon name="pencil" />Ajustar proposta</a>}
          <a className="send-proposal-back" href="/oportunidades"><FormIcon name="search" />Ver oportunidades</a>
        </div>
      </div>
      <aside className="proposal-success-summary" aria-labelledby="proposal-success-summary-title">
        <h2 id="proposal-success-summary-title"><FormIcon name="document" />Resumo da proposta</h2>
        <div className="proposal-success-order">
          <strong>{opportunity.title}</strong>
          <span>{opportunity.category}{opportunity.location ? ` · ${opportunity.location}` : ''}</span>
        </div>
        <div className="proposal-success-value">
          <span>Valor total</span>
          <strong>{currency(Math.round(proposal.value * 100))}</strong>
        </div>
        <dl className="proposal-success-facts">
          <div><dt>Prazo de execução</dt><dd>{deadline || 'Não informado'}</dd></div>
          <div><dt>Início disponível</dt><dd>{startDate ? formatDate(startDate) : 'A combinar'}</dd></div>
          <div className="full"><dt>Garantia</dt><dd>{warranty}</dd></div>
        </dl>
        <p className="proposal-success-status"><span aria-hidden="true" />Aguardando o cliente</p>
      </aside>
    </div>
  </section>
}

export default SendProposalPage
