import { ApiError } from './api.js'
import { authSession } from './session.js'

const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
const hash = /^[a-f0-9]{64}$/i

async function requestContract(proposalId, { signal, textHash, auth = authSession } = {}) {
  if (!uuid.test(proposalId)) throw new ApiError('Contrato não encontrado.', { status: 404 })
  const base = '/api/v1/provider/proposals/' + proposalId + '/contract'
  const options = { signal, invalidateOnNotFound: false }
  const contract = textHash
    ? await auth.request(base + '/sign', { ...options, method: 'POST', body: { textHash } })
    : await auth.request(base, options)
  if (contract?.proposalId !== proposalId || !uuid.test(contract.orderId) || typeof contract.text !== 'string'
    || !hash.test(contract.textHash) || !['Pending', 'Signed'].includes(contract.status)
    || !['customerSignedAt', 'providerSignedAt'].every(key => contract[key] === undefined || Number.isFinite(Date.parse(contract[key])))) {
    throw new ApiError('Não foi possível confirmar os dados do contrato.')
  }
  return contract
}

export function getContract(proposalId, options) {
  return requestContract(proposalId, options)
}

export function signContract(proposalId, textHash, options) {
  if (!hash.test(textHash)) throw new ApiError('Atualize o contrato antes de assinar.')
  return requestContract(proposalId, { ...options, textHash })
}
