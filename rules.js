// Regras da Slinda (24 ativos + 4 placebos). Conservadoras: na dúvida, não afirmam proteção.
const DAY=864e5, num=k=>Date.parse(k+'T00:00:00Z')/DAY;
const add=(k,n)=>new Date((num(k)+n)*DAY).toISOString().slice(0,10);
const pillNo=(k,cfg)=>(((num(k)-num(cfg.pack))%28)+28)%28+1;
const delayH=(k,d,cfg)=>(new Date(d.at)-new Date(k+'T'+cfg.time))/36e5;
function failures(days,cfg){
  const out=[];
  if(cfg.how==='outro') out.push({date:cfg.first,until:add(cfg.first,7),why:'início da Slinda'});
  for(const [k,d] of Object.entries(days)){
    if(d.med) out.push({date:k,until:add(k,28),why:'remédio que pode interferir'});
    if(pillNo(k,cfg)>24) continue;
    if(d.pill==='miss') out.push({date:k,until:add(k,8),why:'comprimido esquecido'});
    else if(d.pill==='ok'&&d.at&&delayH(k,d,cfg)>=24) out.push({date:k,until:add(d.at.slice(0,10),7),why:'atraso de 24 h ou mais'});
    if(d.vom&&!d.redose) out.push({date:k,until:add(k,8),why:'vômito ou diarreia'});
  }
  return out;
}
function status(days,cfg,now){ // now = 'AAAA-MM-DDTHH:MM'
  const today=now.slice(0,10);
  const risk=failures(days,cfg).filter(f=>f.date<=today&&today<=f.until).sort((a,b)=>b.until.localeCompare(a.until))[0];
  if(risk) return {level:'risk',risk};
  let unknown=0;
  for(let i=0;i<=8;i++){
    const k=add(today,-i);
    if(k<cfg.first||pillNo(k,cfg)>24||days[k]?.pill) continue;
    if(new Date(now)-new Date(k+'T'+cfg.time)>=DAY) unknown++;
  }
  return {level:unknown||num(today)-num(cfg.first)<7?'unknown':'ok',unknown};
}
// Relação sem proteção em janela de falha, ou nos 7 dias antes dela
const sexAlert=(k,days,cfg)=>failures(days,cfg).some(f=>k>=add(f.date,-7)&&k<=f.until);
if(typeof module!=='undefined') module.exports={add,num,pillNo,failures,status,sexAlert};
