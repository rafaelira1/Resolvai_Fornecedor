import { ApiError } from './api.js'
import { authSession } from './session.js'
import { providerDataCache } from './providerDataCache.js'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const failure = 'Não foi possível confirmar o envio. Tente novamente com os mesmos dados; isso não duplicará a proposta.'

export async function sendProposal(orderId, data, files, { auth = authSession } = {}) {
  if (!uuid.test(orderId) || !uuid.test(data.requestId)) throw new ApiError('Pedido ou identificador de envio inválido.')
  if (!Number.isSafeInteger(data.valueCents) || data.valueCents < 1 || data.valueCents > 99_999_999_999) throw new ApiError('Informe um valor maior que zero.')
  if (data.description.trim().length < 20 || data.description.trim().length > 2000) throw new ApiError('Descreva o serviço com 20 a 2000 caracteres.')
  if (!data.deadline || !data.guaranteePeriod || !data.guaranteeType) throw new ApiError('Informe o prazo de execução e a garantia.')
  if (files.length > 5 || files.some(file => !['image/jpeg', 'image/png'].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024)) throw new ApiError('Envie até 5 fotos JPG ou PNG de até 5 MB cada.')
  const body = new FormData()
  body.append('proposal', JSON.stringify({
    requestId: data.requestId, valueCents: data.valueCents, deadline: data.deadline,
    ...(data.startDate ? { startDate: data.startDate } : {}), description: data.description.trim(),
    materials: data.materials?.trim() || undefined, guaranteePeriod: data.guaranteePeriod,
    guaranteeType: data.guaranteeType, guaranteeConditions: data.guaranteeConditions?.trim() || undefined,
  }))
  for (const file of files) body.append('portfolio', file, file.name)
  let result
  try {
    result = await auth.request(`/api/v1/fornecedores/me/oportunidades/${orderId}/propostas`, {
      method: 'POST', body, expectedStatus: 201, timeoutMs: 360000, invalidateOnNotFound: false,
    })
  } catch (error) {
    const messages = {
      400: 'Confira os dados, a data de início e as fotos da proposta.',
      404: 'O pedido não está mais disponível ou não corresponde às suas especialidades.',
      409: 'A proposta já existe ou o envio entrou em conflito. Volte ao pedido para consultar a proposta.',
      413: 'As fotos ultrapassam o limite permitido. Use até 5 imagens de até 5 MB.',
      429: 'Muitos envios em pouco tempo. Aguarde alguns minutos antes de tentar novamente.',
    }
    if (messages[error.status]) throw new ApiError(messages[error.status], { status: error.status })
    if (error.status === 401 || error.status === 403) throw error
    throw new ApiError(failure, { status: error.status, uncertain: true })
  }
  if (!result || result.id !== data.requestId || result.orderId !== orderId || !['Sent', 'Viewed', 'Chosen'].includes(result.status)
    || result.value !== data.valueCents / 100 || !Array.isArray(result.portfolio) || result.portfolio.length !== files.length
    || !result.portfolio.every(photo => typeof photo.url === 'string' && /^https?:\/\//.test(photo.url))) {
    throw new ApiError(failure, { uncertain: true })
  }
  providerDataCache.clear()
  return result
}


const openStatuses = { Sent: 'sent', Viewed: 'viewed' }
const optionalText = value => value === undefined || typeof value === 'string'
const listFailure = () => new ApiError('Não foi possível carregar suas propostas enviadas. Tente novamente.')

function validListedProposal(item, status) {
  return item && uuid.test(item.id) && uuid.test(item.orderId) && item.status === status
    && typeof item.orderTitle === 'string' && item.orderTitle.trim().length > 0
    && typeof item.orderStatus === 'string' && Number.isFinite(item.value) && item.value > 0
    && Number.isFinite(Date.parse(item.createdAt))
    && ['orderCategory', 'orderLocation', 'deadline', 'description', 'warranty'].every(field => optionalText(item[field]))
    && (item.deadlineDays === undefined || (Number.isInteger(item.deadlineDays) && item.deadlineDays > 0))
}

// Proposals still awaiting the client's decision: sent or viewed, on an order that remains open.
// Those are the only ones the provider can still adjust; chosen ones move to "Meus Pedidos".
export async function getOpenProposals({ signal, auth = authSession } = {}) {
  const proposals = []
  const seen = new Set()
  for (const [status, query] of Object.entries(openStatuses)) {
    let page = 1
    let totalPages
    do {
      const result = await auth.request(`/api/v1/provider/proposals?status=${query}&page=${page}&pageSize=50`, { signal })
      if (!result || !Array.isArray(result.items) || !result.items.every(item => validListedProposal(item, status))
        || result.page !== page || result.pageSize !== 50 || result.items.length > 50
        || !Number.isSafeInteger(result.totalItems) || result.totalItems < 0
        || result.totalPages !== Math.ceil(result.totalItems / 50)
        || (totalPages !== undefined && result.totalPages !== totalPages)) throw listFailure()
      totalPages = result.totalPages
      for (const item of result.items) {
        if (seen.has(item.id.toLowerCase())) throw listFailure()
        seen.add(item.id.toLowerCase())
        if (item.orderStatus === 'Pending') proposals.push(item)
      }
      page++
    } while (page <= totalPages)
  }
  return proposals.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id))
}

function proposalPath(orderId, proposalId) {
  if (!uuid.test(orderId ?? '') || !uuid.test(proposalId ?? '')) throw new ApiError('Proposta não encontrada.', { status: 404 })
  return '/api/v1/fornecedores/me/oportunidades/' + orderId + '/propostas/' + proposalId
}

export async function getProposal(orderId, proposalId, { signal, auth = authSession } = {}) {
  const proposal = await auth.request(proposalPath(orderId, proposalId), { signal, invalidateOnNotFound: false })
  if (proposal?.id !== proposalId || proposal.orderId !== orderId || !Array.isArray(proposal.portfolio)
    || !['Sent', 'Viewed', 'Chosen', 'NotChosen'].includes(proposal.status)) throw new ApiError('Não foi possível carregar a proposta.')
  return proposal
}

export async function updateProposal(orderId, proposalId, data, { auth = authSession } = {}) {
  const proposal = await auth.request(proposalPath(orderId, proposalId), {
    method: 'PATCH', body: data, invalidateOnNotFound: false,
  })
  if (proposal?.id !== proposalId || proposal.orderId !== orderId || !['Sent', 'Viewed'].includes(proposal.status)) {
    throw new ApiError('Não foi possível confirmar o reenvio. Confira a proposta antes de tentar novamente.')
  }
  providerDataCache.clear()
  return proposal
}
