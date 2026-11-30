import assert from 'node:assert/strict'
import test from 'node:test'
import { getOpenProposals, sendProposal } from '../src/services/proposals.js'

const orderId = '20000000-0000-4000-8000-000000000001'
const data = { requestId: '30000000-0000-4000-8000-000000000001', valueCents: 145000, deadline: '3 dias', startDate: '2099-01-01', description: ' Diagnóstico e reparo completo do circuito elétrico. ', materials: ' Tomada ', guaranteePeriod: '90 dias', guaranteeType: 'Reexecução gratuita', guaranteeConditions: ' Serviços realizados ' }

test('sends every proposal field and the original file as authenticated multipart, without client-supplied identity', async () => {
  const photo = new File([new Uint8Array([137,80,78,71,13,10,26,10,0])], 'portfolio.png', { type: 'image/png' })
  const result = await sendProposal(orderId, data, [photo], { auth: { request: async (url, options) => {
    assert.equal(url, `/api/v1/fornecedores/me/oportunidades/${orderId}/propostas`)
    assert.equal(options.expectedStatus, 201)
    assert.equal(options.invalidateOnNotFound, false)
    const values = JSON.parse(options.body.get('proposal'))
    assert.deepEqual(values, { ...data, description: data.description.trim(), materials: 'Tomada', guaranteeConditions: 'Serviços realizados' })
    assert.equal(values.providerId, undefined)
    const file = options.body.get('portfolio')
    assert.equal(file.name, 'portfolio.png')
    assert.equal(file.size, photo.size)
    return { id: data.requestId, orderId, status: 'Sent', value: 1450, portfolio: [{ url: 'https://storage.invalid/portfolio.png', name: file.name }] }
  } } })
  assert.equal(result.id, data.requestId)
})

test('invalid values never send a proposal; network and malformed success remain unconfirmed without automatic retry', async () => {
  const auth = { request: () => assert.fail('invalid payload must not be sent') }
  for (const extra of [{ valueCents: 0 }, { valueCents: 0.5 }, { description: 'curta' }, { guaranteePeriod: '' }]) await assert.rejects(sendProposal(orderId, { ...data, ...extra }, [], { auth }))
  for (const outcome of ['network', 'malformed']) {
    let attempts = 0
    await assert.rejects(sendProposal(orderId, data, [], { auth: { request: async () => {
      attempts++
      if (outcome === 'network') throw new Error('private transport details')
      return {}
    } } }), error => error.uncertain === true && !error.message.includes('private'))
    assert.equal(attempts, 1)
  }
})

test('open proposals merge sent and viewed pages, keep only open orders and reject malformed lists', async () => {
  const proposal = (n, changes = {}) => ({ id: `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`, orderId, orderTitle: `Pedido ${n}`, orderStatus: 'Pending', status: 'Sent', value: 100, createdAt: `2026-10-01T00:00:${String(n % 60).padStart(2, '0')}Z`, ...changes })
  const pages = {
    'sent:1': { items: Array.from({ length: 50 }, (_, i) => proposal(i + 1, i === 0 ? { orderStatus: 'Cancelled' } : {})), page: 1, pageSize: 50, totalItems: 51, totalPages: 2 },
    'sent:2': { items: [proposal(51)], page: 2, pageSize: 50, totalItems: 51, totalPages: 2 },
    'viewed:1': { items: [proposal(52, { status: 'Viewed', createdAt: '2026-12-01T00:00:00Z' })], page: 1, pageSize: 50, totalItems: 1, totalPages: 1 },
  }
  const urls = []
  const result = await getOpenProposals({ auth: { request: async url => {
    urls.push(url)
    const query = new URL(url, 'http://test.invalid').searchParams
    return pages[`${query.get('status')}:${query.get('page')}`]
  } } })
  assert.equal(urls.length, 3)
  assert.equal(result.length, 51, 'the cancelled order is left out')
  assert.equal(result[0].status, 'Viewed', 'most recent first')
  const wrongStatus = { items: [proposal(1, { status: 'Chosen' })], page: 1, pageSize: 50, totalItems: 1, totalPages: 1 }
  await assert.rejects(getOpenProposals({ auth: { request: async () => wrongStatus } }), /propostas enviadas/)
})
