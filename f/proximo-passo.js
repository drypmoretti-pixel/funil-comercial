// "Próximo passo" dos materiais: banner do Cal.com + banner do grupo do evento, lado a lado.
// Uso no material: <div id="di-proximo"></div><script src="/f/proximo-passo.js"></script>
// O Formulário DI (/f/) grava em localStorage 'di_lead' o nome, e-mail, produto indicado e o link do grupo.
(function () {
  var CALCOM = 'https://cal.com/igor-miguel/demanda-infinita';
  var GRUPO = 'https://chat.whatsapp.com/LajK4LOP9qh20dY04xP8PG';  // grupo padrão do evento
  var alvo = document.getElementById('di-proximo');
  if (!alvo) return;

  var lead = {};
  try { lead = JSON.parse(localStorage.getItem('di_lead') || '{}') || {}; } catch (e) {}
  var cal = CALCOM;
  if (lead.nome || lead.email) {
    cal += '?name=' + encodeURIComponent(lead.nome || '') + '&email=' + encodeURIComponent(lead.email || '');
  }
  var grupo = /^https:\/\/chat\.whatsapp\.com\//.test(lead.grupo || '') ? lead.grupo : GRUPO;
  var soEvento = lead.produto === 'evento';

  var whats = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';

  var css = '' +
    '.dip{max-width:1080px;margin:56px auto 28px;padding:0 16px;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}' +
    '.dip-cab{text-align:center;margin-bottom:22px}' +
    '.dip-cab small{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#0f8a52;margin-bottom:8px}' +
    '.dip-cab h2{margin:0;font-size:clamp(24px,3.6vw,32px);line-height:1.15;letter-spacing:-.02em;color:#10181a}' +
    '.dip-grade{display:grid;gap:18px;grid-template-columns:1fr}' +
    '@media(min-width:820px){.dip-grade.dois{grid-template-columns:1fr 1fr}}' +
    '.dip-grade.um{max-width:620px;margin:0 auto}' +
    '.dip-b{display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:#06231a;text-decoration:none;' +
      'box-shadow:0 14px 34px rgba(6,35,26,.28);transition:transform .18s ease,box-shadow .18s ease}' +
    '.dip-b:hover{transform:translateY(-3px);box-shadow:0 20px 44px rgba(6,35,26,.36)}' +
    '.dip-b img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover}' +
    '.dip-p{padding:16px 18px 20px;text-align:center;display:flex;flex-direction:column;gap:12px;flex:1;justify-content:flex-end}' +
    '.dip-p span.t{color:rgba(255,255,255,.78);font-size:14.5px;line-height:1.45}' +
    '.dip-btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;font:800 16.5px Inter,sans-serif;padding:15px 26px;border-radius:999px}' +
    '.dip-call .dip-btn{background:#12B85E;color:#04180f}' +
    '.dip-call:hover .dip-btn{background:#3fd584}' +
    '.dip-grupo .dip-btn{background:#25D366;color:#04180f}' +
    '.dip-grupo:hover .dip-btn{background:#4be083}';

  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var bCall = '<a class="dip-b dip-call" href="' + cal + '" target="_blank" rel="noopener">' +
    '<img src="/f/img/banner-call.jpg" alt="10 a 20 reuniões qualificadas por semana pelo LinkedIn. Método Demanda Infinita" loading="lazy">' +
    '<div class="dip-p"><span class="t">Conversa de 30 minutos com o Igor pra montar o seu plano de demanda no LinkedIn.</span>' +
    '<span class="dip-btn">Agendar conversa com o Igor →</span></div></a>';
  var bGrupo = '<a class="dip-b dip-grupo" href="' + grupo + '" target="_blank" rel="noopener">' +
    '<img src="/f/img/banner-grupo.jpg" alt="Evento ao vivo: 30 reuniões por mês com o LinkedIn. Entre no grupo e receba o link da sala" loading="lazy">' +
    '<div class="dip-p"><span class="t">Evento ao vivo com o Igor. No grupo você recebe o link da sala e todos os avisos.</span>' +
    '<span class="dip-btn">' + whats + 'Entrar no grupo do evento</span></div></a>';

  alvo.innerHTML = '<section class="dip"><div class="dip-cab"><small>Próximo passo</small>' +
    '<h2>' + (soEvento ? 'Assista ao próximo evento ao vivo' : 'Escolha como quer continuar') + '</h2></div>' +
    '<div class="dip-grade ' + (soEvento ? 'um' : 'dois') + '">' + (soEvento ? bGrupo : bCall + bGrupo) + '</div></section>';
})();
