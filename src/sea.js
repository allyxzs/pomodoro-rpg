// Cenário desenhado em uma grade de pixels; nenhuma imagem externa.
const palettes = [
  {x:'#372f51',o:'#ae72ac',p:'#ffa5a3',e:'#ffe6a0'},
  {x:'#243553',o:'#438aa2',p:'#74d9ce',e:'#ffda88'},
  {x:'#372b45',o:'#bb6268',p:'#f6a477',e:'#fff3aa'}
];
const masks = [
 ['  xx          xx  ',' xooox      xooox ','xoppoxx    xxoppox','xooppoox  xooppoox',' xooxpoxooxopxoox ','  xoooxoeeoxooox  ','   xoxxooooxxox   ','    xx xoox xx    ','      x xx x      '],
 ['x                x','ox      xx      xo','xox   xoooox   xox',' xooxxooppooxxoox ','  xoooeoooeoooox  ','    xxooooooxx    ','       xoox       ','         xx       ','          xox     '],
 [' xx    xx    xx   ',' xpx  xpox  xpox  ','  xooxooooxooooox ',' xxoooeeoooeeoooox','xoooooxooooxoooox ',' xppoooooppoooox  ','    xxxxooooxx    ','        xooooox   ','          xxxoox  ']
];
export function paint(canvas, s, tick, reduced) {
  const g=canvas.getContext('2d'); if (!g) return;
  const W=360,H=132;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);}
  function poly(points,c){g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
  const t=reduced?0:tick;
  rect(0,0,W,H,'#202940');rect(0,50,W,20,'#343952');rect(0,70,W,20,'#50475b');
  for(let i=0;i<56;i++){const x=(i*67+23)%W,y=(i*i*7+5)%66;rect(x,y,i%9?1:2,1,i%4?'#83929f':'#f8d99c');}
  rect(77,17,12,12,'#ffdfa7');rect(80,14,7,18,'#ffdfa7');rect(75,20,16,6,'#ffdfa7');
  poly([[0,80],[29,64],[44,72],[67,59],[100,80],[145,65],[179,79],[223,61],[270,80],[305,55],[360,80]],'#30384c');
  rect(0,83,W,49,'#1b3546');rect(0,85,W,1,'#6a7879');
  for(let i=0;i<89;i++)rect((i*53+Math.floor(t/4)*(i%3+1))%W,87+(i*11)%45,2+i%12,1,i%6?'#2b4b58':'#55727a');
  // Plataforma, torre e feixe do farol.
  poly([[0,104],[23,94],[48,96],[60,88],[90,91],[108,100],[131,105],[142,132],[0,132]],'#27323b');
  poly([[0,109],[41,103],[68,99],[101,102],[123,110],[95,110],[85,118],[34,114],[0,127]],'#41444a');
  const lamp=s.phase==='down'?'#645a54':'#ffdf94';
  if(s.phase!=='down') poly([[67,44],[219,30],[221,55],[67,47]],'rgba(255,220,147,.13)');
  poly([[57,51],[68,51],[73,97],[51,97]],'#e0d2b5');
  poly([[54,73],[70,66],[70,76],[53,84]],'#c66659');rect(55,50,15,3,'#403f48');
  rect(57,42,11,8,lamp);rect(61,42,2,8,'#6c5755');poly([[53,42],[63,34],[72,42]],'#d87b63');
  rect(59,86,5,11,'#42404a');
  // Guardião: capa, rosto, botas e lanterna.
  rect(99,86,7,7,'#f4b993');rect(97,84,10,4,'#69b9a7');rect(104,88,2,2,'#303046');
  poly([[98,92],[104,92],[108,101],[94,101]],'#59ad9d');rect(97,101,3,3,'#161f2b');rect(104,101,3,3,'#161f2b');
  rect(108,95,5,2,'#e9cda7');rect(112,97,4,5,lamp);
  const k=s.wins%3, mask=masks[k], palette=palettes[k], bob=Math.round(Math.sin(t/7)*2);
  mask.forEach((line,y)=>[...line].forEach((ch,x)=>{if(palette[ch])rect(229+x*4,42+y*4+bob,4,4,palette[ch]);}));
  if(s.phase==='focus'){
    const x=118+(t*3)%113;rect(x,81-(x-118)*.12,4,2,'#ffdd8e');
  }
}
