const ENDPOINT = 'https://okolawlvmfyxzvnnpvtv.supabase.co/functions/v1/form-lead';

// codigo = o que a regra de produto lê no banco; texto = o que aparece no card do CRM.
// Mudou texto de jornada/canal? Conferir o score (score_pontos casa por pedaço do texto).
const PERFIL = { chave:'perfil', titulo:'Qual frase descreve você hoje?', opcoes:[
  ['dono', 'Sou dono ou sócio de empresa'],
  ['consultor', 'Sou consultor, mentor ou presto serviço por conta própria'],
  ['gestor', 'Sou diretor, head ou gerente numa empresa'],
  ['clt', 'Trabalho como CLT/analista e quero crescer ou empreender'],
  ['comecando', 'Estou começando agora (estudante ou estagiário)'],
]};
const RAMOS = {
  dono: [
    { chave:'faturamento_mensal', titulo:'Quanto a empresa fatura por mês, em média?', opcoes:[
      ['ate30','Até R$30 mil'], ['30a100','R$30 mil a R$100 mil'], ['100a500','R$100 mil a R$500 mil'], ['500mais','Acima de R$500 mil'] ]},
    { chave:'quem_vende', titulo:'Quem vende hoje na empresa?', opcoes:[
      ['eu','Eu mesmo'], ['um_vendedor','Tenho 1 vendedor'], ['time','Tenho um time comercial'], ['ninguem','Ninguém fixo'] ]},
  ],
  consultor: [
    { chave:'faturamento_mensal', titulo:'Quanto você fatura por mês com o seu serviço?', opcoes:[
      ['ate10','Até R$10 mil'], ['10a30','R$10 mil a R$30 mil'], ['30mais','Acima de R$30 mil'] ]},
    { chave:'canal', titulo:'Como a maioria dos seus clientes chega até você hoje?', opcoes:[
      ['indicacao','Indicação / boca a boca'], ['trafego','Tráfego pago (Meta Ads, Google)'],
      ['prospeccao','Prospecção ativa (SDR, cold call)'], ['linkedin','Conteúdo orgânico no LinkedIn'],
      ['nenhum','Não tenho um canal consistente'] ]},
    { chave:'posta_linkedin', titulo:'Você posta no LinkedIn?', opcoes:[
      ['nunca','Nunca ou quase nunca'], ['as_vezes','Às vezes'], ['toda_semana','Toda semana'] ]},
  ],
  gestor: [
    { chave:'tamanho_time', titulo:'Quantas pessoas tem no time comercial?', opcoes:[
      ['so_eu','Só eu'], ['2a5','De 2 a 5'], ['6a15','De 6 a 15'], ['16mais','Mais de 15'] ]},
    { chave:'decisor_investimento', titulo:'Quem decide investir numa solução como essa?', opcoes:[
      ['eu','Eu decido'], ['eu_e_dono','Eu, junto com o dono ou os sócios'], ['outra_pessoa','Outra pessoa decide'] ]},
    { chave:'linkedin_empresa', titulo:'A empresa usa o LinkedIn pra gerar clientes?', opcoes:[
      ['sim','Sim, com frequência'], ['as_vezes','Às vezes'], ['nao','Não'] ]},
  ],
  clt: [
    { chave:'objetivo', titulo:'Qual é o seu objetivo agora?', opcoes:[
      ['crescer_emprego','Crescer onde eu trabalho'], ['renda_extra','Ter renda extra com um serviço meu'], ['empreender','Sair e empreender'] ]},
    { chave:'vende_por_fora', titulo:'Você já vende algum serviço por fora?', opcoes:[ ['sim','Sim'], ['nao','Ainda não'] ]},
  ],
  comecando: [
    { chave:'objetivo', titulo:'Qual é o seu objetivo agora?', opcoes:[
      ['aprender','Entender como o LinkedIn gera clientes'], ['primeiros_clientes','Conseguir meus primeiros clientes'],
      ['carreira','Crescer na carreira'] ]},
  ],
};
const FECHAMENTO = [
  { chave:'dor', titulo:'Qual é o seu maior problema na geração de clientes hoje?', opcoes:[
    ['previsibilidade','Não tenho previsibilidade — mês bom e mês ruim sem saber por quê'],
    ['lead_caro','Pago caro por lead que não tem perfil de compra'],
    ['comercial_parado','Meu comercial fica parado esperando lead aparecer'],
    ['depende_indicacao','Não sei gerar demanda sem depender de indicação ou tráfego'] ]},
  { chave:'prioridade', titulo:'Qual a prioridade de resolver isso pra você hoje?', opcoes:[
    ['alta','Alta','Preciso resolver agora'], ['media','Média','Nos próximos meses'], ['baixa','Baixa','Não é foco agora'] ]},
  { chave:'jornada_compra', titulo:'Em que momento você está?', opcoes:[
    ['pesquisando','Só estou pesquisando / estudando sobre o assunto'],
    ['quero_resolver','Já sei meu problema e estou em busca de solução'],
    ['escolhendo','Já estou escolhendo qual empresa contratar'] ]},
  { chave:'formato_preferido', titulo:'Que formato combina com o seu momento?', opcoes:[
    ['no_meu_ritmo','Aprender no meu ritmo'], ['acompanhamento','Ter alguém do meu lado toda semana'],
    ['implementar','Quero que alguém implemente pra mim'], ['conhecendo','Ainda estou conhecendo'] ]},
];

const params = new URLSearchParams(location.search);
// /f/22-agentes/ (link curto) ou /f/?m=22-agentes (link antigo)
const slug = (params.get('m') || location.pathname.split('/').filter(Boolean)[1] || '').toLowerCase();
const id = 'di-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
const dados = { nome:'', telefone:'', email:'', respostas:{} };
let isca = null, parcialEnviado = false, enviando = false;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todasPerguntas = () => [PERFIL, ...(RAMOS[dados.respostas.perfil?.codigo] || []), ...FECHAMENTO];

function htmlPergunta(p) {
  const curtas = p.opcoes.every(o => o[1].length <= 12 && !o[2]);
  const atual = dados.respostas[p.chave]?.codigo;
  return `<div class="q" id="q-${p.chave}"><div class="rot">${esc(p.titulo)}</div>
    <div class="ops ${curtas ? 'curtas' : ''}" role="radiogroup">
      ${p.opcoes.map(o => `<button type="button" role="radio" aria-checked="${atual === o[0]}" class="op ${atual === o[0] ? 'sel' : ''}"
         data-chave="${p.chave}" data-codigo="${o[0]}"><span class="bola"></span><span>${esc(o[1])}${o[2] ? `<small>${esc(o[2])}</small>` : ''}</span></button>`).join('')}
    </div><div class="aviso">Escolha uma opção.</div></div>`;
}

function montar() {
  document.title = isca.titulo + ' · Demanda Infinita';
  document.getElementById('app').innerHTML = `
    <div class="hero"><img src="/f/img/banner-topo.jpg" alt="Clientes B2B qualificados toda semana, sem tráfego pago. Método Demanda Infinita"></div>
    <h1 id="titulo">${esc(isca.titulo)}</h1>
    <p class="sub" id="subtitulo">${esc(isca.subtitulo || 'Preencha e libere o material na hora.')}</p>
    <form id="form" novalidate>
      <section class="bloco"><div class="bloco-tit"><b>1</b>Seus dados</div>
        <div class="q" id="q-nome"><label for="nome">Nome e sobrenome</label>
          <input id="nome" type="text" autocomplete="name" placeholder="Seu nome completo"><div class="aviso">Coloca nome e sobrenome.</div></div>
        <div class="q" id="q-telefone"><label for="telefone">WhatsApp</label>
          <input id="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999"><div class="aviso">Confere o número com DDD.</div></div>
        <div class="q" id="q-email"><label for="email">Melhor e-mail</label>
          <input id="email" type="email" autocomplete="email" placeholder="voce@empresa.com"><div class="aviso">Esse e-mail parece incompleto.</div></div>
        <input class="hp" id="site" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">
      </section>
      <section class="bloco"><div class="bloco-tit"><b>2</b>Sobre você</div>
        ${htmlPergunta(PERFIL)}<div id="ramo"></div>
      </section>
      <section class="bloco"><div class="bloco-tit"><b>3</b>Seu momento</div>
        ${FECHAMENTO.map(htmlPergunta).join('')}
      </section>
      <button class="enviar" type="submit" id="btn">Liberar o material →</button>
      <div class="rodape">Ao enviar, você concorda com a <a href="/privacidade/" target="_blank">política de privacidade</a>.</div>
    </form>`;

  const f = document.getElementById('form');
  f.addEventListener('click', e => { const b = e.target.closest('.op'); if (b) escolher(b.dataset.chave, b.dataset.codigo); });
  ['nome','telefone','email'].forEach(c => {
    const el = document.getElementById(c);
    el.addEventListener('input', () => { ler(); document.getElementById('q-' + c).classList.remove('faltando'); progresso(); });
    el.addEventListener('blur', tentarParcial);
  });
  f.addEventListener('submit', e => { e.preventDefault(); concluir(); });
  progresso();
}

function escolher(chave, codigo) {
  const p = todasPerguntas().find(x => x.chave === chave); if (!p) return;
  const o = p.opcoes.find(x => x[0] === codigo);
  if (chave === 'perfil' && dados.respostas.perfil?.codigo !== codigo) {
    // trocou de perfil: as respostas do ramo antigo não valem mais
    const fixas = new Set(['perfil', ...FECHAMENTO.map(x => x.chave)]);
    Object.keys(dados.respostas).forEach(c => { if (!fixas.has(c)) delete dados.respostas[c]; });
    dados.respostas.perfil = { codigo, texto:o[1] };
    document.getElementById('ramo').innerHTML = RAMOS[codigo].map(htmlPergunta).join('');
  } else {
    dados.respostas[chave] = { codigo, texto:o[1] };
  }
  const q = document.getElementById('q-' + chave);
  q.classList.remove('faltando');
  q.querySelectorAll('.op').forEach(b => { const s = b.dataset.codigo === codigo; b.classList.toggle('sel', s); b.setAttribute('aria-checked', s); });
  progresso();
  tentarParcial();
}

function normalizarTelefone(v) {
  let d = v.replace(/\D/g, '');
  if (v.trim().startsWith('+')) return '+' + d;
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return '+' + d;
}
function ler() {
  const v = c => document.getElementById(c).value.trim();
  dados.nome = v('nome'); dados.email = v('email').toLowerCase();
  dados.telefone = v('telefone') ? normalizarTelefone(v('telefone')) : '';
}
const valido = {
  nome: () => dados.nome.split(/\s+/).filter(Boolean).length >= 2,
  telefone: () => dados.telefone.replace(/\D/g, '').length >= 10,
  email: () => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dados.email),
};

function progresso() {
  const pergs = todasPerguntas(), total = 3 + pergs.length + (dados.respostas.perfil ? 0 : 2);
  const feitas = Object.values(valido).filter(f => f()).length + pergs.filter(p => dados.respostas[p.chave]).length;
  document.getElementById('barra').style.width = Math.min(100, feitas / total * 100) + '%';
}

// o lead entra no CRM assim que deixa contato + perfil, mesmo que não termine
function tentarParcial() {
  ler();
  if (!isca.isca) return carregandoIsca.then(() => isca.isca && tentarParcial());
  if (parcialEnviado || !dados.respostas.perfil || !valido.nome() || !valido.telefone() || !valido.email()) return;
  parcialEnviado = true; enviar('parcial');
}

function enviar(etapa) {
  return fetch(ENDPOINT, { method:'POST', headers:{ 'content-type':'application/json' }, keepalive:true,
    body: JSON.stringify({ submission_id:id, etapa, form_id:isca.form_id, form_nome:'Formulário DI · ' + isca.titulo,
      isca:isca.isca, nome:dados.nome, telefone:dados.telefone, email:dados.email, respostas:dados.respostas,
      site: document.getElementById('site')?.value ? 'x' : '' }) })
    .then(r => r.json()).catch(() => ({}));
}

async function concluir() {
  if (enviando) return;
  ler();
  const faltam = [];
  ['nome','telefone','email'].forEach(c => { if (!valido[c]()) faltam.push('q-' + c); });
  todasPerguntas().forEach(p => { if (!dados.respostas[p.chave]) faltam.push('q-' + p.chave); });
  document.querySelectorAll('.q').forEach(q => q.classList.toggle('faltando', faltam.includes(q.id)));
  if (faltam.length) { document.getElementById(faltam[0]).scrollIntoView({ behavior:'smooth', block:'start' }); return; }

  enviando = true;
  await carregandoIsca;
  if (!isca.material) { enviando = false; return; }
  const btn = document.getElementById('btn'); btn.disabled = true; btn.textContent = isca.carregando || 'Liberando o seu material…';
  document.getElementById('barra').style.width = '100%';
  // espera a resposta no máximo 2,5 s: o envio segue mesmo depois de sair da página (keepalive)
  const r = await Promise.race([enviar('final'), new Promise(ok => setTimeout(() => ok({}), 2500))]);
  try {
    // o material lê isso pra montar o "próximo passo" (/f/proximo-passo.js)
    localStorage.setItem('di_lead', JSON.stringify({ nome:dados.nome, email:dados.email, produto:r.produto || null,
      grupo:r.evento?.link_grupo || null, evento_data:r.evento?.data || null, evento_hora:r.evento?.hora || null, em:Date.now() }));
  } catch (e) {}
  location.replace(isca.material);
}

isca = { titulo:document.querySelector('meta[property="og:title"]')?.content || 'Material gratuito', subtitulo:'Preencha e libere o material na hora.' };
montar();
const carregandoIsca = fetch('/f/iscas.json', { cache:'no-store' }).then(r => r.json()).then(m => {
  // DM antiga do Instagram (/ig/) com material que ainda não tem entrada no iscas.json
  if (!m[slug] && params.get('de') === 'ig' && /^[a-z0-9-]{1,60}$/.test(slug))
    m[slug] = { titulo:'Falta só um passo', subtitulo:'Preencha e o material abre na hora.', isca:'instagram-' + slug, material:location.origin + '/' + slug + '/' };
  if (!m[slug]) {
    document.getElementById('app').innerHTML = `<h1>Link incompleto</h1>
      <p class="sub">Esse endereço não aponta pra nenhum material. Volte no post e clique no link de novo.</p>`;
    return;
  }
  isca = m[slug];
  document.title = isca.titulo + ' · Demanda Infinita';
  document.getElementById('titulo').textContent = isca.titulo;
  if (isca.subtitulo) document.getElementById('subtitulo').textContent = isca.subtitulo;
  if (isca.botao) document.getElementById('btn').textContent = isca.botao;
}).catch(() => {});
