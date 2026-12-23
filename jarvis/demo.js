// Modo demonstração (?demo=1): tudo aqui é inventado. Nenhuma chamada de rede.
window.JARVIS_DEMO = (() => {
  const hoje = new Date(), d = (n) => { const x = new Date(hoje); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const N = [], L = [], C = {};
  const nota = (slug, titulo, grupo, hub, conteudo, ...liga) => { N.push({ slug, titulo, grupo, hub, atualizado: d(-1 - N.length % 9) }); C[slug] = conteudo; liga.forEach((x) => L.push([slug, x])); };
  nota('empresa', 'Minha Empresa', 'centro', true, 'Empresa de exemplo usada só nesta demonstração. Tudo parte daqui: produtos, clientes, equipe e processos.');
  nota('produtos', 'Produtos', 'produtos', true, 'O que a empresa vende e para quem.', 'empresa');
  nota('plano-mensal', 'Plano mensal', 'produtos', false, 'Acompanhamento todo mês, com reunião quinzenal e relatório.', 'produtos');
  nota('projeto-unico', 'Projeto único', 'produtos', false, 'Entrega fechada em 30 dias. Bom para quem quer testar antes do plano.', 'produtos');
  nota('proposta-padrao', 'Proposta padrão', 'produtos', false, 'Estrutura: problema, o que muda, etapas, prazo e próximos passos.', 'produtos', 'comercial');
  nota('clientes', 'Clientes', 'clientes', true, 'Uma nota por cliente, ligada ao produto e a quem atende.', 'empresa');
  nota('cliente-alfa', 'Cliente Alfa', 'clientes', false, '**Situação:** plano mensal, em dia.\n\n**Combinado:** relatório toda sexta.', 'clientes', 'plano-mensal');
  nota('cliente-beta', 'Cliente Beta', 'clientes', false, '**Situação:** conversa em andamento. Reunião hoje às 15h.\n\n**O que quer:** responder mais rápido quem pede orçamento.\n\n**O que você prometeu:** levar um exemplo pronto e o prazo.\n\n**Atenção:** perguntou duas vezes sobre prazo.', 'clientes', 'projeto-unico', 'agenda', 'atendimento');
  nota('cliente-gama', 'Cliente Gama', 'clientes', false, '**Situação:** proposta enviada há 6 dias, sem resposta.\n\n**Dor que contou:** a equipe perde pedidos no fim de semana.', 'clientes', 'proposta-padrao', 'funil');
  nota('cliente-delta', 'Cliente Delta', 'clientes', false, '**Situação:** projeto entregue. Pode virar plano mensal.', 'clientes', 'projeto-unico');
  nota('cliente-omega', 'Cliente Ômega', 'clientes', false, '**Situação:** esperando a sua resposta desde ontem sobre a data de início.', 'clientes', 'agenda');
  nota('equipe', 'Equipe', 'equipe', true, 'Quem faz o quê.', 'empresa');
  nota('vendas-pessoa', 'Vendedora', 'equipe', false, 'Faz as reuniões de proposta. Agenda aberta de terça a quinta.', 'equipe', 'comercial');
  nota('atendimento', 'Atendimento', 'equipe', false, 'Responde o primeiro contato e passa para a vendedora.', 'equipe', 'funil');
  nota('comercial', 'Comercial', 'comercial', true, 'Do primeiro contato até o contrato.', 'empresa');
  nota('funil', 'Funil de vendas', 'comercial', false, 'Etapas: novo contato, conversa, reunião, proposta, fechado.', 'comercial');
  nota('follow-up', 'Regras de follow-up', 'comercial', false, 'Mensagem curta, uma pergunta só, sem cobrar resposta. Retomar pela dor que a pessoa contou.', 'comercial', 'cliente-gama');
  nota('objecoes', 'Objeções comuns', 'comercial', false, '"Vou pensar", "está caro", "preciso falar com o sócio".', 'comercial', 'proposta-padrao');
  nota('marketing', 'Marketing', 'marketing', true, 'Como as pessoas chegam até a empresa.', 'empresa');
  nota('conteudo', 'Conteúdo da semana', 'marketing', false, 'Três posts por semana, sempre com um caso real.', 'marketing');
  nota('evento', 'Evento ao vivo', 'marketing', false, 'Encontro mensal para quem ainda não é cliente.', 'marketing', 'funil');
  nota('indicacoes', 'Indicações', 'marketing', false, 'Pedir indicação depois da primeira entrega.', 'marketing', 'cliente-delta');
  nota('rotina', 'Rotina', 'rotina', true, 'O que se repete toda semana.', 'empresa');
  nota('agenda', 'Agenda', 'rotina', false, 'Hoje: 10h alinhamento da equipe, 15h Cliente Beta.', 'rotina');
  nota('prioridades', 'Prioridades do mês', 'rotina', false, '1. Fechar as propostas abertas.\n2. Transformar projeto em plano mensal.\n3. Responder pedidos no mesmo dia.', 'rotina', 'funil');

  let tarefas = [
    { id: 1, titulo: 'Responder o Cliente Ômega sobre a data de início', prazo: d(0), nota_slug: 'cliente-omega', status: 'aberta' },
    { id: 2, titulo: 'Separar o exemplo para a reunião das 15h', prazo: d(0), nota_slug: 'cliente-beta', status: 'aberta' },
    { id: 3, titulo: 'Oferecer o plano mensal ao Cliente Delta', prazo: d(2), nota_slug: 'cliente-delta', status: 'aberta' },
    { id: 4, titulo: 'Revisar a proposta padrão', prazo: null, nota_slug: 'proposta-padrao', status: 'feita' },
  ], prox = 5;

  const p = (txt, slug) => ({ t: 'passo', txt, slug, ms: 750 });
  const R = [
    { cmd: 'O que eu tenho hoje?', re: /hoje|bom dia|agenda/i, ev: () => [
      p('Olhando a agenda', 'agenda'), p('Prioridades do mês', 'prioridades'), p('Cliente Beta', 'cliente-beta'), p('Cliente Ômega', 'cliente-omega'),
      { t: 'painel', titulo: 'Seu dia', linhas: [['10h', 'Alinhamento da equipe'], ['15h', 'Reunião com o Cliente Beta'], ['Esperando', 'Cliente Ômega aguarda a sua resposta desde ontem']] },
      { t: 'fim', texto: 'Hoje você tem duas reuniões. A única coisa que não pode passar: responder o Cliente Ômega, que espera desde ontem.' }] },
    { cmd: 'Prepara a minha reunião das três', re: /reuni|prepar/i, ev: () => [
      p('Cliente Beta', 'cliente-beta'), p('Projeto único', 'projeto-unico'), p('Objeções comuns', 'objecoes'), { t: 'abrir', slug: 'cliente-beta' },
      { t: 'rascunho', titulo: 'Reunião das 15h: Cliente Beta', texto: 'FATO (está nas suas notas)\n• Quer responder mais rápido quem pede orçamento.\n• Você prometeu levar um exemplo pronto e o prazo.\n\nSUPOSIÇÃO (confirme na conversa)\n• O prazo deve pesar mais que o preço: perguntou duas vezes.\n\nTRÊS PERGUNTAS\n1. Quantos pedidos de orçamento chegam por semana?\n2. Quem responde hoje, e em quanto tempo?\n3. O que precisa estar funcionando para você dizer que valeu?' },
      { t: 'fim', texto: 'Preparei uma página. Separei o que é fato do que é suposição e deixei três perguntas prontas.' }] },
    { cmd: 'Escreve o follow-up do Cliente Gama', re: /follow|gama|mensagem|escrev/i, ev: () => [
      p('Cliente Gama', 'cliente-gama'), p('Regras de follow-up', 'follow-up'), { t: 'abrir', slug: 'cliente-gama' },
      { t: 'rascunho', titulo: 'Mensagem para o Cliente Gama', texto: 'Oi! Fiquei pensando no que você me contou sobre os pedidos que se perdem no fim de semana.\n\nIsso continuou acontecendo nos últimos dias?' },
      { t: 'fim', texto: 'A mensagem está pronta, retomando a dor que o cliente contou. Eu não envio: você revisa e copia.' }] },
    { cmd: 'Como está o comercial?', re: /comercial|crm|funil|venda/i, ev: () => [
      p('Funil de vendas', 'funil'), p('Comercial', 'comercial'),
      { t: 'painel', titulo: 'Funil esta semana', kpis: [['Novos contatos', 24], ['Reuniões', 6], ['Propostas abertas', 3]], barras: [['Novo contato', 24], ['Conversa', 15], ['Reunião', 6], ['Proposta', 3]] },
      { t: 'fim', texto: 'Entraram 24 contatos e 3 propostas estão abertas. A do Cliente Gama está parada há 6 dias.' }] },
    { cmd: 'Cria uma tarefa: ligar para o Cliente Gama amanhã', re: /tarefa|lembr/i, ev: () => {
      tarefas.unshift({ id: prox, titulo: 'Ligar para o Cliente Gama', prazo: d(1), nota_slug: 'cliente-gama', status: 'aberta', nova: true }); prox++;
      return [p('Cliente Gama', 'cliente-gama'), { t: 'tarefas', tarefas: ver() }, { t: 'fim', texto: 'Tarefa criada para amanhã, ligada à nota do Cliente Gama.' }]; } },
    { cmd: 'Anota que o Cliente Beta decide até sexta', re: /anota|guarda|registra/i, ev: () => [
      p('Cliente Beta', 'cliente-beta'),
      { t: 'proposta', id: 'demo', modo: 'acrescentar', titulo: 'Cliente Beta', slug: 'cliente-beta', conteudo: '**Decisão:** o cliente decide até sexta.' },
      { t: 'fim', texto: 'Escrevi a anotação. Confirma para eu guardar na nota?' }] },
  ];
  const ver = () => tarefas.map((x) => ({ ...x }));
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  return {
    comandos: R.map((r) => r.cmd),
    async estado() { return { notas: N, ligacoes: L, tarefas: ver(), ia: true }; },
    async nota(slug) { const n = N.find((x) => x.slug === slug); return n && { ...n, conteudo: C[slug] }; },
    async buscar(q) { const s = q.toLowerCase(); return N.filter((n) => (n.titulo + ' ' + C[n.slug]).toLowerCase().includes(s)).map((n) => ({ slug: n.slug, titulo: n.titulo, trecho: C[n.slug].replace(/\*\*/g, '').slice(0, 90) })); },
    async tarefa(a) {
      if (a.criar) tarefas.unshift({ id: prox++, titulo: a.criar, prazo: null, status: 'aberta', nova: true });
      else tarefas = tarefas.map((t) => t.id === a.id ? { ...t, status: a.status } : t);
      const r = ver(); tarefas.forEach((t) => delete t.nova); return r;
    },
    async confirmar() { if (!C['cliente-beta'].includes('decide até sexta')) C['cliente-beta'] += '\n\n**Decisão:** o cliente decide até sexta.'; return { slug: 'cliente-beta' }; },
    async *conversar(txt) {
      const r = R.find((x) => x.cmd.toLowerCase() === txt.trim().toLowerCase()) || R.slice().reverse().find((x) => x.re.test(txt));
      await pausa(600);
      if (!r) { yield { t: 'fim', texto: 'Esta é uma demonstração com respostas prontas. Use um dos comandos abaixo.' }; return; }
      for (const e of r.ev()) { yield e; await pausa(e.ms || 350); }
      tarefas.forEach((t) => delete t.nova);
    },
  };
})();
