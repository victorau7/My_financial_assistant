/* Meu Financeiro — extras: linguagem natural, simulador "Posso comprar?", PWA e notificações */
(() => {
'use strict';
const MF = window.MF;
if (!MF) { console.warn('extras.js: window.MF não encontrado (ajuste 2).'); return; }
const {ui,render,saveData,toast,money,rawMoney,parseMoney,todayISO,dateFromISO,addMonths,monthKey,isValidDate,isSettled,overdue,alerts,statusObj,shortDate,monthlyTotals,getCurrentBalance,getCardStats,nextCardDueDate,daysBetween,openEditor,safe,pad,moneyInput,populateAccounts,updateRepeatExtras,uid} = MF;
const $ = s => document.querySelector(s);
const svg = (d,s=20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
const CALC = '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>';

/* ---------- CSS no padrão do app ---------- */
const style = document.createElement('style');
style.textContent = `
.nl-card{border:1px solid var(--teal-border);border-radius:var(--radius-lg);padding:16px;margin-bottom:18px;background:linear-gradient(150deg,rgba(255,255,255,.82),rgba(255,255,255,.6));box-shadow:0 14px 34px rgba(8,47,73,.10);backdrop-filter:blur(14px)}
:root[data-theme="dark"] .nl-card{background:linear-gradient(150deg,rgba(23,58,84,.78),rgba(8,30,48,.86));box-shadow:0 18px 40px rgba(0,0,0,.42)}
.nl-card h3{font-size:15px;font-weight:800;margin:0 0 4px}
.nl-row{display:flex;gap:8px;margin-top:10px}
.nl-row input{flex:1;min-width:0;min-height:46px;border:1px solid var(--line-strong);border-radius:12px;padding:0 13px;font-size:16px;background:var(--surface)}
.nl-row input:focus{border-color:var(--teal);box-shadow:0 0 0 3px rgba(11,135,125,.12);outline:none}
.nl-row .icon-button{width:46px;height:46px}
.icon-button.listening{background:var(--red-soft);border-color:var(--red-border);color:var(--red);animation:mfpulse 1s infinite}
@keyframes mfpulse{50%{opacity:.5}}
@media (prefers-reduced-motion:reduce){.icon-button.listening{animation:none}}
.nl-examples{font-size:11.5px;color:var(--muted);margin-top:8px;line-height:1.5}
@media (max-width:560px){.nl-row{flex-wrap:wrap}.nl-row input{flex:1 1 calc(100% - 54px)}.nl-row .primary-button{flex:1 1 100%}}
.nl-preview{margin-top:12px;padding:13px;border-radius:13px;background:var(--teal-light);border:1px solid var(--teal-border);font-size:13px}
.nl-preview .pill-row{margin:8px 0 12px}.nl-preview .pill{background:var(--surface)}
.nl-voice-status{font-size:12px;color:var(--teal-dark);font-weight:700;margin-top:8px;min-height:16px}
.nl-qr-btn{margin-top:10px;width:100%}
#qr-video{width:100%;max-height:46vh;object-fit:cover;border-radius:14px;background:#000;display:none}
.qr-status{font-size:12.5px;color:var(--ink-secondary);font-weight:700;margin:10px 0;line-height:1.5}
.verdict{border-radius:var(--radius-lg);padding:16px;margin-bottom:14px;border:1px solid}
.verdict.ok{background:var(--green-soft);border-color:var(--green)}.verdict.warn{background:var(--yellow-soft);border-color:var(--yellow)}.verdict.bad{background:var(--red-soft);border-color:var(--red-border)}
.verdict h3{margin:0 0 4px;font-size:16px;font-weight:800}.verdict p{margin:0;font-size:12.5px;color:var(--ink-secondary);line-height:1.5}
.table-scroll{overflow-x:auto;margin-bottom:14px}
.sim-table{width:100%;border-collapse:collapse;font-size:12.5px}
.sim-table th,.sim-table td{padding:9px 8px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}
.sim-table th:first-child,.sim-table td:first-child{text-align:left;text-transform:capitalize}
.sim-table th{color:var(--muted);font-weight:700;font-size:11.5px}.sim-table .neg{color:var(--red);font-weight:800}
.chart-group.current::after{color:var(--teal);font-weight:800}
#sim-dialog .insight-list{margin-bottom:14px}
.verdict ul{margin:10px 0 0;padding-left:18px;font-size:12.5px;line-height:1.7;color:var(--ink-secondary)}.verdict .tip{margin-top:10px}`;
document.head.appendChild(style);

/* Forma de pagamento: remove Boleto e Débito automático */
document.querySelectorAll('#entry-method option').forEach(o => { if (/^(Boleto|Débito automático)$/.test(o.textContent.trim())) o.remove(); });

/* ---------- Registro por linguagem natural ---------- */
const norm = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const NL_CATS = {
  expense:[['Alimentação','almoco|jantar|lanche|cafe|mercado|supermercado|padaria|restaurante|ifood|pizza|feira|acougue|hamburguer|sorvete|comida'],['Transporte','uber|99|gasolina|combustivel|onibus|estacionamento|pedagio|metro|taxi|passagem|oficina|carro'],['Moradia','aluguel|condominio|luz|energia|agua|gas|internet|iptu|reforma'],['Saúde','farmacia|remedio|medico|consulta|dentista|plano de saude|exame|academia'],['Educação','curso|escola|faculdade|livro|mensalidade|material escolar'],['Lazer','cinema|bar|show|viagem|passeio|festa|jogo|balada|hotel'],['Assinaturas','netflix|spotify|assinatura|youtube|prime|disney|icloud'],['Impostos','imposto|ipva|irpf|taxa|multa'],['Dívidas','emprestimo|financiamento|fatura|divida|juros'],['Compras','roupa|tenis|sapato|loja|shopee|amazon|eletronico|celular|presente|notebook|magalu'],['Família','filho|filha|mesada|pet|racao']],
  income:[['Salário','salario|holerite|contracheque'],['Trabalho extra','freela|freelance|bico|extra|servico'],['Reembolso','reembolso|estorno'],['Vendas','venda|vendi'],['Investimentos','dividendo|rendimento|investimento|cdb|tesouro'],['Aluguel recebido','aluguel'],['Presente','presente']]
};
const NUM_WORDS={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,quatorze:14,catorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,duzentas:200,trezentos:300,trezentas:300,quatrocentos:400,quatrocentas:400,quinhentos:500,quinhentas:500,seiscentos:600,seiscentas:600,setecentos:700,setecentas:700,oitocentos:800,oitocentas:800,novecentos:900,novecentas:900};
function wordsToDigits(text){
  const toks=String(text).split(/(\s+)/); // keep separators
  const word=i=>norm(toks[i]||'').replace(/[^a-z]/g,'');
  let out=[],i=0;
  while(i<toks.length){
    if(!(word(i) in NUM_WORDS)||word(i)==='um'&&!/^(real|reais|conto|mil)\b/.test(norm(toks.slice(i+2,i+8).join('')))&&!(word(i+2) in NUM_WORDS)){
      // 'um/uma' only counts as number when followed by scale/currency/another number word
      if(!(word(i) in NUM_WORDS)){out.push(toks[i]);i++;continue;}
      if(word(i)==='um'||word(i)==='uma'){out.push(toks[i]);i++;continue;}
    }
    let total=0,current=0,j=i,consumed=false,centavos=null;
    while(j<toks.length){
      const w=word(j);
      if(w in NUM_WORDS){current+=NUM_WORDS[w];consumed=true;j+=2;continue;}
      if(w==='e'&&consumed&&(word(j+2) in NUM_WORDS||word(j+2)==='mil')){j+=2;continue;}
      if(w==='mil'){total+=(current||1)*1000;current=0;consumed=true;j+=2;continue;}
      if(w==='milhao'||w==='milhoes'){total+=(current||1)*1000000;current=0;consumed=true;j+=2;continue;}
      break;
    }
    if(!consumed){out.push(toks[i]);i++;continue;}
    let value=total+current;
    // "X reais e Y centavos"
    const tail=toks.slice(j,j+14).join('');
    const cm=norm(tail).match(/^\s*(?:reais|real)\s+e\s+([a-z ]+?)\s+centavos?\b/);
    if(cm){
      const cwords=cm[1].trim().split(/\s+/).filter(w=>w!=='e');
      if(cwords.length&&cwords.every(w=>w in NUM_WORDS)){
        centavos=cwords.reduce((a,w)=>a+NUM_WORDS[w],0);
        if(centavos<100){value=Number(value+'.'+String(centavos).padStart(2,'0'));j+=tail.indexOf('centavo')>=0?0:0;
          // advance past "reais e ... centavos" tokens
          let k=j;while(k<toks.length&&!/centavos?/.test(word(k)))k+=2;j=k+2;
          out.push(String(value).replace('.',','));i=j;continue;
        }
      }
    }
    out.push(String(value));i=j;
  }
  return out.join('');
}
function parseNL(text){
  const raw = String(text||'').trim(), n0 = norm(raw), today = todayISO(), cards = MF.db.cards||[];
  let s = ' ' + wordsToDigits(raw.toLowerCase()) + ' ', r;
  const cut = re => { const m = s.match(re); s = s.replace(re,' '); return m; };
  const shift = k => { const d = dateFromISO(today); d.setDate(d.getDate()+k); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
  const future = /\b(vou|vence|vencimento|agendar|agendado|agendada|pagar|receber|receberei)\b/.test(n0);
  let due = today;
  if ((r = cut(/\bdaqui a (\d{1,3}) (dias?|semanas?|meses|mes)\b/))) {
    const n=Number(r[1]);
    due = r[2].startsWith('semana') ? shift(n*7) : r[2].startsWith('mes') ? addMonths(today,n) : shift(n);
  }
  else if (cut(/\bsemana que vem\b/)) due = shift(7);
  else if (cut(/\bmes que vem\b|\bmês que vem\b/)) due = addMonths(today,1);
  else if (cut(/\bontem\b/)) due = shift(-1);
  else if (cut(/\bamanh[aã]?(?=\s)/)) due = shift(1);
  else if (cut(/\bhoje\b/)) due = today;
  else if ((r = cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/))) {
    const y = r[3] ? (r[3].length===2 ? 2000+Number(r[3]) : Number(r[3])) : new Date().getFullYear(), iso = `${y}-${pad(r[2])}-${pad(r[1])}`;
    if (isValidDate(iso)) due = iso;
  } else if ((r = cut(/\bdia\s+(\d{1,2})\b/))) {
    const [y,m] = today.split('-').map(Number), d = Math.min(Number(r[1]), new Date(y,m,0).getDate());
    if (d >= 1) { due = `${y}-${pad(m)}-${pad(d)}`; if (due < today && !/\b(paguei|gastei|comprei|recebi|ganhei)\b/.test(n0)) due = addMonths(due,1); }
  }
  let inst = 1;
  if ((r = cut(/\b(?:em\s+)?(\d{1,2})\s*(?:x|vezes|parcelas?)\b/))) inst = Number(r[1]);
  else if ((r = cut(/\bparcelad[oa]\s+em\s+(\d{1,2})\b/))) inst = Number(r[1]);
  if (inst < 2 || inst > 60) inst = 1;
  const nums = [...s.matchAll(/(r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(mil\b|reais\b|real\b|conto\b|pila\b)?/g)]
    .map(x => ({m:x, v:parseMoney(x[2])*(x[3]==='mil'?1000:1), pri:(x[1]||(x[3]&&x[3]!=='mil'))?1:0})).filter(x => x.v > 0).sort((a,b) => b.pri-a.pri || b.v-a.v);
  let amount = NaN;
  if (nums[0]) { const b = nums[0]; amount = b.v; s = s.slice(0,b.m.index) + ' ' + s.slice(b.m.index + b.m[0].length); }
  let method = 'Não informada';
  const credit = /cr[eé]dito|cart[aã]o|parcelad/.test(s) || inst > 1;
  if (/\bpix\b/.test(s)) method = 'Pix';
  else if (/d[eé]bito/.test(s)) method = 'Cartão de débito';
  else if (credit) method = 'Cartão de crédito';
  else if (/dinheiro|esp[eé]cie/.test(s)) method = 'Dinheiro';
  else if (/transfer[eê]ncia|\bted\b|\bdoc\b/.test(s)) method = 'Transferência';
  const income = /\b(recebi|receber|recebo|receita|salario|ganhei|entrada|vendi|venda|reembolso|estorno|rendimento|dividendo|freela|freelance|deposito|depositaram|caiu)\b/.test(n0);
  let category = 'Outros';
  for (const [c,re] of NL_CATS[income?'income':'expense']) if (new RegExp('\\b(?:'+re+')\\b').test(n0)) { category = c; break; }
  const isCredit = !income && method === 'Cartão de crédito';
  const settled = income ? /\b(recebi|ganhei|entrou|caiu|recebido)\b/.test(n0) && due <= today : (!isCredit && due <= today && !future && (method !== 'Não informada' || /\b(paguei|gastei|comprei)\b/.test(n0)));
  const card = isCredit ? (cards.find(c => n0.includes(norm(c.name)) || (c.issuer && n0.includes(norm(c.issuer)))) || cards[0]) : null;
  s = s.replace(/(?:\b(?:no|na|em|com|pelo|pela|via|de|do|da)\s+)?(?:o\s+)?(?:pix|d[eé]bito|cr[eé]dito|cart[aã]o|dinheiro|esp[eé]cie|transfer[eê]ncia)\b(?:\s+de\s+(?:d[eé]bito|cr[eé]dito))?/g,' ')
       .replace(/\b(?:gastei|paguei|comprei|recebi|ganhei|vendi|vou pagar|vou receber|reais|real|centavos?|parcelad[oa])\b/g,' ').replace(/r\$/g,' ').replace(/(^|\s)[àa]\s+vista(?=\s)/g,' ');
  let desc = s.replace(/\s+/g,' ').trim()
    .replace(/^(?:(?:de|do|da|no|na|em|com|por|a|o|um|uma|pelo|pela|para|pra)\s+)+/,'')
    .replace(/(?:\s+(?:de|do|da|no|na|em|com|por|a|o|e|pelo|pela|para|pra|dia))+$/,'');
  desc = (desc.charAt(0).toUpperCase() + desc.slice(1)).slice(0,110) || category;
  return {raw, type:income?'income':'expense', description:desc, amount, due, category, method, inst, settled, accountId:card?card.id:null};
}
let nlDraft = null;
function nlCard(){
  return `<form id="nl-form" class="nl-card" autocomplete="off"><h3>✨ Registro rápido</h3><p class="small-note" style="margin:0">Escreva ou fale e eu separo valor, categoria, forma de pagamento e parcelas.</p><div class="nl-row"><input id="nl-input" placeholder="Ex.: almoço 38 no débito" aria-label="Registro por linguagem natural" maxlength="160"><button type="button" class="icon-button" id="nl-mic" data-x="nl-mic" aria-label="Falar" title="Falar">${svg(MIC)}</button><button type="submit" class="primary-button">Interpretar</button></div><div class="nl-voice-status" id="nl-voice-status" role="status" aria-live="polite"></div><button type="button" class="secondary-button nl-qr-btn" data-x="qr-open">📷 Ler QR code do cupom fiscal</button><div class="nl-examples">Exemplos: “mercado 420 parcelado em 3x” · “recebi 1500 de freela no pix” · “luz 180 dia 10”</div><div id="nl-preview"></div></form>`;
}
function nlParse(e){
  e && e.preventDefault();
  const inp = $('#nl-input'), box = $('#nl-preview'); if (!inp) return;
  if (!inp.value.trim()) return toast('Digite ou fale algo como “almoço 38 no débito”.');
  const d = parseNL(inp.value);
  if (!(d.amount > 0)) { nlDraft = null; box.innerHTML = '<div class="form-error">Não encontrei o valor. Tente algo como “mercado 420 parcelado em 3x”.</div>'; return; }
  nlDraft = d;
  const card = (MF.db.cards||[]).find(c => c.id === d.accountId);
  const pills = [d.type==='income'?'↙ Valor a receber':'↗ Conta a pagar', d.description, d.inst>1?`${rawMoney(d.amount)} em ${d.inst}× de ${rawMoney(Math.round(d.amount/d.inst))}`:rawMoney(d.amount), d.category, d.method, 'Vencimento: '+shortDate(d.due), d.settled?(d.type==='income'?'Já recebido':'Já pago'):'Pendente'];
  if (card) pills.push('💳 ' + card.name);
  box.innerHTML = `<div class="nl-preview"><strong>Entendi assim:</strong><div class="pill-row">${pills.map(p=>`<span class="pill">${safe(p)}</span>`).join('')}</div><div class="tx-actions"><button type="button" class="primary-button" data-x="nl-save">✓ Salvar</button><button type="button" class="secondary-button" data-x="nl-review">Revisar</button><button type="button" class="tertiary-button" data-x="nl-cancel">Cancelar</button></div></div>`;
}
function pushEntries(base, repeat, count, settled){
  const gid = count>1 ? uid() : null, portion = Math.floor(base.amount/count), rem = base.amount % count;
  for (let i=0;i<count;i++) MF.db.transactions.push({...base, id:uid(), amount:repeat==='installments'?portion+(i<rem?1:0):base.amount, due:addMonths(base.due,i), createdAt:new Date().toISOString(), status:settled&&i===0?'settled':'pending', paidAt:settled&&i===0?todayISO():null, groupId:gid, seriesType:repeat==='single'?null:repeat, installmentNumber:repeat==='installments'?i+1:null, installmentsTotal:repeat==='installments'?count:null});
}
function nlSave(){
  const d = nlDraft; if (!d) return;
  pushEntries({type:d.type,description:d.description,amount:d.amount,due:d.due,category:d.category,method:d.method,accountId:d.accountId,reminderDays:MF.db.settings.reminderDays??3,notes:`Registro rápido: “${d.raw}”`}, d.inst>1?'installments':'single', d.inst, d.settled);
  if (saveData()) { nlDraft = null; render(); toast(d.inst>1?`Compra parcelada em ${d.inst}× registrada.`:'Lançamento registrado.'); }
}
function nlReview(){
  const d = nlDraft; if (!d) return;
  openEditor(null, d.type);
  $('#entry-description').value = d.description; $('#entry-amount').value = moneyInput(d.amount); $('#entry-due').value = d.due;
  $('#entry-category').value = d.category; $('#entry-method').value = d.method; populateAccounts(d.accountId||'');
  $('#entry-repeat').value = d.inst>1?'installments':'single'; $('#entry-installments').value = d.inst>1?d.inst:6;
  $('#entry-settled').checked = d.settled; updateRepeatExtras();
}
let voiceState=null;
function voiceStatus(msg){const el=$('#nl-voice-status');if(el)el.textContent=msg||'';}
function nlMic(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { voiceStatus('Voz indisponível neste navegador. Use Chrome ou Safari, ou digite o lançamento.'); return toast('Voz indisponível neste navegador. Use Chrome/Safari ou digite.', true); }
  if (voiceState) { voiceState.stopped=true; try{voiceState.recog.stop();}catch{} return; }
  voiceState={stopped:false,retries:0,gotFinal:false,recog:null};
  startVoice(SR);
}
function startVoice(SR){
  const st=voiceState; if(!st)return;
  const recog=new SR(); st.recog=recog; recog.lang='pt-BR';
  recog.interimResults=true; recog.continuous=false; recog.maxAlternatives=1;
  const btn=$('#nl-mic'), inp=$('#nl-input');
  recog.onstart=()=>{btn?.classList.add('listening');btn?.setAttribute('aria-pressed','true');voiceStatus('🎙️ Ouvindo… fale o lançamento, ex.: “mercado 420 parcelado em 3x”. Toque no microfone para parar.');};
  recog.onresult=ev=>{
    let interim='',final='';
    for(let i=ev.resultIndex;i<ev.results.length;i++){
      const t=ev.results[i][0].transcript;
      if(ev.results[i].isFinal)final+=t;else interim+=t;
    }
    if(inp)inp.value=(final||interim).trim();
    if(interim&&!final)voiceStatus('🎙️ Ouvindo: “'+interim.trim()+'…”');
    if(final.trim()){st.gotFinal=true;voiceStatus('Entendi: “'+final.trim()+'” — confira abaixo antes de salvar.');nlParse();}
  };
  recog.onerror=ev=>{
    const msgs={'not-allowed':'Permita o uso do microfone nas configurações do navegador e tente de novo.','service-not-allowed':'O navegador bloqueou o reconhecimento de voz. Verifique as permissões do microfone.','audio-capture':'Não encontrei um microfone neste aparelho.','no-speech':'Não ouvi nada. Fale logo após tocar no microfone, perto do aparelho.','network':'O reconhecimento de voz precisa de internet e a conexão falhou.','aborted':''};
    if(ev.error==='no-speech'&&!st.stopped&&st.retries<1){st.retries++;voiceStatus('Não ouvi nada — tentando de novo, pode falar…');return;}
    if(msgs[ev.error]){voiceStatus(msgs[ev.error]);toast(msgs[ev.error],true);}
    st.fatal=ev.error!=='no-speech';
  };
  recog.onend=()=>{
    btn?.classList.remove('listening');btn?.setAttribute('aria-pressed','false');
    if(st.stopped||st.gotFinal||st.fatal){if(voiceState===st)voiceState=null;return;}
    if(st.retries>0&&st.retries<=1){st.retries++;setTimeout(()=>{if(voiceState===st)startVoice(SR);},250);return;}
    if(voiceState===st)voiceState=null;
  };
  try{recog.start();}catch(e){voiceState=null;voiceStatus('Não consegui iniciar o microfone. Toque de novo para tentar.');}
}

/* ---------- Simulador "Posso comprar isso?" ---------- */
const dlg = document.createElement('dialog');
dlg.id = 'sim-dialog'; dlg.className = 'entry-dialog';
dlg.innerHTML = `<form id="sim-form" novalidate><div class="sheet-grabber"></div><div class="sheet-header"><div><span class="eyebrow">SIMULADOR</span><h2>Posso comprar isso?</h2></div><button class="icon-button" type="button" data-x="sim-close" aria-label="Fechar">✕</button></div><div class="sheet-body"><div class="form-grid">
<div class="field wide"><label for="sim-desc">O que você quer comprar?</label><input id="sim-desc" maxlength="80" placeholder="Ex.: Notebook, viagem..."></div>
<div class="field"><label for="sim-amount">Valor total (R$)</label><input id="sim-amount" inputmode="decimal" placeholder="0,00" required></div>
<div class="field"><label for="sim-date">Data da compra</label><input id="sim-date" type="date" required></div>
<div class="field wide"><label for="sim-salary">Salário mensal líquido (R$)</label><input id="sim-salary" inputmode="decimal" placeholder="0,00"><small>Regra dos 30%: depois das contas e da nova parcela, deve sobrar ao menos 30% do salário.</small></div>
<div class="field wide"><label for="sim-mode">Como vai pagar?</label><select id="sim-mode"><option value="cash">À vista (Pix, débito, dinheiro)</option><option value="credit">Cartão de crédito</option></select></div>
<div class="field hidden" id="sim-inst-wrap"><label for="sim-inst">Parcelas</label><input id="sim-inst" type="number" min="1" max="60" value="1"></div>
<div class="field hidden" id="sim-card-wrap"><label for="sim-card">Cartão</label><select id="sim-card"></select></div>
</div><div id="sim-result" style="margin-top:16px"></div></div><div class="sheet-footer"><button type="button" class="secondary-button" data-x="sim-close">Fechar</button><button type="submit" class="primary-button grow">Simular impacto</button></div></form>`;
document.body.appendChild(dlg);
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function salaryDefault(){
  try { const v = Number(localStorage.getItem('mf-salary')); if (v > 0) return v; } catch {}
  return MF.db.transactions.filter(t => t.type==='income' && t.category==='Salário' && monthKey(t.due)===monthKey(todayISO())).reduce((a,t) => a+t.amount, 0);
}
function openSim(){
  const cards = MF.db.cards||[];
  $('#sim-card').innerHTML = cards.length ? cards.map(c=>`<option value="${safe(c.id)}">💳 ${safe(c.name)}</option>`).join('') : '<option value="">Nenhum cartão cadastrado</option>';
  $('#sim-date').value = todayISO(); $('#sim-result').innerHTML = ''; const s0 = salaryDefault(); $('#sim-salary').value = s0 ? moneyInput(s0) : ''; simToggle(); dlg.showModal();
}
function simToggle(){ const c = $('#sim-mode').value==='credit'; $('#sim-inst-wrap').classList.toggle('hidden',!c); $('#sim-card-wrap').classList.toggle('hidden',!c); }
const ins = (k,i,t,x) => `<div class="insight ${k}"><div class="insight-icon">${i}</div><div><strong>${t}</strong><p>${x}</p></div></div>`;
function runSim(e){
  e.preventDefault();
  const out = $('#sim-result'), V = parseMoney($('#sim-amount').value), p = $('#sim-date').value, credit = $('#sim-mode').value==='credit';
  if (!(V>0) || !isValidDate(p)) { out.innerHTML = '<div class="form-error">Informe um valor e uma data válidos.</div>'; return; }
  const db = MF.db, n = credit ? Math.max(1,Math.min(60,Number($('#sim-inst').value)||1)) : 1;
  const card = credit ? (db.cards||[]).find(c=>c.id===$('#sim-card').value) : null, today = todayISO(), cur = monthKey(today);
  const name = safe($('#sim-desc').value.trim() || 'esta compra');
  const idx = iso => { const [y,m] = iso.split('-').map(Number), [cy,cm] = cur.split('-').map(Number); return Math.max(0,(y-cy)*12+m-cm); };
  let first = p;
  if (credit) {
    if (card) { const [y,m,d] = p.split('-').map(Number); first = addMonths(`${y}-${pad(m)}-${pad(Math.min(card.dueDay,new Date(y,m,0).getDate()))}`, (d>card.closingDay?1:0)+(card.dueDay<=card.closingDay?1:0)); }
    else first = addMonths(p,1);
  }
  const part = k => Math.floor(V/n)+(k<V%n?1:0), dues = Array.from({length:n},(_,k)=>addMonths(first,k));
  const H = Math.min(36, Math.max(6, idx(dues[n-1])+2)), base = Array(H).fill(0), flow = Array(H).fill(0);
  for (const t of db.transactions) { if (isSettled(t)) continue; const i = idx(t.due); if (i<H) base[i] += t.type==='income'?t.amount:-t.amount; }
  for (const c of db.cards||[]) { const i = idx(nextCardDueDate(c.dueDay)); if (i<H) base[i] -= Number(c.used)||0; }
  dues.forEach((d,k) => { const i = idx(d); if (i<H) flow[i] += part(k); });
  let b = getCurrentBalance(), w = b;
  const rows = base.map((x,i) => { b += x; w += x-flow[i]; return {i, f:flow[i], net:x-flow[i], b, w}; });
  const lbl = i => new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit'}).format(dateFromISO(addMonths(`${cur}-01`,i)));
  const neg = rows.find(r=>r.w<0), tight = rows.find(r=>r.f>0&&r.net<0), st = card ? getCardStats(card) : null, after = st ? st.available-V : 0;
  const why = [];
  if (neg) why.push(`o saldo projetado ficaria negativo em ${lbl(neg.i)} (${money(neg.w)})`);
  if (st && after<0) why.push(`o valor excede o limite disponível do cartão em ${money(-after)}`);
  if (!why.length && tight) why.push(`o fluxo de ${lbl(tight.i)} fecharia negativo (${money(tight.net)}), embora o saldo acumulado siga positivo`);
  const cls = why.length ? ((neg||(st&&after<0))?'bad':'warn') : 'ok';
  const title = {ok:'✅ Cabe no seu orçamento',warn:'⚠️ Dá, mas aperta',bad:'⛔ Não recomendado agora'}[cls];
  /* Regra dos 30%: saldo livre final = 70% do salário − contas comprometidas − nova parcela */
  const S = parseMoney($('#sim-salary').value);
  let ruleHTML = '';
  if (S > 0) {
    try { localStorage.setItem('mf-salary', String(S)); } catch {}
    const margin = Math.round(S*0.3), lim = S-margin;
    const committedIn = m => monthlyTotals(m).exp + (db.cards||[]).reduce((a,c) => a+(monthKey(nextCardDueDate(c.dueDay))===m?(Number(c.used)||0):0), 0);
    const ks = dues.map((d,k) => { const m = monthKey(d), c = committedIn(m); return {m, c, saldo: lim-c-part(k), p: part(k)}; });
    const wk = ks.reduce((a,x) => x.saldo<a.saldo?x:a, ks[0]);
    const total = wk.c+wk.p, real = S-total, maxP = Math.max(0, Math.min(...ks.map(x => lim-x.c)));
    const note = n>1 ? `<p class="small-note">Mês mais apertado do parcelamento: ${new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(dateFromISO(wk.m+'-01'))}.</p>` : '';
    ruleHTML = wk.saldo >= 0
      ? `<div class="verdict ok"><h3>✅ Compra Aprovada!</h3><p>Essa parcela cabe no seu orçamento sem comprometer sua margem de segurança de 30% do salário.</p><ul><li>Seu salário: ${money(S)}</li><li>Contas atuais + Nova parcela: ${money(total)}</li><li>Sobra real no mês: ${money(real)} (acima dos ${money(margin)} mínimos exigidos)</li></ul>${note}<p class="tip">💡 Dica: Se conseguir algum desconto pagando à vista sem mexer na sua reserva de emergência, vale a pena considerar!</p></div>`
      : `<div class="verdict bad"><h3>⚠️ Compra Não Recomendada no Momento</h3><p>Somando essa nova parcela às suas contas atuais, o seu orçamento ultrapassa o limite seguro e compromete a margem livre de 30% do seu salário.</p><ul><li>Seu salário: ${money(S)}</li><li>Contas atuais + Nova parcela: ${money(total)}</li><li>Déficit na margem de segurança: Faltam ${money(-wk.saldo)} para atingir a sobra ideal de ${money(margin)}.</li></ul>${note}<p class="tip">🎯 Como viabilizar: Para manter sua saúde financeira, o valor máximo dessa parcela deveria ser de ${money(maxP)} (você pode tentar parcelar em mais vezes sem juros, dar uma entrada maior ou aguardar quitar uma conta atual).</p></div>`;
  }
  const chkText = why.length ? `Sobre “${name}”: ${why.join('; ')}.` : `Sobre “${name}”: considerando o saldo atual e os lançamentos pendentes, o saldo segue positivo nos próximos ${H} meses.`;
  const checkHTML = ruleHTML
    ? `<div class="insight-list">${ins(cls==='ok'?'positive':cls==='warn'?'warning':'danger', cls==='ok'?'✅':cls==='warn'?'⚠️':'⛔', 'Saldo e limite do cartão', chkText)}</div>`
    : `<div class="verdict ${cls}"><h3>${title}</h3><p>${chkText}</p></div><div class="notice" style="margin-bottom:14px">Informe seu salário para aplicar a regra dos 30%.</div>`;
  let inv;
  if (!credit) inv = ins('','💵',`Pagamento à vista em ${shortDate(p)}`,`Sai direto do saldo: ${money(V)}.${p<=today?` Saldo hoje: ${money(getCurrentBalance())} → ${money(getCurrentBalance()-V)}.`:''}`);
  else if (!card) inv = ins('warning','💳','Nenhum cartão selecionado','Cadastre um cartão em Contas e cartões para ver o impacto na fatura e no limite. Estimei a 1ª parcela para 1 mês após a compra.');
  else {
    const inNext = dues.reduce((a,d,k)=>a+(d<=st.nextDueISO?part(k):0),0);
    inv = ins('','🧾',`Fatura de ${shortDate(st.nextDueISO)}`,`${money(st.dueNextDate)} → ${money(st.dueNextDate+inNext)}${inNext?'':' (a 1ª parcela cai nas faturas seguintes)'}`)
        + ins(after<0?'danger':'','💳','Limite disponível',`${money(st.available)} → ${money(Math.max(0,after))}${after<0?' (limite insuficiente)':''}`)
        + ins('','🔁',`${n}× de ${money(part(0))}`,`Primeira parcela em ${shortDate(dues[0])}${n>1?`, última em ${shortDate(dues[n-1])}`:''}.`);
  }
  const T = Number(db.settings.reserveTarget)||0, gap = T-(Number(db.settings.reserve)||0), sv = Number(db.settings.savingsGoal);
  const rate = sv>0 ? sv : Math.max(0, monthlyTotals(cur).net);
  let goal;
  if (!(T>0)) goal = ins('','🎯','Meta de reserva não definida','Defina sua meta e quanto quer economizar por mês em Metas para medir o efeito da compra.');
  else if (gap<=0) goal = ins('positive','✅','Meta de reserva já atingida','A compra não altera o prazo da meta de reserva.');
  else if (!(rate>0)) goal = ins('warning','🎯','Sem economia mensal prevista','Defina quanto quer economizar por mês em Metas para estimar o prazo.');
  else {
    const sim = f => { let s=0; for (let k=0;k<240;k++) { s += rate-(f[k]||0); if (s>=gap) return k+1; } return null; };
    const a = Math.ceil(gap/rate), c = sim(flow), fm = x => x==null?'mais de 20 anos':`${x} ${x===1?'mês':'meses'}`;
    goal = ins(c==null||c>a?'warning':'positive','🎯','Prazo da meta de reserva',`Sem a compra: ${fm(a)} · Com a compra: ${fm(c)}${c!=null&&c>a?` (adia ${c-a} ${c-a===1?'mês':'meses'})`:''}. Base: economia de ${money(rate)} por mês.`);
  }
  const trs = rows.map(r=>`<tr><td>${lbl(r.i)}</td><td class="tabular">${r.f?'−'+money(r.f):'—'}</td><td class="tabular${r.b<0?' neg':''}">${money(r.b)}</td><td class="tabular${r.w<0?' neg':''}">${money(r.w)}</td></tr>`).join('');
  out.innerHTML = `${ruleHTML}${checkHTML}
<div class="section-heading"><h2>Caixa nos próximos meses</h2></div><div class="table-scroll"><table class="sim-table"><thead><tr><th>Mês</th><th>Compra</th><th>Sem a compra</th><th>Com a compra</th></tr></thead><tbody>${trs}</tbody></table></div>
<div class="section-heading"><h2>Fatura e limite</h2></div><div class="insight-list">${inv}</div>
<div class="section-heading"><h2>Prazo da meta</h2></div><div class="insight-list">${goal}</div>
<p class="small-note">Projeção = saldo atual + lançamentos pendentes + fatura declarada dos cartões. Não considera renda ou gastos ainda não cadastrados.<br>Regra dos 30%: saldo livre final = 70% do salário − contas comprometidas − nova parcela (≥ 0 aprova). Contas comprometidas = despesas já lançadas no mês + fatura declarada dos cartões.</p>`;
  out.scrollIntoView?.({block:'start'});
}

/* ---------- PWA e notificações ---------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (ui.tab==='settings') render(); });
const notifOK = () => 'Notification' in window;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function mirrorAlerts(){
  if (!('caches' in window)) return;
  const list = MF.db.transactions.filter(t=>!isSettled(t)&&daysBetween(todayISO(),t.due)<=31).map(t=>({d:t.description,v:rawMoney(t.amount),due:t.due,r:Number(t.reminderDays??MF.db.settings.reminderDays??3),t:t.type}));
  caches.open('mf-data').then(c=>c.put('./alerts.json',new Response(JSON.stringify(list),{headers:{'Content-Type':'application/json'}}))).catch(()=>{});
}
async function showNotif(title, body, tag){
  try {
    const reg = await navigator.serviceWorker?.getRegistration(), opt = {body, icon:'icon-192.png', badge:'icon-192.png', tag, data:{url:'./'}};
    if (reg) await reg.showNotification(title, opt); else new Notification(title, opt);
  } catch (err) { console.warn('Notificação falhou', err); }
}
function checkDue(){
  if (!notifOK() || Notification.permission !== 'granted') return;
  const list = alerts(); if (!list.length) return;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem('mf-notified')||'{}'); } catch {}
  const today = todayISO(), fresh = list.filter(t => seen[t.id] !== today); if (!fresh.length) return;
  fresh.forEach(t => seen[t.id] = today);
  try { localStorage.setItem('mf-notified', JSON.stringify(seen)); } catch {}
  const f = fresh[0], over = fresh.filter(overdue).length;
  showNotif('Meu Financeiro', fresh.length===1 ? `${f.type==='expense'?'Pagar':'Receber'} ${f.description} · ${rawMoney(f.amount)} · ${statusObj(f).label}` : `${fresh.length} lembretes${over?` (${over} em atraso)`:''}: ${fresh.slice(0,3).map(t=>t.description).join(', ')}${fresh.length>3?'…':''}`, 'mf-due');
}
async function enableNotifs(){
  if (!notifOK()) return toast('Notificações indisponíveis aqui. No iPhone, instale o app na Tela de Início primeiro.', true);
  const p = await Notification.requestPermission();
  if (p !== 'granted') { render(); return toast('Notificações bloqueadas. Libere nas configurações do navegador.', true); }
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg?.periodicSync) await reg.periodicSync.register('mf-due',{minInterval:12*3600*1000}); } catch {}
  mirrorAlerts(); checkDue(); render(); toast('Notificações ativadas.');
}
function notifCard(){
  const perm = notifOK() ? Notification.permission : 'unsupported';
  const st = {granted:'✅ Ativadas',denied:'⛔ Bloqueadas no navegador',default:'Desativadas',unsupported:'Indisponível neste navegador'}[perm];
  const ios = /iphone|ipad/i.test(navigator.userAgent) && !standalone();
  return `<div class="settings-card" id="notif-card"><h3>🔔 Notificações no celular</h3><p>Avisos de contas a vencer e atrasadas, com a antecedência definida em cada lançamento. Status: <strong>${st}</strong>.</p><div class="button-stack">${perm==='granted'?'<button class="secondary-button" data-x="notif-test">Enviar teste</button>':perm==='default'?'<button class="primary-button" data-x="notif-enable">Ativar notificações</button>':''}${installEvt?'<button class="secondary-button" data-x="install-app">📲 Instalar aplicativo</button>':''}</div>${ios?'<div class="notice mt16">No iPhone, toque em <strong>Compartilhar › Adicionar à Tela de Início</strong> e abra o app por lá; só assim o iOS permite notificações.</div>':''}<p class="setting-info" style="margin-top:14px">Os avisos aparecem quando o app é aberto e, no Android com o app instalado, o navegador pode verificá-los em segundo plano. Para alerta garantido com o app fechado, use também o botão <strong>◷ Lembrete</strong> (calendário).</p></div>`;
}


/* ---------- Cupom fiscal (QR NFC-e / SAT) ---------- */
const UF_BY_CODE={'11':'RO','12':'AC','13':'AM','14':'RR','15':'PA','16':'AP','17':'TO','21':'MA','22':'PI','23':'CE','24':'RN','25':'PB','26':'PE','27':'AL','28':'SE','29':'BA','31':'MG','32':'ES','33':'RJ','35':'SP','41':'PR','42':'SC','43':'RS','50':'MS','51':'MT','52':'GO','53':'DF'};
function chaveValida(ch){
  if(!/^\d{44}$/.test(ch))return false;
  let soma=0,peso=2;
  for(let i=42;i>=0;i--){soma+=Number(ch[i])*peso;peso=peso===9?2:peso+1;}
  let dv=11-(soma%11);if(dv>=10)dv=0;
  return dv===Number(ch[43]);
}
function parseFiscalQR(text){
  const raw=String(text||'').trim();if(!raw)return null;
  let chave=null,amount=null,day=null,url=null;
  const moneyFrom=v=>{const n=Number(String(v).replace(',','.'));return n>0?Math.round(n*100):null;};
  try{
    const u=new URL(raw);url=raw;
    const p=u.searchParams.get('p'),chNFe=u.searchParams.get('chNFe');
    if(p){
      const parts=p.split('|');chave=parts[0];
      if(parts.length>=7){day=Number(parts[3])||null;amount=moneyFrom(parts[4]);} // NFC-e offline: valor no QR
    }else if(chNFe){
      chave=chNFe;amount=moneyFrom(u.searchParams.get('vNF')||'');
      const dh=u.searchParams.get('dhEmi');
      if(dh){const m=decodeURIComponent(dh).match(/(\d{4})-(\d{2})-(\d{2})/);if(m)day=Number(m[3]);}
    }
  }catch{}
  if(!chave&&raw.includes('|')){ // SAT (CF-e): chave|datahora|valor|cpf/cnpj|assinatura
    const parts=raw.split('|');
    if(/^\d{44}$/.test(parts[0])){chave=parts[0];amount=moneyFrom(parts[2]||'');
      const m=String(parts[1]||'').match(/^(\d{4})(\d{2})(\d{2})/);if(m)day=Number(m[3]);}
  }
  if(!chave){const m=raw.replace(/\D/g,'').match(/\d{44}/);if(m)chave=m[0];}
  if(!chave||!chaveValida(chave))return null;
  const uf=UF_BY_CODE[chave.slice(0,2)]||'',yy=2000+Number(chave.slice(2,4)),mm=Number(chave.slice(4,6));
  const cnpj=chave.slice(6,20),modelo=chave.slice(20,22),numero=Number(chave.slice(25,34));
  if(mm<1||mm>12||!['55','65','59'].includes(modelo))return null;
  const lastDay=new Date(yy,mm,0).getDate(),today=todayISO();
  const d=day&&day>=1&&day<=lastDay?day:(monthKey(today)===`${yy}-${pad(mm)}`?Number(today.slice(8,10)):1);
  const date=`${yy}-${pad(mm)}-${pad(Math.min(d,lastDay))}`;
  const tipo=modelo==='65'?'NFC-e':modelo==='59'?'Cupom SAT':'NF-e';
  return {chave,cnpj,uf,modelo,tipo,numero,date,amount,url,
    cnpjFmt:cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5')};
}
const qrDlg=document.createElement('dialog');
qrDlg.id='qr-dialog';qrDlg.className='entry-dialog';
qrDlg.innerHTML=`<form id="qr-form" novalidate><div class="sheet-grabber"></div>
<div class="sheet-header"><div><span class="eyebrow">CUPOM FISCAL</span><h2>Ler QR code</h2></div><button class="icon-button" type="button" data-x="qr-close" aria-label="Fechar">✕</button></div>
<div class="sheet-body">
<video id="qr-video" playsinline muted></video>
<div class="qr-status" id="qr-status" role="status" aria-live="polite">Aponte a câmera para o QR code do cupom. Eu leio a loja, a data e, quando o cupom traz, o valor.</div>
<div class="button-stack">
<button type="button" class="primary-button" data-x="qr-camera">📷 Abrir câmera</button>
<label class="secondary-button" style="text-align:center;cursor:pointer">🖼️ Ler de uma foto do cupom<input type="file" id="qr-photo" accept="image/*" class="hidden"></label>
</div>
<div class="field" style="margin-top:14px"><label for="qr-paste">Ou cole o link/chave do cupom</label>
<div class="nl-row" style="margin-top:0"><input id="qr-paste" placeholder="Link da SEFAZ ou chave de 44 números"><button type="button" class="secondary-button" data-x="qr-paste-go">Ler</button></div>
<small>Você também pode escanear com a câmera do celular, copiar o link e colar aqui.</small></div>
<div id="qr-result"></div>
</div></form>`;
document.body.appendChild(qrDlg);
let qrStream=null,qrLoop=null,qrData=null;
function qrStatus(m){const el=$('#qr-status');if(el)el.textContent=m;}
function stopCamera(){
  if(qrLoop)cancelAnimationFrame(qrLoop);qrLoop=null;
  qrStream?.getTracks().forEach(t=>t.stop());qrStream=null;
  const v=$('#qr-video');if(v){v.srcObject=null;v.style.display='none';}
}
qrDlg.addEventListener('close',stopCamera);
qrDlg.addEventListener('click',e=>{if(e.target===qrDlg)qrDlg.close();});
function loadJsQR(){
  if(window.jsQR)return Promise.resolve(window.jsQR);
  return new Promise((res,rej)=>{
    const sc=document.createElement('script');
    sc.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
    sc.onload=()=>res(window.jsQR);sc.onerror=()=>rej(new Error('cdn'));
    document.head.appendChild(sc);
  });
}
async function decodeImageData(imgData){
  if('BarcodeDetector' in window){
    try{
      const det=new BarcodeDetector({formats:['qr_code']});
      const codes=await det.detect(imgData);
      if(codes.length)return codes[0].rawValue;
    }catch{}
  }
  const jsQR=await loadJsQR();
  const r=jsQR(imgData.data,imgData.width,imgData.height,{inversionAttempts:'attemptBoth'});
  return r?r.data:null;
}
async function qrCamera(){
  if(!navigator.mediaDevices?.getUserMedia){qrStatus('Câmera indisponível neste navegador. Use uma foto do cupom ou cole o link/chave.');return;}
  try{
    qrStatus('Abrindo a câmera… permita o acesso se o navegador pedir.');
    qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    const v=$('#qr-video');v.srcObject=qrStream;v.style.display='block';await v.play();
    qrStatus('🎯 Aponte para o QR code do cupom e segure firme…');
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    let busy=false,last=0;
    const tick=async ts=>{
      if(!qrStream)return;
      qrLoop=requestAnimationFrame(tick);
      if(busy||ts-last<180||v.readyState<2)return;
      busy=true;last=ts;
      try{
        const scale=Math.min(1,1280/Math.max(v.videoWidth,1));
        canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale);
        ctx.drawImage(v,0,0,canvas.width,canvas.height);
        const text=await decodeImageData(ctx.getImageData(0,0,canvas.width,canvas.height));
        if(text){stopCamera();handleFiscalText(text);return;}
      }catch(e){stopCamera();qrStatus('Não consegui carregar o leitor de QR (precisa de internet na primeira vez). Cole o link/chave do cupom abaixo.');return;}
      busy=false;
    };
    qrLoop=requestAnimationFrame(tick);
  }catch(e){
    qrStatus(e&&e.name==='NotAllowedError'?'Permita o uso da câmera nas configurações do navegador e tente de novo.':'Não consegui abrir a câmera. Use uma foto do cupom ou cole o link/chave.');
  }
}
async function qrPhoto(file){
  if(!file)return;
  qrStatus('Lendo a foto do cupom…');
  try{
    const bmp=await createImageBitmap(file);
    const scale=Math.min(1,1600/Math.max(bmp.width,bmp.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(bmp.width*scale);canvas.height=Math.round(bmp.height*scale);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
    const text=await decodeImageData(ctx.getImageData(0,0,canvas.width,canvas.height));
    if(text)handleFiscalText(text);
    else qrStatus('Não encontrei um QR code nessa foto. Tente uma foto mais perto e sem reflexo, ou cole o link/chave.');
  }catch{qrStatus('Não consegui ler essa foto. Tente outra ou cole o link/chave do cupom.');}
}
async function enrichFiscal(d){
  // Nome da loja pelo CNPJ (consulta pública) e valor na página da SEFAZ, quando possível.
  if(typeof fetch!=='function')return d;
  const sig=ms=>{try{return AbortSignal.timeout(ms);}catch{return undefined;}};
  const jobs=[];
  jobs.push(fetch('https://brasilapi.com.br/api/cnpj/v1/'+d.cnpj,{signal:sig(6000)})
    .then(r=>r.ok?r.json():null)
    .then(j=>{if(j)d.store=(j.nome_fantasia||j.razao_social||'').trim();})
    .catch(()=>{}));
  if(!d.amount&&d.url){
    jobs.push(fetch(d.url,{signal:sig(7000)})
      .then(r=>r.ok?r.text():'')
      .then(html=>{
        const text=html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
        const m=text.match(/valor\s*(?:total|a pagar)[^0-9]{0,40}([\d.]+,\d{2})/i)||text.match(/vNF[^0-9]{0,20}([\d]+[.,]\d{2})/i);
        if(m){const v=parseMoney(m[1]);if(v>0){d.amount=v;d.amountFromSefaz=true;}}
      }).catch(()=>{}));
  }
  await Promise.all(jobs);
  return d;
}
async function handleFiscalText(text){
  const d=parseFiscalQR(text);
  if(!d){qrStatus('Esse QR não parece ser de cupom fiscal (NFC-e/SAT). Confira e tente de novo.');return;}
  qrData=d;
  qrStatus(`Cupom ${d.tipo} nº ${d.numero} (${d.uf}) lido. Buscando a loja${d.amount?'':' e o valor'}…`);
  await enrichFiscal(d);
  if(qrData!==d)return;
  renderFiscalPreview(d);
}
function renderFiscalPreview(d){
  const dup=MF.db.transactions.some(t=>(t.notes||'').includes(d.chave));
  const desc=d.store?titleCase(d.store):`Compra ${d.tipo} — ${d.cnpjFmt}`;
  qrStatus(dup?'⚠️ Este cupom já foi lançado antes. Confira para não duplicar.':
    d.amount?(d.amountFromSefaz?'Valor encontrado na consulta do cupom — confira e salve.':'Cupom lido com valor. Confira e salve.'):
    'Cupom lido. O QR não traz o valor nesta loja/estado e a consulta não respondeu — informe o valor total do cupom e salve.');
  $('#qr-result').innerHTML=`<div class="nl-preview"><strong>${safe(d.tipo)} nº ${d.numero} · ${safe(d.uf)} · CNPJ ${safe(d.cnpjFmt)}</strong>
  <div class="form-grid" style="margin-top:12px">
    <div class="field wide"><label for="qr-desc">Descrição</label><input id="qr-desc" maxlength="90" value="${safe(desc)}"></div>
    <div class="field"><label for="qr-amount">Valor total (R$) *</label><input id="qr-amount" inputmode="decimal" placeholder="0,00" value="${d.amount?moneyInput(d.amount):''}"></div>
    <div class="field"><label for="qr-date">Data da compra</label><input id="qr-date" type="date" value="${d.date}"></div>
    <div class="field"><label for="qr-category">Categoria</label><select id="qr-category">${['Alimentação','Compras','Transporte','Saúde','Moradia','Lazer','Outros'].map(c=>`<option ${c==='Alimentação'?'selected':''}>${c}</option>`).join('')}</select></div>
    <div class="field"><label for="qr-method">Como pagou</label><select id="qr-method">${['Pix','Cartão de crédito','Cartão de débito','Dinheiro','Não informada'].map(m=>`<option>${m}</option>`).join('')}</select></div>
  </div>
  <div class="tx-actions" style="margin-top:12px"><button type="submit" class="primary-button">✓ Salvar compra</button><button type="button" class="tertiary-button" data-x="qr-again">Ler outro cupom</button></div></div>`;
  if(!d.amount)setTimeout(()=>$('#qr-amount')?.focus(),60);
}
function titleCase(s){return String(s).toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()).slice(0,90);}
function saveFiscal(e){
  e.preventDefault();
  const d=qrData;if(!d)return;
  const amount=parseMoney($('#qr-amount').value),date=$('#qr-date').value;
  if(!(amount>0)||!isValidDate(date)){qrStatus('Informe o valor total do cupom e uma data válida para salvar.');return;}
  if(MF.db.transactions.some(t=>(t.notes||'').includes(d.chave))&&!confirm('Este cupom já foi lançado. Salvar mesmo assim (duplicado)?'))return;
  MF.db.transactions.push({id:uid(),type:'expense',description:$('#qr-desc').value.trim()||`Compra ${d.tipo}`,category:$('#qr-category').value,amount,due:date,status:'settled',paidAt:date,notes:`Cupom fiscal ${d.tipo} nº ${d.numero} · CNPJ ${d.cnpjFmt} · Chave: ${d.chave}${d.url?' · '+d.url:''}`,method:$('#qr-method').value,accountId:null,reminderDays:MF.db.settings.reminderDays??3,groupId:null,seriesType:null,installmentNumber:null,installmentsTotal:null,createdAt:new Date().toISOString()});
  if(saveData()){try{qrDlg.close();}catch{}qrData=null;render();toast(`Compra de ${rawMoney(amount)} registrada pelo cupom fiscal.`);}
}
function openQr(){
  qrData=null;$('#qr-result').innerHTML='';$('#qr-paste').value='';
  qrStatus('Aponte a câmera para o QR code do cupom. Eu leio a loja, a data e, quando o cupom traz, o valor.');
  if(qrDlg.showModal)qrDlg.showModal();else qrDlg.setAttribute('open','');
}

/* ---------- Integração com a tela ---------- */
function enhance(){
  const c = $('#content'); if (!c) return;
  if ((ui.tab==='home'||ui.tab==='transactions') && !$('#nl-form')) c.querySelector('.section-header')?.insertAdjacentHTML('afterend', nlCard());
  if (ui.tab==='home') {
    const a = c.querySelector('.hero-actions');
    if (a && !a.querySelector('[data-x="sim"]')) a.insertAdjacentHTML('beforeend','<button class="hero-btn" data-x="sim">🛒 Posso comprar?</button>');
    const ph = [...c.querySelectorAll('.panel-header')].find(x=>x.textContent.includes('Fluxo de caixa planejado'));
    if (ph) { const pp = ph.querySelector('p'); if (pp) pp.textContent = '2 meses anteriores, mês atual e 3 meses seguintes'; const pill = ph.querySelector('.soft-pill'); if (pill) pill.textContent = '−2m / +3m'; }
    c.querySelectorAll('.chart-group')[2]?.classList.add('current');
  }
  if (ui.tab==='settings' && !$('#notif-card')) c.querySelector('.settings-grid')?.insertAdjacentHTML('afterbegin', notifCard());
  mirrorAlerts();
}
new MutationObserver(enhance).observe($('#content'), {childList:true});
$('.topbar-right')?.insertAdjacentHTML('afterbegin', `<button class="icon-button" data-x="sim" aria-label="Posso comprar isso?" title="Posso comprar isso?">${svg(CALC)}</button>`);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-x]'); if (!b) return;
  const x = b.dataset.x;
  if (x==='sim') openSim();
  else if (x==='sim-close') dlg.close();
  else if (x==='nl-mic') nlMic();
  else if (x==='qr-open') openQr();
  else if (x==='qr-close') qrDlg.close();
  else if (x==='qr-camera') qrCamera();
  else if (x==='qr-paste-go') { const v=$('#qr-paste').value.trim(); if(v)handleFiscalText(v); else qrStatus('Cole o link da SEFAZ ou a chave de 44 números do cupom.'); }
  else if (x==='qr-again') { qrData=null; $('#qr-result').innerHTML=''; qrStatus('Pronto para ler outro cupom.'); }
  else if (x==='nl-save') nlSave();
  else if (x==='nl-review') nlReview();
  else if (x==='nl-cancel') { nlDraft = null; $('#nl-preview').innerHTML = ''; }
  else if (x==='notif-enable') enableNotifs();
  else if (x==='notif-test') showNotif('Meu Financeiro','Teste: as notificações estão funcionando 🎉','mf-test');
  else if (x==='install-app' && installEvt) { installEvt.prompt(); installEvt.userChoice.then(() => { installEvt = null; render(); }); }
});
document.addEventListener('submit', e => { if (e.target.id==='nl-form') nlParse(e); else if (e.target.id==='sim-form') runSim(e); else if (e.target.id==='qr-form') saveFiscal(e); });
document.addEventListener('change', e => { if (e.target.id==='sim-mode') simToggle(); else if (e.target.id==='qr-photo') qrPhoto(e.target.files[0]); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDue(); });
window.MF_EXTRAS = {parseNL,parseFiscalQR,handleFiscalText};
enhance(); checkDue();
})();
