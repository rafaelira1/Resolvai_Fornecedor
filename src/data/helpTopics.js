// Each answer describes only what the provider app and the API do today.
export const helpTopics = [
  {
    question: 'Como funciona, da oportunidade ao serviço pronto?',
    answer: [
      'Você encontra pedidos compatíveis em Oportunidades, envia uma proposta e o cliente compara as propostas que recebeu. Se ele escolher a sua, o pedido vai para Meus Pedidos.',
      'Depois disso, você e o cliente assinam o contrato, o cliente paga por Pix e o serviço passa para "Em andamento". Quando o cliente confirma a conclusão, o pedido vai para Concluídos.',
    ],
  },
  {
    question: 'Quais pedidos aparecem em Oportunidades?',
    answer: [
      'Aparecem pedidos abertos, ainda sem proposta escolhida, cuja categoria corresponde a uma das suas especialidades e cuja localização inclui a sua cidade de atuação. O raio de atendimento não entra nessa busca.',
      'Pedidos em que você já enviou proposta saem da lista e ficam na aba Propostas enviadas. Se você também usa a conta como cliente, os seus próprios pedidos não aparecem.',
      'Use a busca, o filtro por especialidade e a ordenação para encontrar pedidos. Para ver dados novos, recarregue a página.',
    ],
  },
  {
    question: 'Como envio uma proposta?',
    answer: [
      'Abra o pedido em "Ver Pedido", leia o escopo e as fotos e clique em "Enviar Proposta". Informe o valor total, o prazo de execução, a data de início (opcional), a descrição do que vai fazer, os materiais incluídos e a garantia, que é obrigatória.',
      'Você pode anexar até 5 fotos de serviços parecidos, em JPG ou PNG, com até 5 MB cada.',
      'A prévia mostra um valor líquido estimado com uma taxa de 10%. Essa taxa é só uma simulação e não muda o valor que o cliente vê.',
      'Se a conexão cair durante o envio, use "Verificar envio" sem mudar os dados. A proposta não é duplicada.',
    ],
  },
  {
    question: 'Posso ajustar uma proposta já enviada?',
    answer: [
      'Sim, enquanto o cliente não escolher uma proposta. Em Oportunidades, na aba Propostas enviadas, clique em "Ver" e depois em "Ajustar proposta".',
      'Você pode mudar valor, prazo, data de início, descrição, materiais e garantia. As fotos enviadas antes são mantidas.',
      'A situação mostra se a proposta foi apenas enviada ou se o cliente já a visualizou.',
    ],
  },
  {
    question: 'Minha proposta foi escolhida. E agora?',
    answer: [
      'O pedido aparece em Meus Pedidos com a situação "Proposta aceita", e também na Visão geral, em Pedidos em acompanhamento. Abra "Ver detalhes" para ver o escopo, a proposta aceita e o contrato.',
    ],
  },
  {
    question: 'Como funciona o contrato?',
    answer: [
      'O contrato é gerado com o valor, o prazo e a garantia da proposta aceita. Leia os termos nos detalhes do pedido e clique em "Assinar contrato". O cliente também precisa assinar, e a data, a hora e o IP de cada assinatura ficam registrados.',
      'Para conferir se o cliente já assinou, recarregue a página. O serviço começa depois que as duas partes assinam e o pagamento é confirmado.',
    ],
  },
  {
    question: 'Como funciona o pagamento?',
    answer: [
      'O cliente paga por Pix, pela plataforma, depois que as duas partes assinam o contrato. Quando o pagamento é confirmado, o pedido passa para "Em andamento" em Meus Pedidos.',
    ],
  },
  {
    question: 'E depois que o serviço termina?',
    answer: [
      'O cliente confirma a conclusão e o pedido passa para Concluídos em Meus Pedidos.',
      'Com o pedido concluído, o cliente pode avaliar o seu serviço de 1 a 5 estrelas, com um comentário opcional. A avaliação é pública.',
    ],
  },
  {
    question: 'Como altero meus dados ou especialidades?',
    answer: [
      'Abra o seu perfil pelo bloco com o seu nome, na parte de baixo do menu, e clique em "Editar perfil". Você pode alterar nome, nome profissional, telefone, cidade e UF de atuação, raio de atendimento, especialidades, bio e registro profissional.',
      'E-mail, tipo de pessoa e CPF ou CNPJ não podem ser alterados por essa tela. Lembre que as especialidades e a cidade de atuação definem quais pedidos aparecem em Oportunidades.',
    ],
  },
  {
    question: 'Como troco minha senha?',
    answer: [
      'Saia da conta e, na tela de entrada, clique em "Esqueci minha senha". Informe o e-mail da conta para receber um link e escolher uma nova senha.',
    ],
  },
  {
    question: 'Posso usar a mesma conta como cliente e como fornecedor?',
    answer: [
      'Sim. Uma conta de cliente pode ativar o perfil de fornecedor e continua com o acesso de cliente. Você entra nas duas áreas com o mesmo e-mail e senha.',
    ],
  },
]
