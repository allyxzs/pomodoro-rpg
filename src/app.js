import {MIN,modes,level,maxBoss,bossName,fresh,remaining,settle,move,valid} from './game.js';
import {paint} from './sea.js';

const {createElement:h,useState,useEffect,useRef}=React;
const key='pomodoro-rpg.save.v1';
const names={idle:'Pronto para a vigília',focus:'Em foco',paused:'Vigília pausada',restReady:'Descanso disponível',break:'Descansando',down:'Farol apagado'};
const clock=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
function Meter({label,value,max,color}) {
  return h('div',{className:'meter'},h('div',{className:'spread'},h('span',null,label),h('b',null,value+' / '+max)),
    h('progress',{max,value,'aria-label':label,style:{'--bar':color}}));
}
function Scene({s}) {
  const ref=useRef(null);
  useEffect(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame=0;
    const draw=()=>{if(!document.hidden)paint(ref.current,s,frame++,reduced);};
    draw(); if(reduced)return;
    const timer=setInterval(draw,160);return ()=>clearInterval(timer);
  },[s.phase,s.wins]);
  return h('canvas',{ref,width:360,height:132,role:'img','aria-label':'Guardião no farol diante de '+bossName(s.wins)});
}
function App() {
  const [s,set]=useState(null),[now,setNow]=useState(Date.now),[error,warn]=useState('');
  const live=useRef(null), writer=useRef(false), hideTimer=useRef(null);
  function publish(next) {
    if(!writer.current || next===live.current)return;
    live.current=next;set(next);
    try{localStorage.setItem(key,JSON.stringify(next));}
    catch{warn('O navegador bloqueou o salvamento. O jogo continua apenas nesta sessão.');}
  }
  function act(action,arg) {
    if(!writer.current)return;
    const time=Date.now();publish(move(live.current,action,time,arg));setNow(time);
  }
  useEffect(()=>{
    let stop, timer, active=true;
    function tick(){const time=Date.now();publish(settle(live.current,time));setNow(time);}
    function scheduleHide(){
      // A penalidade só vale para ocultar a aba de verdade. Recarregar ou
      // fechar a página dispara visibilitychange antes do unload: adiar a
      // cobrança e cancelá-la no pagehide evita cobrar −10 HP de quem só
      // recarregou — o prazo salvo em localStorage reconcilia na volta.
      if(hideTimer.current) return;
      hideTimer.current=setTimeout(()=>{hideTimer.current=null;act('hide');},1500);
    }
    function hide(){
      if(document.hidden){if(live.current?.phase==='focus')scheduleHide();}
      else{if(hideTimer.current){clearTimeout(hideTimer.current);hideTimer.current=null;}tick();}
    }
    function leave(){
      // Fechar ou recarregar a aba não cobra HP e não precisa gravar nada:
      // cada ação e cada virada de ciclo já publica o estado (com o `end`)
      // em localStorage, e é ele que reconcilia o relógio no retorno.
      // Só cancela a penalidade adiada, se houver.
      if(hideTimer.current){clearTimeout(hideTimer.current);hideTimer.current=null;}
    }
    async function own(lock) {
      if(!active)return;
      if(!lock){warn('Outra aba está com o farol. Feche-a e recarregue esta página para assumir o turno.');return;}
      writer.current=true;
      let initial=fresh();
      try {
        const raw=localStorage.getItem(key);
        if(raw){const old=JSON.parse(raw);if(!valid(old))throw Error();initial=old;}
      }catch{warn('Não foi possível ler o progresso anterior. Esta sessão começa com um novo guardião.');}
      publish(move(initial,'tick',Date.now()));
      if(document.hidden && live.current?.phase==='focus') scheduleHide();
      timer=setInterval(tick,250);
      document.addEventListener('visibilitychange',hide);
      window.addEventListener('pagehide',leave);
      await new Promise(r=>{stop=r;});
    }
    if(navigator.locks) navigator.locks.request(key,{ifAvailable:true},own).catch(()=>warn('Não foi possível abrir o jogo. Recarregue a página usando localhost ou HTTPS.'));
    else warn('Abra o jogo em localhost ou HTTPS em um navegador com suporte a Web Locks.');
    return ()=>{active=false;clearInterval(timer);if(hideTimer.current)clearTimeout(hideTimer.current);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);stop?.();writer.current=false;};
  },[]);
  const time = s ? clock(Math.ceil(remaining(s,now)/1000)) : '';
  useEffect(()=>{document.title=s?.end?time+' · '+names[s.phase]+' | Pomodoro RPG':'Pomodoro RPG · Farol da Vigília';},[time,s?.phase]);
  const button=(text,onClick,props={})=>h('button',{type:'button',onClick,...props},text);
  const head=h('header',null,h('img',{src:'./farol.svg',width:38,height:38,alt:''}),h('strong',null,'Pomodoro RPG'),h('span',{className:'tag'},'Farol da Vigília'));
  if(!s)return h(React.Fragment,null,head,h('p',{role:'status'},error||'Acendendo o farol…'),error&&button('Tentar novamente',()=>location.reload()));
  const lvl=level(s.xp), stage= ['Aprendiz','Vigia','Sentinela','Mestre do farol'][Math.min(lvl-1,3)];
  const startLabels={idle:'Iniciar foco',paused:'Retomar foco',restReady:'Iniciar descanso'};
  return h(React.Fragment,null,head,error&&h('p',{role:'alert'},error),
    h('div',{className:'layout'},
      h('section',{className:'arena'},
        h('div',{className:'battlehead'},h('small',null,'ENCONTRO '+String(s.wins+1).padStart(2,'0')),h('h1',null,bossName(s.wins))),
        h(Scene,{s}),
        h('div',{className:'bossmeter'},h(Meter,{label:'Vida do chefe',value:s.bossHp,max:maxBoss(s.wins),color:'#f68d79'})),
        h('div',{className:'hero'},h('div',{className:'spread'},h('h2',null,stage),h('b',{className:'level'},'Nível '+lvl)),
          h(Meter,{label:'Sua vida',value:s.hp,max:100,color:'#76d4b7'}),h(Meter,{label:'XP para o próximo nível',value:s.xp%100,max:100,color:'#ffce77'}))),
      h('section',{className:'console'},h('small',null,'RELÓGIO DE FOCO'),h('h2',{className:'phase'},names[s.phase]),
        h('div',{className:'time',role:'timer','aria-label':'Tempo restante'},time),
        h('div',{className:'modes','aria-label':'Duração do foco'},modes.map(m=>button(m+' min',()=>act('select',m),{key:m,disabled:s.phase!=='idle','aria-pressed':s.minutes===m}))),
        h('label',{htmlFor:'quest'},'Missão deste ciclo'),h('input',{id:'quest',value:s.task,maxLength:100,placeholder:'Ex.: terminar o capítulo 3',onChange:e=>act('task',e.target.value)}),
        h('div',{className:'controls'},startLabels[s.phase]&&button(startLabels[s.phase],()=>act('start'),{className:'primary'}),
          s.phase==='focus'&&button('Pausar (−10 HP)',()=>act('pause'),{className:'primary'}),
          s.phase==='down'&&button('Reacender farol',()=>act('revive'),{className:'primary'}),
          ['restReady','break'].includes(s.phase)&&button('Pular descanso',()=>act('skip'))),
        h('p',{className:'tip'},s.phase==='down'?'Sua experiência e suas vitórias estão guardadas.':'Pausar ou ocultar a aba durante o foco custa 10 HP e interrompe o relógio. Recarregar não cobra HP.'))),
    h('section',{className:'journal'},h('div',{className:'spread'},h('h2',null,'Diário de bordo'),h('span',null,s.cycles+' ciclos · '+s.wins+' vitórias · '+s.xp+' XP')),
      h('ol',{'aria-live':'polite'},s.notes.map((n,i)=>h('li',{key:i},n)))),
    h('details',null,h('summary',null,'Regras da vigília'),h('p',null,'Cada minuto de um ciclo concluído rende 1 XP. O ataque causa o mesmo valor em dano, mais 5 por nível acima do primeiro. A cada 100 XP você sobe de nível. Derrotar um chefe rende mais 40 XP.'),
      h('p',null,'Após o foco, descanse por 5 minutos (15 a cada quatro ciclos) para recuperar até 15 HP. Com zero HP, reacenda o farol e recomece o ciclo. O descanso permite trocar de aba.')));
}
ReactDOM.createRoot(document.getElementById('root')).render(h(App));
