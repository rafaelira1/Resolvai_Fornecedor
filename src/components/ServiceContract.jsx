import { useEffect, useState } from 'react'
import { getContract, signContract } from '../services/contracts'
import './ServiceContract.css'

export default function ServiceContract({ order }) {
  const { id: orderId, proposalId } = order
  const [contract, setContract] = useState(null)
  const [loading, setLoading] = useState(true)
  const [signing, setSigning] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getContract(proposalId, { signal: controller.signal })
      .then((result) => {
        if (result.orderId !== orderId) throw new Error('O contrato não pertence a este pedido.')
        if (!controller.signal.aborted) setContract(result)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.status === 404 ? 'Contrato ainda não disponível para este pedido.' : failure.message)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [orderId, proposalId, revision])

  function reload() {
    setError('')
    setLoading(true)
    setRevision(value => value + 1)
  }

  async function sign() {
    if (!contract || contract.providerSignedAt || signing || loading) return
    setSigning(true)
    setError('')
    try {
      const result = await signContract(proposalId, contract.textHash)
      if (result.orderId !== orderId || !result.providerSignedAt) throw new Error('Atualize o contrato para conferir a assinatura.')
      setContract(result)
    } catch (failure) {
      if (failure.status === 409) {
        setContract(null)
        setError('O contrato foi atualizado. Recarregue e confira o estado antes de assinar.')
      } else {
        setError(failure.message)
      }
    } finally {
      setSigning(false)
    }
  }

  const status = contract?.status === 'Signed' ? 'Assinado pelas duas partes. O serviço começa após a confirmação do pagamento.'
    : contract?.providerSignedAt ? 'Você já assinou. Aguardando a assinatura do contratante.'
      : 'Leia os termos antes de confirmar a assinatura.'

  return <section className="orders-panel provider-contract" aria-labelledby="provider-contract-title">
    <h2 id="provider-contract-title">Contrato de prestação de serviços</h2>
    {loading && <p role="status">Carregando contrato…</p>}
    {error && <p role="alert">{error}</p>}
    {contract && <div className="provider-contract-layout">
      <pre tabIndex={0} aria-label="Texto do contrato">{contract.text}</pre>
      <div className="provider-contract-actions">
        <p role="status">{status}</p>
        <dl>
          <div><dt>Contratante</dt><dd>{contract.customerSignedAt ? 'Assinado' : 'Pendente'}</dd></div>
          <div><dt>Prestador (você)</dt><dd>{contract.providerSignedAt ? 'Assinado' : 'Pendente'}</dd></div>
        </dl>
        {!contract.providerSignedAt && <button className="orders-button primary" type="button" disabled={signing || loading} onClick={sign}>
          {signing ? 'Assinando…' : 'Assinar contrato'}
        </button>}
      </div>
    </div>}
    {!loading && contract?.status !== 'Signed' && <button className="orders-button secondary" type="button" disabled={signing} onClick={reload}>Atualizar contrato</button>}
  </section>
}
