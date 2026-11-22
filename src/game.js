// Regras puras. Datas em milissegundos evitam depender da frequência do navegador.
export const MIN = 60_000;
export const modes = [15, 25, 50];
export const bosses = ['Mariposa da Distração', 'Arraia do Depois', 'Leviatã da Procrastinação'];
export const level = xp => 1 + Math.floor(xp / 100);
export const maxBoss = wins => 75 + 25 * Math.min(wins, 9);
export const bossName = wins => bosses[wins % bosses.length];
export const fresh = () => ({
  phase:'idle', minutes:25, remaining:25*MIN, end:0, hp:100, xp:0, wins:0,
  bossHp:75, cycles:0, task:'', notes:['O farol está aceso. Seu primeiro turno começa quando você quiser.']
});
function note(s,text) { return {...s,notes:[text,...s.notes].slice(0,6)}; }
export const remaining = (s,now) => s.end ? Math.max(0,s.end-now) : s.remaining;
export function settle(s,now) {
  if (!s.end || s.end > now) return s;
  if (s.phase === 'break') return note({...s, phase:'idle',end:0,remaining:s.minutes*MIN,hp:Math.min(100,s.hp+15)},'Descanso concluído. Até 15 HP recuperados.');
  if (s.phase !== 'focus') return s;
  const hit = s.minutes + 5*(level(s.xp)-1);
  const win = s.bossHp <= hit, wins = s.wins + Number(win);
  const gain = s.minutes + (win ? 40 : 0), cycles = s.cycles+1;
  const message = win ? bossName(s.wins)+' derrotado! Bônus de 40 XP incluído.' : hit+' de dano em '+bossName(s.wins)+'.';
  return note({...s,phase:'restReady',remaining:(cycles%4===0?15:5)*MIN,end:0,
    xp:s.xp+gain,cycles,wins,bossHp:win?maxBoss(wins):s.bossHp-hit},'Foco concluído. +'+gain+' XP. '+message);
}
export function move(state, action, now, arg) {
  const s = settle(state,now);
  if (action==='select' && s.phase==='idle' && modes.includes(arg)) return {...s,minutes:arg,remaining:arg*MIN};
  if (action==='task') return {...s,task:String(arg).slice(0,100)};
  if (action==='start' && ['idle','paused','restReady'].includes(s.phase)) {
    return {...s,phase:s.phase==='restReady'?'break':'focus',end:now+s.remaining};
  }
  if (['pause','hide'].includes(action) && s.phase==='focus') {
    const hp=Math.max(0,s.hp-10);
    return note({...s,hp,phase:hp?'paused':'down',remaining:hp?remaining(s,now):s.minutes*MIN,end:0},
      (action==='hide'?'Você saiu da aba.':'Vigília pausada.')+' −10 HP. '+(hp?'Tempo preservado.':'A chama apagou. Reacenda para tentar o ciclo de novo.'));
  }
  if (action==='revive' && s.phase==='down') return note({...s,phase:'idle',hp:100},'Farol reacendido. Sua experiência continua com você.');
  if (action==='skip' && ['restReady','break'].includes(s.phase)) return {...s,phase:'idle',end:0,remaining:s.minutes*MIN};
  return s;
}
export function valid(s) {
  if (!s || !['idle','focus','paused','restReady','break','down'].includes(s.phase) || !modes.includes(s.minutes)) return false;
  for (const k of ['remaining','end','hp','xp','wins','bossHp','cycles']) if (!Number.isSafeInteger(s[k]) || s[k]<0) return false;
  return s.hp<=100 && s.bossHp>0 && s.bossHp<=maxBoss(s.wins) && (s.hp===0)===(s.phase==='down')
    && (s.end>0)===['focus','break'].includes(s.phase) && typeof s.task==='string'
    && Array.isArray(s.notes) && s.notes.every(n=>typeof n==='string');
}
