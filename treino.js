/* Treino da bananeira, passo a passo: desenhos do corpo (SVG articulado) + sequência com cronômetro.
   Uso: TREINO.abrir(elemento,{mes,feito,concluir,sair}) e TREINO.lista(mes) */
(function(){
const L={tor:56,ua:29,fa:27,th:42,sh:41},C={papel:'#f1e3c8',tinta:'#38231a',pele:'#b8704a',pele2:'#93553a',blusa:'#e0782e',calca:'#24365f',calca2:'#18264a',cab:'#38231a',chao:'#c7a878',seta:'#c4501c'};
const f=n=>n.toFixed(1),dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
/* articulação do meio (cotovelo/joelho) a partir das pontas; devolve também a ponta corrigida se passar do alcance */
function junta(a,b,l1,l2,lado){let d=dist(a,b)||.01;const mx=l1+l2-.3;if(d>mx){b=lerp(a,b,mx/d);d=mx}const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;return[[a[0]+ux*x-uy*h*lado,a[1]+uy*x+ux*h*lado],b]}
/* membro afilado entre dois pontos */
function memb(a,b,r1,r2){const d=dist(a,b)||.01,nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;return`M${f(a[0]+nx*r1)},${f(a[1]+ny*r1)}L${f(b[0]+nx*r2)},${f(b[1]+ny*r2)}A${r2},${r2} 0 0 0 ${f(b[0]-nx*r2)},${f(b[1]-ny*r2)}L${f(a[0]-nx*r1)},${f(a[1]-ny*r1)}A${r1},${r1} 0 0 0 ${f(a[0]+nx*r1)},${f(a[1]+ny*r1)}Z`}
const mv=(p,x,y)=>[p[0]+x,p[1]+y];
/* pose: m=mão, o=ombro, q=quadril, p=pé perto, p2=pé longe, d/d2=ponta do pé (relativa), md=direção da mão, cab=ângulo da cabeça, j/c=lado do joelho/cotovelo */
function corpo(P){const q=lerp(P.o,P.q,L.tor/(dist(P.o,P.q)||1)),j=P.j||1,c=P.c||1,m2=P.m2||mv(P.m,7,-1);
  const perna=(pe,dd,ox,j)=>{const h=mv(q,ox,0),[k,a]=junta(h,pe,L.th,L.sh,j);return{h,k,a,t:mv(a,dd[0],dd[1])}},braco=(m,ox,md,c)=>{const s=mv(P.o,ox,0),[e,w]=junta(s,m,L.ua,L.fa,c);return{s,e,w,t:mv(w,md[0],md[1])}};
  const p1=perna(P.p,P.d,0,j),p2=perna(P.p2||mv(P.p,6,-1),P.d2||P.d,4,P.j2||j),b1=braco(P.m,0,P.md,c),b2=braco(m2,4,P.md2||P.md,P.c2||c);
  const g=(cor,l)=>[cor,l.join('')];const pernaS=(p,a,b)=>[g(b,[memb(p.a,p.t,5,3.6)]),g(a,[memb(p.k,p.a,8,5),memb(p.h,p.k,12,8.2)])],bracoS=(b,cor)=>[g(cor,[memb(b.w,b.t,3.8,2.8),memb(b.e,b.w,5.2,3.8),memb(b.s,b.e,6.6,5.2)])];
  const cint=lerp(P.o,q,.62),ang=P.cab*Math.PI/180,up=[Math.sin(ang),-Math.cos(ang)],cb=mv(P.o,up[0]*21,up[1]*21);
  const pes=(L)=>{const a=L.map(x=>x[1]).join('');return`<path d="${a}" fill="${C.tinta}" stroke="${C.tinta}" stroke-width="3.2" stroke-linejoin="round"/>`+L.map(x=>`<path d="${x[1]}" fill="${x[0]}"/>`).join('')};
  const cabeca=`<path d="${memb(P.o,mv(P.o,up[0]*14,up[1]*14),5.5,5)}" fill="${C.pele}" stroke="${C.tinta}" stroke-width="1.6"/><g transform="translate(${f(cb[0])},${f(cb[1])}) rotate(${f(P.cab)})${P.hf?' scale(-1,1)':''}"><circle cx="9.5" cy="-9.5" r="5.6" fill="${C.cab}"/><ellipse rx="10" ry="11.5" fill="${C.pele}" stroke="${C.tinta}" stroke-width="1.6"/><path d="M-8.6,-6.5C-6,-13.5 6,-14.5 9.8,-6C12,0 10,8 5.5,9.8C6,4 4,-2 1.5,-4.5C-2,-3.8 -6,-4.4 -8.6,-6.5Z" fill="${C.cab}"/><path d="M-6.8,1.2q1.6,1.2 3.2,.2" fill="none" stroke="${C.tinta}" stroke-width="1.2" stroke-linecap="round"/></g>`;
  const tronco=pes([[C.calca,memb(cint,q,10,12.4)],[C.blusa,memb(P.o,cint,10.5,9.6)]]);
  return pes(bracoS(b2,C.pele2))+pes(pernaS(p2,C.calca2,C.pele2))+cabeca+pes(pernaS(p1,C.calca,C.pele))+tronco+`<path d="${memb(q,p1.k,11.6,8)}" fill="${C.calca}"/>`+pes(bracoS(b1,C.pele))+`<path d="${memb(b1.s,lerp(b1.s,b1.e,.45),7,6.2)}" fill="${C.blusa}"/>`}
const mix=(A,B,t)=>{const r={};for(const k in A)r[k]=Array.isArray(A[k])&&B[k]?lerp(A[k],B[k],t):typeof A[k]==='number'&&!/^([jc]2?|hf)$/.test(k)?A[k]+(B[k]-A[k])*t:A[k];return r};
/* ---- poses ---- */
const M=[95,190],mE=[-11,1];
const PRA={m:[80,190],o:[81,135],q:[134,152],p:[213,179],d:[-5,12],md:mE,cab:-78};
const CAC={m:[60,190],o:[95,147],q:[130,103],p:[172,174],d:[-11,14],md:mE,cab:-150,j:1};
const FA={m:[72,64],o:[126,60],q:[145,112],p:[173,184],d:[-14,5],md:[1,-10],cab:-14,c:-1},FB={...FA,o:[95,74],q:[127,120],cab:-32};
const Q4={m:M,o:[97,135],q:[152,143],p:[194,184],d:[13,3],md:mE,cab:-72},Q4f={...Q4,o:[78,137],q:[133,144]};
const Q4t={...Q4,md:[11,1]},Q4tb={...Q4t,o:[116,139],q:[171,147]};
const SEN={m:[101,120],m2:[99,112],o:[146,112],q:[150,162],p:[153.2,183.5],p2:[157.5,183],d:[14,5],md:[-10,-4],cab:-4,j:1,c:-1};
const DES={...SEN,m:[125,160],m2:[130,158],md:[-10,5],cab:-10};
const W=233,S0={m:M,o:[97,135],q:[150,153],p:[230,178],p2:[231,178],d:[-3,13],d2:[-3,13],md:mE,cab:-80};
const S1={...S0,o:[104,137],q:[158,141],p:[W,136],d:[8,10],cab:-88},S2={...S1,o:[114,138],q:[165,114],p2:[W,101],d2:[8,11],cab:-105};
const S3={...S2,o:[125,144],q:[170,110],p:[W,66],d:[8,12],cab:-122},S4={...S3,o:[134,151],q:[174,111],p:[W,54],p2:[W,54],cab:-133};
const S2a={...S1,o:[99,135],q:[153,121],p2:[W,103],d2:[8,11],cab:-98},S2f={...S2a,p:[W,103],p2:[W,103],d:[8,11]};
const BAN={m:[150,190],o:[150,134],q:[153,78],p:[152,-9],p2:[155,-9],d:[1,-13],d2:[1,-13],md:mE,cab:-166};
const seta=(x1,y1,x2,y2)=>{const a=Math.atan2(y2-y1,x2-x1),k=(s)=>`${f(x2-8*Math.cos(a+s))},${f(y2-8*Math.sin(a+s))}`;return`<path d="M${x1},${y1}L${x2},${y2}M${k(.55)}L${x2},${y2}L${k(-.55)}" fill="none" stroke="${C.seta}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`};
const linha=(a,b)=>`<path d="M${a}L${b}" stroke="${C.seta}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>`;
/* cena: quadros da animação [pose, segundos até a próxima, pausa], parede, marcas */
const CENA={
 circ:{q:[[SEN,.1,0]],gira:1,alt:'Sentada nos calcanhares, braços à frente, girando os punhos'},
 bal:{q:[[Q4,1.4,.3],[Q4f,1.4,.3]],m:seta(118,92,84,92),alt:'De quatro, levando os ombros à frente das mãos e voltando'},
 inv:{q:[[Q4t,1.5,.3],[Q4tb,1.5,.6]],m:seta(112,92,146,92),alt:'De quatro, dedos virados para os joelhos, levando o corpo para trás'},
 pra:{q:[[PRA,1,1]],m:linha('84,112','222,154')+seta(57,150,57,176),alt:'Prancha alta, corpo em linha reta dos ombros aos calcanhares'},
 fle:{q:[[FA,1.6,.3],[FB,1.3,.4]],par:[0,62],m:seta(214,66,184,66),alt:'Em pé, mãos na parede, dobrando os cotovelos e empurrando de volta'},
 cac:{q:[[CAC,1,1]],m:seta(136,82,146,54)+seta(38,150,38,176),alt:'Cachorro olhando pra baixo, corpo em V invertido, quadril no alto'},
 sub1:{q:[[S0,.9,.5],[S1,.8,.1],[S2f,.9,1.4],[S2a,.8,.1]],par:[243,57],m:seta(210,72,210,44),alt:'Da prancha, pés subindo na parede até a altura do quadril'},
 sub2:{q:[[S0,.8,.4],[S1,.7,.1],[S2,.7,.1],[S3,.7,.1],[S4,.8,1.6],[S3,.7,.1],[S2,.7,.1],[S1,.8,.1]],par:[243,57],m:seta(204,56,204,28),alt:'Da prancha, pés subindo na parede até o corpo ficar inclinado em linha reta'},
 des:{q:[[DES,1.8,.2],[{...DES,o:[146,110],cab:-7},1.8,.2]],alt:'Descanso sentada nos calcanhares'},
 fim:{q:[[BAN,1,1]],vb:'0 -38 300 246',alt:'A bananeira pronta: corpo em linha reta sobre as mãos'}};
const cena=(P,c)=>{const y=195;return`<rect x="0" y="-40" width="300" height="250" fill="${C.papel}"/>${c.par?`<rect x="${c.par[0]}" y="-40" width="${c.par[1]}" height="${y+40}" fill="#ddc69c"/><path d="M${c.par[0]||c.par[1]},-40V${y}" stroke="${C.tinta}" stroke-width="2"/>`:''}<rect x="0" y="${y}" width="300" height="20" fill="${C.chao}"/><path d="M0,${y}Q80,${y-1.2} 160,${y}T300,${y}" fill="none" stroke="${C.tinta}" stroke-width="2"/>${corpo(P)}${c.m||''}`};
function poseEm(c,t){if(c.gira){const a=t*4,P={...c.q[0][0]};P.md=[-9+3*Math.cos(a),-1+7*Math.sin(a)];return P}const tot=c.q.reduce((s,x)=>s+x[1]+x[2],0);t%=tot;for(let i=0;i<c.q.length;i++){const[P,mov,pau]=c.q[i];if(t<pau)return P;t-=pau;if(t<mov){const u=t/mov;return mix(P,c.q[(i+1)%c.q.length][0],u*u*(3-2*u))}t-=mov}return c.q[0][0]}

/* ---- treino do mês: a fase Base cresce de janeiro a março ---- */
const CARGA={1:{pra:20,fle:5,cac:20,sub:3,seg:0},2:{pra:30,fle:7,cac:30,sub:3,seg:10},3:{pra:40,fle:8,cac:40,sub:2,seg:20}},NM=['','janeiro','fevereiro','março'];
const carga=mes=>CARGA[Math.min(3,Math.max(1,mes))];
function exerc(mes){const c=carga(mes);return[
 {k:'pra',n:'Prancha',seg:c.pra,como:['Mãos embaixo dos ombros, dedos bem abertos.','Empurre o chão até as costas ficarem largas entre as escápulas.','Aperte barriga e bumbum: do ombro ao calcanhar é uma linha só.'],erro:'Quadril caindo ou subindo. Se cair, encerre a série ali.',facil:'Apoie os joelhos no chão e mantenha a linha do ombro ao joelho.'},
 {k:'fle',n:'Flexão na parede',rep:c.fle,como:['Mãos na parede na altura do peito, pés um passo atrás.','Desça em 3 segundos, com os cotovelos apontando pra baixo.','Empurre até esticar todo o braço, sem dobrar o quadril.'],erro:'Cotovelos abertos pros lados. Deixe perto do corpo.',facil:'Chegue os pés mais perto da parede. Se estiver fácil, use uma mesa firme.'},
 {k:'cac',n:'Cachorro olhando pra baixo',seg:c.cac,como:['Da posição de quatro, suba o quadril pro teto.','Braço esticado e ombro empurrando o chão pra longe.','Cabeça solta entre os braços, olhando pros pés.'],erro:'Jogar o peso só nos punhos. Empurre com a palma e os dedos.',facil:'Dobre bem os joelhos e deixe os calcanhares altos.'},
 {k:mes<2?'sub1':'sub2',n:'Subida na parede',rep:c.sub,como:mes<2?['Comece em prancha, com os pés encostados na parede.','Suba um pé de cada vez, até mais ou menos a altura do quadril.','Respire 1 vez lá em cima e desça andando, um pé de cada vez.']:['Comece em prancha, com os pés encostados na parede.','Suba um pé de cada vez até o corpo ficar inclinado e reto.','Segure '+c.seg+' s lá em cima e desça andando, sem pular.'],erro:'Prender a respiração ou deixar a lombar afundar. Barriga firme.',facil:'Suba só um palmo. Pare antes de cansar: você ainda precisa descer.'}]}
const AQ=[{k:'circ',n:'Girar os punhos',seg:40,como:['Sentada nos calcanhares ou em pé, braços à frente.','Faça círculos lentos e grandes, 20 s pra cada lado.']},
 {k:'bal',n:'Balanço pra frente',seg:40,como:['De quatro, mãos embaixo dos ombros.','Leve os ombros um pouco à frente das mãos e volte, devagar.']},
 {k:'inv',n:'Punho ao contrário',seg:40,como:['De quatro, vire os dedos pros joelhos.','Leve o quadril pra trás até sentir alongar de leve. Sem dor.']}];
const VOLTAS=3,qtd=e=>e.seg?e.seg+' s':e.rep+'×';
function passos(mes){const E=exerc(mes),R=AQ.map((a,i)=>({...a,et:'Aquecimento',pos:(i+1)+' de '+AQ.length,b:0}));for(let v=1;v<=VOLTAS;v++){E.forEach((e,i)=>R.push({...e,et:'Rodada '+v+' de '+VOLTAS,pos:(i+1)+' de '+E.length,b:v}));if(v<VOLTAS)R.push({k:'des',n:'Descanso',seg:60,et:'Rodada '+v+' de '+VOLTAS,pos:'pausa',b:v,como:['Solte os punhos e respire pelo nariz.','Próxima: rodada '+(v+1)+', começando pela prancha.']})}R.push({fim:1,k:'fim',n:'Treino completo',b:VOLTAS+1});return R}
const lista=mes=>['Aquecer os punhos por 2 min',...exerc(mes).map(e=>(e.seg?e.seg+' s de ':e.rep+' × ')+e.n.toLowerCase()+(e.k==='sub2'?', segurando '+carga(mes).seg+' s':''))];

let T=null;
function para(){if(!T)return;clearInterval(T.iv);cancelAnimationFrame(T.raf);T.iv=0;try{T.wl&&T.wl.release()}catch(e){}T=null}
function bip(n){try{const a=T.ac,t=a.currentTime;for(let i=0;i<n;i++){const o=a.createOscillator(),g=a.createGain();o.frequency.value=n>1?784:523;g.gain.setValueAtTime(.0001,t+i*.22);g.gain.exponentialRampToValueAtTime(.25,t+i*.22+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.22+.18);o.connect(g).connect(a.destination);o.start(t+i*.22);o.stop(t+i*.22+.2)}}catch(e){}if(navigator.vibrate)navigator.vibrate(n>1?[120,80,120]:40)}
function abrir(el,op){para();const P=passos(op.mes);T={el,op,P,i:0,iv:0,raf:0,resta:null,feitos:{}};tela();
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{if(T)T.wl=w;else w.release()}).catch(()=>{})}catch(e){}}
function anda(n){const i=T.i+n;if(i<0||i>=T.P.length)return;clearInterval(T.iv);T.iv=0;T.resta=null;if(n>0)T.feitos[T.i]=1;T.i=i;tela();window.scrollTo(0,0)}
function anima(){cancelAnimationFrame(T.raf);const g=T.el.querySelector('#trcena'),c=CENA[T.P[T.i].k];const parado=c.q.length<2&&!c.gira||matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(parado){const alto=c.q.length>2?c.q[c.q.length>6?4:3][0]:c.q[c.q.length-1][0];g.innerHTML=cena(alto,c);return}
  const t0=performance.now(),eu=T;let ult=0;const q=t=>{if(T!==eu||!g.isConnected)return;if(t-ult>32){ult=t;g.innerHTML=cena(poseEm(c,Math.max(0,t-t0)/1000),c)}T.raf=requestAnimationFrame(q)};g.innerHTML=cena(poseEm(c,0),c);T.raf=requestAnimationFrame(q)}
const mmss=s=>s>=60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):String(s);
function relogio(){const p=T.P[T.i],b=T.el.querySelector('#trrel');if(!b)return;const r=T.resta==null?p.seg:T.resta,ok=r===0;b.innerHTML=`<b style="font-size:40px;line-height:1;font-variant-numeric:tabular-nums">${ok?'✓':mmss(r)}</b><span style="font-size:14px">${ok?'feito':T.iv?'toque pra pausar':T.resta==null?'toque pra começar':'toque pra continuar'}</span>`;b.style.background=`linear-gradient(90deg,rgba(224,120,46,.38) ${100-r/p.seg*100}%,transparent 0)`}
function toca(){const p=T.P[T.i];if(!T.ac){try{T.ac=new(window.AudioContext||window.webkitAudioContext)();T.ac.resume()}catch(e){}}
  if(T.iv){clearInterval(T.iv);T.iv=0;relogio();return}if(T.resta===0||T.resta==null)T.resta=p.seg;let fim=Date.now()+T.resta*1000;
  T.iv=setInterval(()=>{const r=Math.max(0,Math.ceil((fim-Date.now())/1000));if(r===T.resta)return;T.resta=r;if(r===0){clearInterval(T.iv);T.iv=0;bip(3)}else if(r<=3)bip(1);relogio()},100);relogio()}
function tela(){const p=T.P[T.i],c=CENA[p.k],n=T.P.length,prox=T.P[T.i+1];
  const bl=[0,1,2,3].map(b=>{const I=T.P.map((x,i)=>x.b===b&&!x.fim?i:-1).filter(i=>i>=0);return`<span style="display:flex;gap:2px;flex:${I.length}">${I.map(i=>`<i style="flex:1;height:6px;border-radius:3px;background:${i<T.i?'#c9a46a':i===T.i?'#e0782e':'var(--line)'}"></i>`).join('')}</span>`}).join('');
  const meio=p.fim?`<p style="margin:12px 0 0;font-size:16px">${VOLTAS} rodadas feitas. É pra essa posição que elas estão te levando.</p>${T.op.feito()?'<p class="note">O treino de hoje já está marcado. ✓</p>':''}`:
   `${p.seg?`<button type="button" id="trrel" style="width:100%;display:flex;align-items:center;justify-content:center;gap:14px;min-height:68px;margin-top:12px;border-radius:16px;border:1.5px solid #e0782e;color:var(--ink)"></button>`:`<div style="text-align:center;margin-top:12px;padding:10px;border-radius:16px;border:1.5px solid var(--line)"><b style="font-size:40px;line-height:1.1">${p.rep}×</b><span style="font-size:14px;color:var(--mut);margin-left:10px">no seu ritmo</span></div>`}
   <ol style="margin:14px 0 0;padding-left:22px;font-size:16px;line-height:1.45">${p.como.map(x=>`<li style="margin:5px 0">${x}</li>`).join('')}</ol>
   ${p.erro?`<p style="margin:12px 0 0;font-size:15px;line-height:1.4"><b style="color:#e8935a">Evite:</b> ${p.erro}</p>`:''}${p.facil?`<p style="margin:8px 0 0;font-size:15px;line-height:1.4"><b style="color:#9bb58a">Mais fácil:</b> ${p.facil}</p>`:''}`;
  T.el.innerHTML=`<div id="trtela" style="touch-action:pan-y"><div class="bar"><button type="button" class="lnk" id="trsair">‹ Sair</button><span style="margin-left:auto;font-size:14px;color:var(--mut)">${p.fim?'':p.et+' · '+p.pos}</span></div>
  <div style="display:flex;gap:8px;margin:10px 0 12px" role="img" aria-label="Passo ${T.i+1} de ${n}">${bl}</div>
  <svg id="trcena" viewBox="${c.vb||'0 0 300 208'}" role="img" aria-label="${c.alt}" style="width:100%;display:block;border-radius:18px"></svg>
  <h2 style="margin:14px 0 0;font-size:26px">${p.n}</h2>${meio}
  <div style="position:sticky;bottom:0;display:flex;gap:10px;padding:14px 0 calc(14px + env(safe-area-inset-bottom));margin-top:10px;background:var(--bg,#15100b)">${T.i?`<button type="button" id="trant" aria-label="Voltar" style="width:58px;min-height:54px;border-radius:14px;font-size:22px">‹</button>`:''}<button type="button" class="pri" id="trprox" style="flex:1;min-height:54px;font-size:17px">${p.fim?(T.op.feito()?'Fechar':'Marcar treino de hoje'):prox.fim?'Feito, terminar ›':'Feito · '+prox.n+' ›'}</button></div></div>`;
  const $=id=>T.el.querySelector(id),sai=()=>{const o=T.op;para();o.sair()};$('#trsair').onclick=sai;if($('#trant'))$('#trant').onclick=()=>anda(-1);
  $('#trprox').onclick=()=>{if(p.fim){if(!T.op.feito())T.op.concluir();sai()}else anda(1)};
  if($('#trrel')){$('#trrel').onclick=toca;relogio()}
  let x0=null,y0=0;const z=$('#trtela');z.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY};z.ontouchend=e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))anda(dx<0?1:-1)};
  anima()}

/* ==== Capoeira sozinha: sequências com os movimentos, passo a passo ou seguidas com voz ==== */
const CH=[-13,6],PT=[-8,14];
const G1={m:[166,112],m2:[102,64],o:[138,68],q:[152,122],p:[118,184],p2:[204,176],d:CH,d2:PT,md:[5,9],md2:[-4,-10],cab:-10,j:1,c:1,c2:-1};
const BP={...G1,m:[106,84],m2:[104,72],o:[140,72],q:[156,125],p:[148,184],p2:[158,184],d2:CH,md:[-5,-9],md2:[-4,-10],c:-1};
const G2={...G1,m:[102,64],m2:[170,112],p:[204,176],p2:[116,184],d:PT,d2:CH,md:[-4,-10],md2:[5,9],c:-1,c2:1};
const ESQ={...G1,m:[114,189],m2:[92,189],o:[108,136],q:[158,150],p:[128,184],p2:[238,177],md:mE,md2:mE,cab:-58,c:1,c2:1};
/* rolê (N'golo): agachada, um joelho na frente; a troca de base leva a mão desse lado pro lado e troca o joelho */
const ROA={...G1,m:[100,100],m2:[104,90],o:[138,108],q:[164,156],p:[128,184],p2:[171,179],d:CH,d2:[-9,11],md:[-4,-10],md2:[-3,-10],cab:-10,j:1,c:-1,c2:-1};
const ROB={...ROA,p:[168,179],p2:[130,184],d:[-9,11],d2:CH};
const TRA={...ROA,o:[126,137],q:[174,160],m:[112,190],md:mE,m2:[90,110],cab:-26},TRB={...TRA,p:ROB.p,p2:ROB.p2,d:ROB.d,d2:CH};
/* aú: a perna de trás puxa, as duas sobem esticadas */
const A0={m:[128,190],m2:[156,190],o:[132,138],q:[96,96],p:[66,176],p2:[100,180],d:[12,6],d2:[12,6],md:[10,1],cab:140,hf:1,j:-1,j2:-1,c:1};
const A1={...A0,o:[136,137],q:[110,88],p:[29,108],p2:[98,169],d:[-12,-4],cab:150};
const A2={...A0,o:[140,136],q:[128,81],p:[62,32],p2:[60,120],d:[-10,-9],d2:[-12,5],cab:166};
const A3={...A0,o:[142,136],q:[138,80],p:[138,-3],p2:[66,46],d:[0,-13],d2:[-11,-7],cab:178,hf:0};
const A4={...A3,o:[143,136],q:[146,80],p:[212,30],p2:[84,30],d:[10,-9],d2:[-10,-9],cab:184};
const A5={...A3,o:[147,136],q:[170,85],p:[252,98],p2:[178,3],d:[13,2],d2:[1,-13],cab:204,j:1,j2:1,md:[-10,1]};
const A6={...A5,o:[150,137],q:[188,96],p:[206,177],p2:[266,64],d:[-8,12],d2:[12,-6],cab:216};
const A7={...A5,o:[152,138],q:[192,98],p:[204,181],p2:[234,167],d:[-12,6],d2:[-10,10],cab:222};
/* rabo de arraia: esqueleto em 3D girando no pé de base; perna direita esticada, mãos tateando o chão */
function arraia(t){const D=2.6,ini=.7,u=Math.min(1,Math.max(0,(t-ini)/D)),e=u*u*(3-2*u),th=e*2*Math.PI,co=Math.cos(th),si=Math.sin(th),x0=152,sobe=Math.min(1,Math.min(e,1-e)/.16),fi=(27+78*sobe*(2-sobe))*Math.PI/180;
  const pj=([x,y,z])=>{const dp=z*co-(x-x0)*si;return[x0+(x-x0)*co+z*si,y+dp*.09,dp]},S=[104,137],Q=[146,102];
  const[k1,a1]=junta(Q,[152,184],L.th,L.sh,1),base=[[Q[0],Q[1],7],[k1[0],k1[1],7],[a1[0],a1[1],6],[a1[0]-13,a1[1]+6,6]].map(pj);
  const dr=[Math.sin(fi),Math.cos(fi)],kx=n=>[Q[0]+dr[0]*n,Q[1]+dr[1]*n,-7],pe=kx(83),chute=[kx(0),kx(42),pe,[pe[0]-13*Math.cos(fi),pe[1]+13*Math.sin(fi),-7]].map(pj);
  const br=(z,f0)=>{const ar=u>0&&u<1?8*Math.max(0,Math.sin(th*3+f0)):0,h=[88,190-ar],[c,w]=junta(S,h,L.ua,L.fa,1);return[[S[0],S[1],z*.6],[c[0],c[1],z],[w[0],w[1],z],[w[0]-11,w[1]+1,z]].map(pj)},b1=br(15,0),b2=br(-15,Math.PI);
  const g=l=>{const a=l.map(x=>x[1]).join('');return`<path d="${a}" fill="${C.tinta}" stroke="${C.tinta}" stroke-width="3.2" stroke-linejoin="round"/>`+l.map(x=>`<path d="${x[1]}" fill="${x[0]}"/>`).join('')},dp=l=>l.reduce((s,p)=>s+p[2],0)/l.length;
  const pr=(p,a,b)=>g([[b,memb(p[2],p[3],5,3.6)],[a,memb(p[1],p[2],8,5)],[a,memb(p[0],p[1],12,8.2)]]),bc=(p,c)=>g([[c,memb(p[2],p[3],3.8,2.8)],[c,memb(p[1],p[2],5.2,3.8)],[c,memb(p[0],p[1],6.6,5.2)]])+`<path d="${memb(p[0],lerp(p[0],p[1],.45),7,6.2)}" fill="${C.blusa}"/>`;
  const s3=pj([S[0],S[1],0]),q3=pj([Q[0],Q[1],0]),ci=lerp(s3,q3,.62),lg=3.5*Math.abs(si),tr=g([[C.calca,memb(ci,q3,10+lg,12.4+lg)],[C.blusa,memb(s3,ci,10.5+lg,9.6+lg)]]);
  const cab=-165,ca=cab*Math.PI/180,cb=pj([S[0]+Math.sin(ca)*21,S[1]-Math.cos(ca)*21,0]),pf=Math.abs(co)>.5;
  const he=`<g transform="translate(${f(cb[0])},${f(cb[1])}) ${pf?`scale(${co<0?-1:1},1) rotate(${cab})`:'rotate(180)'}">${pf?`<circle cx="9.5" cy="-9.5" r="5.6" fill="${C.cab}"/><ellipse rx="10" ry="11.5" fill="${C.pele}" stroke="${C.tinta}" stroke-width="1.6"/><path d="M-8.6,-6.5C-6,-13.5 6,-14.5 9.8,-6C12,0 10,8 5.5,9.8C6,4 4,-2 1.5,-4.5C-2,-3.8 -6,-4.4 -8.6,-6.5Z" fill="${C.cab}"/>`:si>0?`<ellipse rx="10" ry="11.5" fill="${C.cab}"/><circle cy="-9" r="5.8" fill="${C.cab}" stroke="${C.pele2}" stroke-width=".8"/>`:`<circle cy="-13" r="5" fill="${C.cab}"/><ellipse rx="10" ry="11.5" fill="${C.pele}" stroke="${C.tinta}" stroke-width="1.6"/><path d="M-9.6,-2C-9,-15 9,-15 9.6,-2C5,-7 -5,-7 -9.6,-2Z" fill="${C.cab}"/><path d="M-5.6,1.5q1.6,1.2 3.2,0M2.4,1.5q1.6,1.2 3.2,0" fill="none" stroke="${C.tinta}" stroke-width="1.2" stroke-linecap="round"/>`}</g>`;
  return[[dp(base),pr(base,C.calca,C.pele)],[dp(chute),pr(chute,C.calca2,C.pele2)],[dp(b1),bc(b1,C.pele)],[dp(b2),bc(b2,C.pele2)],[(s3[2]+q3[2])/2+(pf?4:0),tr],[cb[2]-(pf?6:0),he]].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}
/* quadros: [pose, movimento até o próximo (s), pausa (s), espelhado?]; movimento 0 = corte seco (giro do corpo) */
const MOV={
 gin:{n:'Ginga',fala:'Ginga',q:[[G1,.7,.4],[BP,.7,.05],[G2,.7,.4],[BP,.7,.05]],alt:'Ginga, trocando a perna de trás',
  como:['Joelhos soltos, uma perna atrás e o braço do mesmo lado protegendo o rosto.','Ginga umas 3 vezes, até o corpo achar o ritmo.']},
 esq:{n:'Esquiva',fala:'Esquiva',q:[[G1,.9,.4],[ESQ,.9,1.2]],alt:'Da ginga, desce na esquiva com as duas mãos no chão',
  como:['Da ginga, desça o quadril e tire o tronco da linha do golpe.','As duas mãos no chão, dividindo o peso.','Olho no parceiro, mesmo sozinha: escolha um ponto na parede.']},
 rol:{n:'Rolê',fala:'Rolê',q:[[ROA,1.6,.8],[{...ROA,o:[138,111],q:[165,158]},1.6,.3]],alt:'Rolê: agachada, um joelho na frente do outro, mãos na guarda',
  como:['Agachada e baixa, com um joelho na frente do outro.','Mãos na guarda, protegendo o rosto.','O joelho que fica na frente muda a cada troca de base.']},
 rab:{n:'Rabo de arraia',fala:'Rabo de arraia',d3:arraia,tot:4.1,meio:1.75,alt:'Rabo de arraia: perna toda esticada em arco, o corpo gira inteiro com as mãos tateando o chão',
  como:['Mãos no chão, olhar por entre as pernas.','Perna de trás toda esticada, o calcanhar puxa o arco.','O corpo gira inteiro junto: as mãos vão tateando o chão pra ajudar.']},
 au:{n:'Aú',fala:'Aú',q:[[A0,.5,.4],[A1,.45,0],[A2,.4,0],[A3,.35,0],[A4,.4,.6],[A5,.4,0],[A6,.4,0],[A7,.1,.7]],corte:1,vb:'0 -26 300 234',alt:'Aú: uma mão, depois a outra, as pernas sobem esticadas e descem do outro lado',
  como:['Uma mão, depois a outra, empurrando o chão com o ombro.','Suba com as pernas esticadas, uma depois da outra.','Desça um pé de cada vez, já baixa, vendo o parceiro.']},
 tro:{n:'Troca de base',fala:'Troca de base',q:[[ROA,.7,.6],[TRA,.8,.5],[TRB,.7,.4],[ROB,.1,1]],corte:1,alt:'Troca de base: do rolê, a mão do joelho da frente vai pro lado e o joelho da frente troca',
  como:['Comece no rolê, agachada.','Leve pro lado a mão do joelho que está na frente e apoie no chão.','Troque o joelho da frente. Agora é tudo pro outro lado.']}};
const SEQ=[
 {id:'chao',n:'Chão',s:['esq','rol','tro'],v:4,d:'Pra soltar o corpo e ficar baixa.'},
 {id:'giro',n:'Giro',s:['esq','rab','rol','tro'],v:4,d:'Esquivou, respondeu com o rabo de arraia.'},
 {id:'au',n:'Aú',s:['esq','au','rol','tro'],v:4,d:'Mão no chão com o ombro empurrando, igual na bananeira.'},
 {id:'completa',n:'Completa',s:['esq','rol','rab','au','tro'],v:4,d:'Tudo junto, na ordem.'}];
const RIT=[['Devagar',6],['Médio',4],['Rápido',3]];
let U=null;
function paraU(){if(!U)return;clearInterval(U.iv);cancelAnimationFrame(U.raf);try{speechSynthesis.cancel()}catch(e){}try{U.wl&&U.wl.release()}catch(e){}U=null}
const cenaMov=(k,esp,t)=>{const c=MOV[k],tot=c.tot||c.q.reduce((s,x)=>s+x[1]+x[2],0);t%=tot;let P=c.q&&c.q[0][0],e=0;if(c.q)for(let i=0;i<c.q.length;i++){const[A,mo,pa,es]=c.q[i];e=es||0;P=A;if(t<pa)break;t-=pa;if(t<mo){const u=t/mo,B=c.q[(i+1)%c.q.length][0];if(!(c.corte&&i===c.q.length-1))P=mix(A,B,u*u*(3-2*u));break}t-=mo}
  const vira=(!!e)!==(!!esp),y=195,g=(v,x)=>v?`<g transform="translate(300,0) scale(-1,1)">${x}</g>`:x;return`<rect x="0" y="-40" width="300" height="250" fill="${C.papel}"/><rect x="0" y="${y}" width="300" height="20" fill="${C.chao}"/><path d="M0,${y}Q80,${y-1.2} 160,${y}T300,${y}" fill="none" stroke="${C.tinta}" stroke-width="2"/>`+g(vira,c.d3?c.d3(t):corpo(P))};
function fala(x){if(!U||!U.voz)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(x);u.lang='pt-BR';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}
function abrirSolo(el,op){para();const s=SEQ.find(x=>x.id===op.id)||SEQ[0],P=[];for(let v=1;v<=s.v;v++)for(let l=0;l<2;l++)s.s.forEach((k,i)=>P.push({k,l,v,i}));
  U={el,op,s,P,i:0,auto:false,rit:1,voz:true,iv:0,raf:0,fim:false};soloTela();
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{if(U)U.wl=w;else w.release()}).catch(()=>{})}catch(e){}}
function soloAnima(){cancelAnimationFrame(U.raf);const g=U.el.querySelector('#socena');if(!g)return;const p=U.P[U.i],eu=U,t0=performance.now();let ult=0;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){const c=MOV[p.k];g.innerHTML=cenaMov(p.k,p.l,c.meio||(p.k==='au'?2.3:c.q[0][1]+c.q[0][2]+.01));return}
  g.innerHTML=cenaMov(p.k,p.l,0);const f=t=>{if(U!==eu||!g.isConnected)return;if(t-ult>32){ult=t;g.innerHTML=cenaMov(p.k,p.l,Math.max(0,t-t0)/1000)}U.raf=requestAnimationFrame(f)};U.raf=requestAnimationFrame(f)}
function soloAnda(n){const i=U.i+n;if(i<0)return;if(i>=U.P.length){U.fim=true;clearInterval(U.iv);U.auto=false;fala('Pronto. Sequência completa.');soloTela();return}U.i=i;soloTela();window.scrollTo(0,0)}
function soloDiz(){const p=U.P[U.i];fala((p.i===0&&U.i>0?'Outro lado. ':'')+MOV[p.k].fala)}
function soloAuto(){if(U.auto){clearInterval(U.iv);U.auto=false;try{speechSynthesis.cancel()}catch(e){}soloTela();return}
  U.auto=true;U.conta=5;fala('Prepara');soloTela();const eu=U;let prox=Date.now()+1000,fase=0;
  U.iv=setInterval(()=>{if(U!==eu)return;if(Date.now()<prox)return;if(!fase){U.conta--;if(U.conta>0){prox+=1000;const c=U.el.querySelector('#soconta');if(c)c.textContent=U.conta;return}fase=1;soloTela();soloDiz();prox=Date.now()+RIT[U.rit][1]*1000;return}
    soloAnda(1);if(!U.fim){soloDiz();prox=Date.now()+(RIT[U.rit][1]+(U.P[U.i].i===0?1:0))*1000}},80)}
function soloTela(){const s=U.s,p=U.P[U.i],m=MOV[p.k],lado=p.l?'perna esquerda atrás':'perna direita atrás',$=i=>U.el.querySelector(i),sai=()=>{const o=U.op;paraU();o.sair()};
  if(U.fim){cancelAnimationFrame(U.raf);U.el.innerHTML=`<div class="bar"><button type="button" class="lnk" id="sosair">‹ Sair</button></div><svg viewBox="0 0 300 208" role="img" aria-label="Ginga" style="width:100%;display:block;border-radius:18px;margin-top:12px">${cenaMov('gin',0,0)}</svg><h2 style="margin:14px 0 0;font-size:26px">Sequência completa</h2><p style="font-size:16px">${s.v} voltas de "${s.n}", cada uma pros dois lados.</p><button type="button" class="pri" id="sook" style="width:100%;min-height:54px;font-size:17px">${U.op.feito()?'Fechar':'Marcar capoeira na Rotina de hoje'}</button><button type="button" id="sode" style="width:100%;min-height:50px;margin-top:10px">Fazer de novo</button>`;
    $('#sosair').onclick=sai;$('#sook').onclick=()=>{if(!U.op.feito())U.op.concluir();sai()};$('#sode').onclick=()=>{U.i=0;U.fim=false;soloTela()};return}
  const pre=U.auto&&U.conta>0,nx=U.P[U.i+1];
  U.el.innerHTML=`<div class="bar"><button type="button" class="lnk" id="sosair">‹ Sair</button><span style="margin-left:auto;font-size:14px;color:var(--mut)">${s.n} · volta ${p.v} de ${s.v}</span></div>
  <div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 12px">${s.s.map((k,i)=>`<span style="padding:5px 10px;border-radius:999px;font-size:13px;${i===p.i?'background:#e0782e;color:#1c130c;font-weight:600':i<p.i?'background:rgba(201,164,106,.35)':'border:1px solid var(--line);color:var(--mut)'}">${MOV[k].n}</span>`).join('')}</div>
  <svg id="socena" viewBox="${m.vb||'0 0 300 208'}" role="img" aria-label="${m.alt}" style="width:100%;display:block;border-radius:18px"></svg>
  <div style="display:flex;align-items:baseline;gap:10px;margin-top:14px"><h2 style="margin:0;font-size:${U.auto?34:26}px;flex:1">${pre?`Prepara… <span id="soconta">${U.conta}</span>`:m.n}</h2></div><p style="margin:2px 0 0;font-size:14px;color:#c9a46a">${p.l?'Outro lado':'Primeiro lado'} · começa com a ${lado}</p>
  ${U.auto?`<p style="margin:10px 0 0;font-size:17px;color:var(--mut)">${nx?'Depois: '+(nx.i===0?'outro lado, ':'')+MOV[nx.k].n.toLowerCase():'Último movimento'}</p>`:`<ol style="margin:12px 0 0;padding-left:22px;font-size:16px;line-height:1.45">${m.como.map(x=>`<li style="margin:5px 0">${x}</li>`).join('')}</ol>`}
  ${U.auto?'':`<button type="button" class="pri" id="soauto" style="width:100%;min-height:54px;font-size:17px;margin-top:10px">▶ ${U.i?'Continuar':'Fazer'} seguido, sem tocar</button>
  <div style="display:flex;gap:6px;margin-top:10px">${RIT.map(([n,x],i)=>`<button type="button" data-sorit="${i}" aria-pressed="${i===U.rit}" style="flex:1;min-height:44px;padding:4px;border-radius:12px;font-size:14px;background:transparent;color:var(--ink);border:1.5px solid ${i===U.rit?'#e0782e':'var(--line)'}">${n}<small style="display:block;color:var(--mut)">${x} s</small></button>`).join('')}<button type="button" id="sovoz" aria-pressed="${U.voz}" style="flex:1;min-height:44px;padding:4px;border-radius:12px;font-size:14px;background:transparent;color:var(--ink);border:1.5px solid ${U.voz?'#e0782e':'var(--line)'}">Voz<small style="display:block;color:var(--mut)">${U.voz?'ligada':'desligada'}</small></button></div>`}
  <div style="position:sticky;bottom:0;padding:12px 0 calc(14px + env(safe-area-inset-bottom));margin-top:4px;background:var(--bg,#15100b)">${U.auto?`<button type="button" class="pri" id="soauto" style="width:100%;min-height:60px;font-size:18px">Pausar</button>`:`<div style="display:flex;gap:10px"><button type="button" id="soant" aria-label="Voltar" ${U.i?'':'disabled'} style="width:58px;min-height:52px;border-radius:14px;font-size:22px">‹</button><button type="button" id="soprox" style="flex:1;min-height:52px;font-size:16px">${nx?(nx.i===0?'Outro lado · ':'')+MOV[nx.k].n+' ›':'Terminar ›'}</button></div>`}</div>`;
  $('#sosair').onclick=sai;$('#soauto').onclick=soloAuto;if($('#soprox')){$('#soprox').onclick=()=>soloAnda(1);$('#soant').onclick=()=>soloAnda(-1);$('#sovoz').onclick=()=>{U.voz=!U.voz;soloTela()};U.el.querySelectorAll('[data-sorit]').forEach(b=>b.onclick=()=>{U.rit=+b.dataset.sorit;soloTela()})}
  soloAnima()}
function soloLista(){const dur=s=>Math.round((s.s.length*2*s.v*RIT[1][1]+s.v*2)/60*2)/2;return SEQ.map((s,i)=>`<button type="button" data-go="solo-${s.id}" style="all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:12px;align-items:center;width:100%;background:var(--card);border:1px solid var(--line);border-left:5px solid #c9a46a;border-radius:16px;padding:12px;margin-top:10px"><svg viewBox="40 ${s.id==='au'?-26:0} 220 ${s.id==='au'?234:208}" width="92" aria-hidden="true" style="flex:none;border-radius:12px;display:block">${cenaMov(['rol','rab','au','esq'][i],0,[.2,1.35,2.3,1.9][i])}</svg><span style="flex:1;min-width:0"><b style="font-size:18px">${s.n}</b><small style="display:block;font-size:13.5px;line-height:1.4">${s.s.map(k=>MOV[k].n).join(' → ')}</small><small style="display:block;font-size:13px;color:var(--mut);margin-top:3px">${s.d} ${s.v} voltas, dois lados, uns ${String(dur(s)).replace('.',',')} min no médio.</small></span></button>`).join('')}
window.TREINO={abrir,para:()=>{para();paraU()},lista,abrirSolo,soloLista,_mov:(k,e,x)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MOV[k].vb||'0 0 300 208'}">${cenaMov(k,e,x)}</svg>`,nomeMes:m=>NM[Math.min(3,Math.max(1,m))],_cena:(k,t)=>{const c=CENA[k];return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${c.vb||'0 0 300 208'}">${cena(poseEm(c,t),c)}</svg>`}};
})();
