import { useEffect } from 'react'
import { helpTopics } from '../../data/helpTopics'
import '../../styles/help.css'

/** Central de ajuda (/ajuda): perguntas e respostas sobre o caminho do fornecedor, da oportunidade ao serviço pronto. */
export default function HelpPage() {
  useEffect(() => { document.title = 'Central de ajuda | ResolvAI Fornecedor' }, [])
  return (
    <section className="help-page" aria-labelledby="help-title">
      <header className="help-heading">
        <h1 id="help-title">Central de ajuda</h1>
        <p>Respostas rápidas sobre como usar a plataforma, da oportunidade até o serviço concluído.</p>
      </header>
      <div className="help-list">
        {helpTopics.map(topic => (
          <details className="help-topic" key={topic.question}>
            <summary>{topic.question}</summary>
            {topic.answer.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </details>
        ))}
      </div>
    </section>
  )
}
