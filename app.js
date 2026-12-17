const $=s=>document.querySelector(s), app=$('#app'), nav=$('#nav');
const local=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
const today=()=>local().slice(0,10), br=k=>k.split('-').reverse().slice(0,2).join('/');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let multi=null,db,view='home',sel=today(),month=today().slice(0,7),period=30;
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function save(){try{localStorage.setItem('mc',JSON.stringify(db))}catch(e){alert('Não foi possível salvar. Faça um backup.')}}
async function decrypt(s,pin){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:un(s.salt),iterations:600000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(s.iv)},k,un(s.c))))}
async function read(text){let s=JSON.parse(text);
  if(s&&s.c){const pin=prompt('Digite a senha antiga (só desta vez):');if(pin===null)throw 0;s=await decrypt(s,pin)}
  if(s&&!s.days)throw 0;return s}
async function start(){const raw=localStorage.getItem('mc');
  try{db=(raw&&await read(raw))||{cfg:null,days:{}}}
  catch{app.innerHTML='<h1>Meu Ciclo</h1><section><p>Não foi possível abrir os dados salvos.</p><button class="p" id="retry">Tentar de novo</button></section>';$('#retry').onclick=start;return}
  if(raw)await save();view=db.cfg?'home':'cfg';render()}
const bleeding=d=>d&&['leve','moderado','intenso'].includes(d.bleed);
function home(){const c=db.cfg,t=today(),s=status(db.days,c,local()),n=pillNo(t,c),start=add(t,1-n);
  const msg=s.level==='risk'?[`Use preservativo até pelo menos ${br(s.risk.until)}`,`Motivo: ${s.risk.why}. A proteção pode estar reduzida. Se houve relação sem preservativo nos últimos dias, procure hoje um médico ou farmacêutico sobre contracepção de emergência.`]
   :s.level==='unknown'?['Não é possível avaliar a proteção',s.unknown?`${s.unknown} dia(s) sem registro. Toque na cartela e complete.`:'Há menos de 7 dias de uso. Confira as orientações de início na bula.']
   :['Sem falhas registradas','Isso depende de os registros estarem corretos. Nenhum método é 100% eficaz.'];
  const last=Object.keys(db.days).filter(k=>k<=t&&(bleeding(db.days[k])||db.days[k].bleed==='escape')).sort().pop();
  let next=add(start,24);if(n>24)next=add(start,52);
  const recent=Object.keys(db.days).sort().reverse(),sy=recent.find(k=>db.days[k].sym?.length),sx=recent.find(k=>db.days[k].sex);
  return `<h1>Comprimido ${n} de 28</h1><section class="${s.level==='risk'?'risk':''}"><h2>${msg[0]}</h2><small>${msg[1]}</small></section>
  <div class="blister g">${[...Array(28)].map((_,i)=>{const k=add(start,i),p=db.days[k]?.pill;return `<button data-d="${k}" class="${i>23?'pl ':''}${p||''}${k===t?' now':''}" aria-label="Comprimido ${i+1}, ${br(k)}">${i+1}</button>`}).join('')}</div>
  <button class="p" id="take">${db.days[t]?.pill==='ok'?'Tomado hoje ✓':'Tomei agora (horário: '+c.time+')'}</button><button class="p" data-d="${t}">Registrar o dia</button>
  <section><p>Último sangramento: ${last?(num(t)-num(last))+' dia(s) atrás':'sem registro'}</p><p>Possível sangramento: ${br(next)} a ${br(add(next,5))}<br><small>Confiança baixa. Com a Slinda, pode vir fora dessa janela ou não vir.</small></p>
  <p>Sintomas: ${sy?br(sy)+', '+esc(db.days[sy].sym.join(', ')):'nenhum'}</p><p>Última relação: ${sx?br(sx):'nenhuma'}</p></section>
  <section><h2>Ovulação</h2><small>A Slinda age principalmente inibindo a ovulação. Janela fértil de calendário não se aplica, mesmo após uma falha não dá para saber o dia. Não use o app como método contraceptivo.</small></section>`}
function cal(){const first=month+'-01',pad=new Date(first+'T12:00').getDay(),len=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
  return `<h1>Calendário</h1><input type="month" id="month" value="${month}"><section class="g">${'DSTQQSS'.split('').map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat(pad)}${[...Array(len)].map((_,i)=>{const k=add(first,i),d=db.days[k];return `<button data-d="${k}" class="${multi?.has(k)?'sel ':''}${bleeding(d)?'bl':d?.bleed==='escape'?'sp':pillNo(k,db.cfg)>24?'pl':''}">${i+1}${d?.sex?'♥':''}${d?.pill==='ok'?'✓':''}</button>`}).join('')}</section>
  <button class="p" id="multi">${multi?'Cancelar seleção':'Selecionar vários dias'}</button>
  ${multi?`<section><p>${multi.size} dia(s) selecionado(s)</p><button class="p" id="mpill">Marcar pílula tomada</button><small>Só para dias tomados sem atraso importante. Atrasos e esquecimentos: registre no próprio dia.</small>${sel_('mint','Fluxo',['leve','moderado','intenso'],'moderado')}<button class="p" id="mbleed">Marcar menstruação</button></section>`:''}
  <small>✓: pílula tomada. Vinho: menstruação ou sangramento. Contorno: escape. Lilás: placebo. ♥: relação.</small>`}
const opt=(a,v)=>a.map(x=>`<option${x===v?' selected':''}>${x}</option>`).join('');
const sel_=(id,l,a,v)=>`<label>${l}<select id="${id}">${opt(a,v)}</select></label>`;
const chk=(id,l,v)=>`<label class="c"><input type="checkbox" id="${id}"${v?' checked':''}>${l}</label>`;
const SYM=['Cólicas','Dor abdominal','Dor lombar','Dor de cabeça','Enxaqueca','Seios sensíveis','Inchaço','Retenção','Acne','Náusea','Cansaço','Sono excessivo','Insônia','Apetite alterado','Libido alta','Libido baixa','Irritabilidade','Ansiedade','Tristeza','Humor alterado','Intestino alterado','Coceira','Ardência','Irritação','Dor íntima'];
function day(){const d=db.days[sel]||{},x=d.sex||{};
  return `<h1>${br(sel)}</h1><input type="date" id="date" value="${sel}" max="${today()}">
  <section><h2>Pílula</h2><select id="pill"><option value="">Sem registro</option><option value="ok"${d.pill==='ok'?' selected':''}>Tomada</option><option value="miss"${d.pill==='miss'?' selected':''}>Esquecida</option></select>
  <label>Quando tomou<input type="datetime-local" id="at" value="${d.at||sel+'T'+db.cfg.time}"></label>${chk('vom','Vômito ou diarreia grave até 4 h depois',d.vom)}${chk('redose','Tomei outro comprimido ativo em até 12 h',d.redose)}${chk('med','Usei remédio que interfere (ex.: rifampicina, carbamazepina, erva-de-são-joão, carvão ativado)',d.med)}</section>
  <section><h2>Sangramento e corrimento</h2>${sel_('bleed','Sangramento',['não anotado','nenhum','escape','leve','moderado','intenso'],d.bleed)}
  ${sel_('disch','Corrimento',['não anotado','ausente','transparente','branco','branco cremoso','aquoso','elástico','amarelado','esverdeado','acinzentado','rosado','marrom','com sangue'],d.disch)}
  ${sel_('qty','Quantidade',['pouca','moderada','intensa'],d.qty)}${sel_('cons','Consistência',['fina','cremosa','espessa','grumosa'],d.cons)}${sel_('odor','Odor',['normal','diferente','forte'],d.odor)}
  <small>Corrimento não confirma ovulação nem infertilidade. Cor ou odor incomum, coceira, ardência ou dor pedem avaliação médica.</small></section>
  <section><h2>Sintomas</h2>${SYM.map((s,i)=>chk('s'+i,s,d.sym?.includes(s))).join('')}<label>Outro<input id="other" value="${esc(d.other)}"></label>${sel_('int','Intensidade geral',['leve','moderada','forte'],d.int)}</section>
  <section><h2>Relação</h2>${chk('had','Houve relação',d.sex)}<label>Horário<input type="time" id="stime" value="${x.time||''}"></label>${sel_('condom','Preservativo',['com','sem','rompeu ou falhou'],x.condom)}${sel_('ej','Ejaculação',['não informar','interna','externa','interrompida'],x.ej)}${chk('outro','Outro método contraceptivo',x.outro)}${chk('ec','Usei contracepção de emergência',x.ec)}</section>
  <section><label>Observações<textarea id="note">${esc(d.note)}</textarea></label><button class="p" id="save">Salvar registro</button></section>`}
function rep(){const from=add(today(),1-period),ks=Object.keys(db.days).filter(k=>k>=from&&k<=today()).sort(),D=ks.map(k=>db.days[k]);
  const count=f=>D.filter(f).length,eps=ks.filter(k=>bleeding(db.days[k])&&!bleeding(db.days[add(k,-1)])).length,bd=count(bleeding);
  const tally=a=>Object.entries(a.reduce((o,v)=>(o[v]=(o[v]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]);
  const bars=a=>a.map(([n,v])=>`<p>${esc(n)}: ${v}<div class="bar" style="width:${v/a[0][1]*100}%"></div></p>`).join('')||'<small>Sem registros.</small>';
  const block=(t,h)=>`<section><h2>${t}</h2>${h}</section>`;
  return `<h1>Relatórios</h1><select id="period">${[[30,'Mês'],[90,'Trimestre'],[365,'Ano']].map(([v,l])=>`<option value="${v}"${v===period?' selected':''}>${l}</option>`).join('')}</select>
  ${block('Sangramentos',`<p>${eps} episódio(s), média de ${eps?(bd/eps).toFixed(1):0} dia(s). Escapes: ${count(d=>d.bleed==='escape')} dia(s).</p>`)}
  ${block('Slinda',`<p>Tomadas: ${count(d=>d.pill==='ok')}. Esquecidas: ${count(d=>d.pill==='miss')}. Com atraso acima de 1 h: ${ks.filter(k=>{const d=db.days[k];return d.pill==='ok'&&d.at&&new Date(d.at)-new Date(k+'T'+db.cfg.time)>36e5}).length}.</p>`)}
  ${block('Sintomas',bars(tally(D.flatMap(d=>d.sym||[]))))}${block('Sintomas em dias de sangramento',bars(tally(D.filter(bleeding).flatMap(d=>d.sym||[]))))}
  ${block('Corrimento',bars(tally(D.map(d=>d.disch).filter(v=>v&&v!=='não anotado'))))}<button class="p" id="pdf">Salvar em PDF</button>`}
function cfg(){const c=db.cfg||{pack:today(),first:today(),time:'21:00',how:'outro'};
  return `<h1>Ajustes</h1><section><label>Primeiro dia da cartela atual<input type="date" id="pack" value="${c.pack}"></label><label>Primeiro dia de uso da Slinda<input type="date" id="first" value="${c.first}"></label><label>Horário habitual<input type="time" id="time" value="${c.time}"></label>
  <label>Como começou<select id="how"><option value="outro">Outra situação ou não sei</option><option value="menses"${c.how==='menses'?' selected':''}>No 1º dia da menstruação</option></select></label><button class="p" id="scfg">Salvar ajustes</button></section>
  <section><h2>Lembrete</h2><small>Este app não envia notificações. Crie um alarme diário no app Relógio, com um nome discreto.</small></section>
  <section><button id="exp">Fazer backup</button><small>O backup não tem senha. Guarde em local seguro.</small><label>Restaurar backup<input type="file" id="imp"></label><button class="p" id="wipe">Apagar todos os dados</button></section>`}
function render(){nav.hidden=!db.cfg;app.innerHTML={home,cal,day,rep,cfg}[view]();
  nav.innerHTML=[['home','Início'],['cal','Calendário'],['day','Registrar'],['rep','Relatórios'],['cfg','Ajustes']].map(([v,l])=>`<button data-v="${v}" class="${v===view?'on':''}">${l}</button>`).join('');
  const on=(id,ev,f)=>$(id)&&($(id)[ev]=f), v=id=>$('#'+id).value, ck=id=>$('#'+id).checked;
  on('#multi','onclick',()=>{multi=multi?null:new Set();render()});
  const bulk=async f=>{if(!multi.size)return alert('Toque nos dias primeiro.');multi.forEach(k=>db.days[k]=f(db.days[k]||{}));await save();multi=null;render()};
  on('#mpill','onclick',()=>{if(multi.size&&!confirm('Confirmar que tomou a pílula nesses dias, sem atraso importante?'))return;bulk(d=>d.pill?d:{...d,pill:'ok',at:''})});
  on('#mbleed','onclick',()=>{const b=v('mint');bulk(d=>({...d,bleed:b}))});
  on('#take','onclick',async()=>{const t=today();db.days[t]={...db.days[t],pill:'ok',at:db.days[t]?.at||local()};await save();render()});
  on('#month','onchange',e=>{month=e.target.value||month;render()});
  on('#date','onchange',e=>{sel=e.target.value||sel;render()});
  on('#period','onchange',e=>{period=+e.target.value;render()});
  on('#save','onclick',async()=>{const had=ck('had');
    db.days[sel]={pill:v('pill'),at:v('pill')==='ok'?v('at'):'',vom:ck('vom'),redose:ck('redose'),med:ck('med'),bleed:v('bleed'),disch:v('disch'),qty:v('qty'),cons:v('cons'),odor:v('odor'),int:v('int'),other:v('other'),note:v('note'),
      sym:[...SYM.filter((_,i)=>ck('s'+i)),...(v('other')?[v('other')]:[])],sex:had?{time:v('stime'),condom:v('condom'),ej:v('ej'),outro:ck('outro'),ec:ck('ec')}:null};
    await save();
    if(had&&v('condom')!=='com'&&sexAlert(sel,db.days,db.cfg))alert('Relação sem proteção perto de uma possível falha. Procure um médico ou farmacêutico o quanto antes sobre contracepção de emergência. Considere um teste de gravidez 3 semanas depois.');
    view='home';render()});
  on('#scfg','onclick',async()=>{db.cfg={pack:v('pack'),first:v('first'),time:v('time'),how:v('how')};if(Object.values(db.cfg).some(x=>!x))return alert('Preencha tudo.');await save();view='home';render()});
  on('#pdf','onclick',()=>{if(confirm('O PDF terá dados íntimos e não será criptografado. Continuar?'))print()});
  on('#exp','onclick',()=>{const f=new File([localStorage.getItem('mc')],'backup.txt',{type:'text/plain'});
    if(navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}});
  on('#imp','onchange',async e=>{try{const n=await read(await e.target.files[0].text());if(!confirm('Substituir os dados atuais pelo backup?'))return;db=n;await save();start()}catch{alert('Backup inválido ou senha incorreta.')}});
  on('#wipe','onclick',()=>{if(confirm('Apagar tudo definitivamente?')){localStorage.removeItem('mc');start()}});}
document.onclick=e=>{const b=e.target.closest('[data-v],[data-d]');if(!b||!db)return;if(b.dataset.d){if(b.dataset.d>today())return;if(view==='cal'&&multi){const k=b.dataset.d;multi.has(k)?multi.delete(k):multi.add(k);return render()}sel=b.dataset.d;view='day'}else{view=b.dataset.v;multi=null}render();scrollTo(0,0)};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
start();
