// The world and its sprites are rasterized at a low logical resolution once per resize.
// Animation moves composited layers, so an idle scene needs no JS animation loop.
function randomSource(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
}
function painter(canvas, w, h) {
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  const rect = (x, y, width, height, c) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  function oval(x,y,rx,ry,c) {
    for(let j=-ry; j<=ry; j++) {
      const dx = Math.round(rx*Math.sqrt(1-(j/(ry+.3))**2))
      rect(x-dx,y+j,2*dx+1,1,c)
    }
  }
  function poly(c,...points) {
    const ys=points.filter((_,j)=>j%2)
    for(let y=Math.min(...ys); y<Math.max(...ys); y++) {
      const edges=[]
      for(let i=0;i<points.length;i+=2){
        const j=(i+2)%points.length
        const [x1,y1,x2,y2]=[points[i],points[i+1],points[j],points[j+1]]
        if((y1>y)!=(y2>y)) edges.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)))
      }
      edges.sort((a,b)=>a-b)
      for(let i=0;i<edges.length;i+=2) rect(edges[i],y,edges[i+1]-edges[i],1,c)
    }
  }
  return {rect,oval,poly,ctx}
}
export function landscape(canvas,night,season) {
  season=[0,1,2,3,4,5,6,7,8,6,4,2][season]??0
  const width=canvas.offsetWidth, height=canvas.offsetHeight
  if(!width||!height) return
  const scale=Math.max(1.8, Math.min(2.8,width/468))
  const w=Math.round(width/scale), h=Math.round(height/scale)
  const {rect,oval,poly,ctx}=painter(canvas,w,h)
  const rand=randomSource(820+season*2)
  const gradient=ctx.createLinearGradient(0,0,0,h*.86)
  const sky=night?['#1a2351','#4c4783','#e98a8d']: [
    ['#88d6fb','#c7f0fc','#fff9d9'],['#9edfee','#dbf7ea','#fff7cb'],
    ['#fdc28d','#ffdfb5','#fff3cb'],['#afaef1','#f2d7f6','#ffebd5'],
    ['#7fcfea','#c2effc','#fff6dd'],['#f8afaa','#ffded6','#ffefaf'],
    ['#61d2cc','#adf2df','#fff2bc'],['#a49dff','#e1c7ff','#fbf0e6'],
    ['#87beed','#dfedff','#faf4d6']
  ][season]
  sky.forEach((c,i)=>gradient.addColorStop(i/2,c))
  rect(0,0,w,h,gradient)
  if(night) {
    for(let i=0;i<60;i++) rect(rand()*w,rand()*h*.66,1,1,'#fff6be')
    oval(w*.79,h*.17,10,10,'#fffab6')
    oval(w*.79-4,h*.17-3,9,9,'#333268')
  }
  function cloud(x,y,z) {
    const col=night?['#7367a4','#9184bd','#a7a0d6']:['#ccecff','#ebfaff','#fffef6']
    const shape=[[0,0,52,2],[6,-3,40,3],[11,-6,30,4],[13,-8,13,3],[22,-11,15,4],[25,-14,10,4],[17,-9,18,5],[4,3,9,1],[47,4,12,1]]
    for(let a=0;a<3;a++) for(const [dx,dy,l,t] of shape) {
      rect(x+(dx+a)*z,y+dy*z-a*1.4,l*z,Math.ceil(t*z),col[a])
    }
  }
  cloud(-19,h*.31,1.25)
  cloud(w*.16,h*.18,.62)
  cloud(w*.32,h*.35,1.15)
  cloud(w*.53,h*.12,.5)
  cloud(w*.68,h*.26,1.45)
  cloud(w*.91,h*.4,.7)
  const colors=night?['#71699e','#5e5990','#484b79','#363968','#252d53','#162444','#111a37']:
    [['#badfeb','#98d1df','#78bfc8','#68b6ae','#499c8c','#357f76','#215f59'],
    ['#c6dfca','#abdbbd','#91c8ad','#78b199','#589e7d','#317f61','#24604d'],
    ['#f5c19f','#d5a594','#bd9192','#a37576','#975b53','#853f41','#682c43'],
    ['#ccbdea','#aba5de','#908eca','#757bb3','#62609c','#4f4781','#38366d'],
    ['#b9d3ee','#95bed9','#7badcb','#6599ba','#498eb2','#287a95','#205975'],
    ['#ffd6a8','#e4aa8d','#cf8b7a','#ac6e78','#93506f','#703e63','#50284e'],
    ['#cdebbe','#a6dbb4','#83cab2','#64b297','#398e85','#24736b','#205254'],
    ['#cec1ff','#b093f0','#9583da','#8573b5','#7358a0','#633d82','#3b3269'],
    ['#c0d9f5','#99bbde','#7faab7','#6f96aa','#597497','#3a5384','#253c68']][season]
  // Distant broken ridges receding into a central valley.
  for(let i=0;i<3;i++) {
    let n=0
    for(let x=0;x<w;x++) {
      n=n*.9+(rand()-.5)*2.2
      const t=x/w
      const mountain=.1*Math.sin(t*16+i*3)+.042*Math.sin(t*32+i)+.012*Math.cos(t*91)
      const y=h*(.57+i*.099-Math.pow(Math.abs(t-.5)*2,2)*.12+mountain)+n
      rect(x,y,1,h,colors[i])
      if(i===0&&rand()<.4)rect(x,y+1,1,3,'#ffffff35')
    }
  }
  function pine(x,y,size,c,lite) {
    rect(x-1,y-size,2,size,c)
    for(let j=0;j<4;j++){
      const dy=y-size+j*size*.19, r=(.091+j*.035)*size
      poly(c,x,dy-1,x+r,dy+size*.34,x-r,dy+size*.34)
      if(lite)poly(lite,x,dy+1,x-1,dy+size*.25,x-r+1,dy+size*.32)
    }
  }
  for(let row=0;row<3;row++) {
    for(let x=-3;x<w+4;x+=2) {
      const t=x/w
      const h1=h*(.82+row*.11-.19*(Math.abs(t-.51)*2)**2+.055*Math.sin(t*19+row*2)+.03*Math.sin(t*11+row))
      const c=colors[row+3]
      rect(x,h1,2,h,c)
      pine(x,h1+2,3+rand()*(9+row*5),c)
    }
  }
  for(let i=0;i<24;i++){
    const x=rand()**2*w*.28
    const size=(1-x/(w*.3))*(.12+rand()*.48)*h
    pine(i%2?x:w-x,h+7,size,colors[5],colors[4])
  }
  function bush(x,y,r) {
    oval(x,y,r,r,colors[6])
    oval(x,y-r*.3,r-1,Math.round(r*.78),colors[5])
    for(let i=0;i<17;i++)rect(x+rand()*r*1.5-r*.75,y-r*rand()*.76,2,1,rand()<.55?colors[4]:colors[6])
  }
  for(let x=-5;x<w+8;x+=6) {
    const offset=(Math.abs(x/w-.5)*2)**3
    if(offset>.11||rand()<.1)bush(x,h+10-Math.round(offset*21),7+Math.round(rand()*8))
  }
  if(!night)for(const [x,y] of [[.26,.237],[.277,.21],[.64,.31],[.66,.34],[.675,.29]]) {
    rect(x*w,y*h,2,1,'#417893'); rect(x*w-1,y*h-1,1,1,'#417893'); rect(x*w+2,y*h-1,1,1,'#417893')
  }
}

const ink='#192b37', pale='#fff3d4'
export function drawSprite(canvas, type, seed, season=0, bare=false) {
  season=[0,1,2,3,0,2,1,3,0,1,0,2][season]??0
  const {rect:r,oval:o,poly:p,ctx}=painter(canvas,68,70)
  const rand=randomSource(seed*89+701)
  function box(x,y,w,h,c,edge=ink){
    r(x+2,y,w-4,h,edge);r(x+1,y+1,w-2,h-2,edge);r(x,y+2,w,h-4,edge)
    r(x+2,y+2,w-4,h-4,c)
  }
  if(!bare){
    // Floating turf, exposed stone and hanging vines.
    const grass=[['#285435','#4a9d35','#87ce38','#b6ea52'],['#1c5843','#33945b','#79c84a','#b1ed64'],['#824626','#cd732a','#f5a12e','#ffe061'],['#39305f','#775794','#ab7ac9','#e19bf5']][season]
    p(ink,3,41,10,37,22,35,48,35,58,37,65,41,65,49,61,51,58,56,52,57,50,61,43,61,41,65,35,65,32,68,28,68,26,65,19,64,16,60,12,59,10,54,6,54,5,50,3,50)
    p('#684135',5,45,61,45,58,52,56,54,51,55,48,59,41,59,39,63,34,63,31,66,29,66,27,63,21,62,18,58,14,57,11,52,7,52)
    p('#965137',6,46,36,46,33,56,30,62,28,62,25,59,20,59,17,56,14,55,11,50)
    for(let i=0;i<70;i++){
      const x=9+Math.floor(rand()*48), y=48+Math.floor(rand()*(13-Math.abs(x-32)*.47))
      r(x,y,1+Math.round(rand()*2),rand()<.7?1:2,rand()<.5?'#4a3032':x<33?'#d58344':'#9d5836')
    }
    for(let i=0;i<7;i++){
      const x=[8,14,20,38,45,53,59][i]
      const n=3+Math.floor(rand()*12)
      r(x,47,2,n,grass[0])
      for(let y=47;y<47+n;y+=3)r(x+(y%2?-1:0),y,2,2,grass[1])
    }
    o(33.5,42,30,8,ink);o(33.5,42,29,7,grass[0]);o(33.5,41,28,6,grass[1])
    o(33.5,40,27,5,grass[3]);o(33.5,41,26,4,grass[2])
    for(let x=6;x<61;x+=2){
      const y=45-(Math.abs(x-33)/13)**2
      r(x,y,2,1+Math.floor(rand()*3),grass[1]);r(x,y,2,Math.round(rand()*2),grass[3])
      if(rand()>.8) r(x,y+3,2,2,grass[0])
    }
    o(34,40,16,3,grass[1]);o(34,40,13,2,grass[0])
    for(const x of [9,13,53,58]){
      const y=(x===9||x===58)?39:41
      const n=Math.round(rand()*4)+2
      r(x,y-n,1,n+1,grass[0]);r(x-2,y-2,2,2,grass[1]);r(x+1,y-3,2,2,grass[1])
      if(rand()<.7){r(x-1,y-n,3,1,seed%2?'#ff9043':'#fffef4');r(x,y-n-1,1,3,'#fffef4');r(x,y-n,1,1,'#ffbc28')}
    }
  } else {ctx.translate(-7,4);ctx.scale(1.2,1.2)}
  function monitor(){
    box(25,32,18,8,'#aea596')
    box(16,9,36,27,'#d2c5b0')
    r(18,11,29,21,'#fff1cd');r(19,11,28,1,'white');r(49,14,1,18,'#8d8076')
    box(19,12,27,19,'#3274ab')
    r(22,15,21,13,'#58c2e6');r(22,15,21,2,'#98eeff');r(22,17,2,6,'#8ce4f5')
    r(27,19,2,4,ink);r(36,19,2,4,ink)
    r(30,24,5,1,ink);r(29,23,1,1,ink);r(35,23,1,1,ink)
    r(39,32,5,1,ink);r(46,31,2,2,'#3cb545')
    r(20,32,7,1,'#968b7b')
    p(ink,21,36,44,36,47,42,17,42);r(20,41,26,2,ink);r(21,38,22,3,'#ffefd8')
    for(let x=22;x<43;x+=3)r(x,39,2,1,'#887770')
  }
  function tower(){
    r(32,3,2,12,ink)
    p(ink,33,3,46,3,44,6,46,10,33,9)
    r(34,4,9,4,'#fa5543');r(34,4,8,1,'#ffa055')
    box(21,19,26,22,'#c3c4c1')
    r(24,23,13,16,'#fff0c9');r(40,23,5,16,'#8b91a3')
    for(const [x,y] of [[26,26],[31,24],[24,34],[36,27],[38,36],[41,29],[27,30]]) r(x,y,3,1,'#a68c79')
    box(17,18,34,7,'#ffd47d')
    p(ink,15,22,15,19,20,17,31,7,36,7,48,17,53,19,53,22)
    p('#2f66b3',19,19,32,9,35,9,49,19)
    p('#60b9ff',20,18,32,9,34,9,30,18)
    r(21,18,25,1,'#498fed')
    for(const x of [18,43]) {
      box(x,27,8,14,'#aaaeb6');r(x+2,29,2,10,'#f6e5c7')
      r(x-1,25,10,6,ink);r(x,26,3,3,pale);r(x+6,26,2,3,pale)
    }
    box(28,30,12,12,'#7f452f');r(30,29,8,2,ink);r(31,32,2,8,'#cd7242');r(35,32,1,8,ink);r(36,36,2,2,'#ffcb43')
    r(32,25,3,3,ink)
  }
  function gear(x,y,s,colors){
    const [lo,mid,hi]=colors
    for(let l=0;l<4;l++){
      const d=[0,2,2,3][l], a=[ink,lo,mid,hi][l], cy=y-(l>=2?2:0)
      for(let j=-s;j<=s;j++)for(let i=-s;i<=s;i++){
        const radius=Math.hypot(i,j)
        const theta=Math.atan2(j,i)
        const distance=Math.abs(Math.sin(theta*4))
        if(radius<s*(distance<.46-d*.056?1:.78)-d && radius>s*.22+d*.54 && (l!==3||j<0&&i+j<-4))r(x+i,cy+j,1,1,a)
      }
    }
    o(x,y-2,Math.round(s*.32),Math.round(s*.32),ink);o(x,y-2,Math.round(s*.21),Math.round(s*.21),'#ffefb5')
  }
  function gears(){ gear(30,25,18,['#a55825','#ffa62a','#ffe375']);gear(46,33,10,['#5b7293','#a4bad1','#edf5ff']) }
  function book(){
    box(19,9,30,33,'#6d409f')
    box(19,31,31,11,'#f7cd91');r(23,33,23,4,'#fff3c8');r(25,36,21,1,'#dfac73')
    r(22,38,26,1,'#c08861');r(21,40,28,1,'#7249b2')
    box(18,7,33,28,'#7c45b6');r(21,9,28,20,'#aa76eb');r(25,10,22,20,'#8d53d6')
    r(20,11,3,19,'#d490ff');r(23,9,2,22,'#522a75')
    for(const [x,y] of [[20,10],[20,26],[43,9],[43,28]]){r(x,y,5,3,ink);r(x,y,4,2,'#ffc841')}
    r(46,10,2,4,'#ffe684');r(46,25,2,5,'#ffe684')
    p(ink,36,13,43,20,36,27,29,20);p('#ffcc48',36,14,41,20,36,25,31,20)
    r(35,18,3,4,'#fffbc5');r(27,34,7,10,ink);r(28,34,5,9,'#f75c53');r(30,42,1,2,ink)
  }
  function db(){
    for(let j=2;j>=0;j--){
      const y=13+j*9
      o(34,y+7,16,6,ink);r(18,y,33,8,ink)
      o(34,y+6,14,5,'#4866a2');r(20,y,29,7,'#517eb6')
      r(20,y,24,7,'#88b9e6');o(33,y+5,13,4,'#88b9e6')
      r(22,y,4,8,'#d0f6ff');r(28,y+2,2,7,'#b6e5fa')
      r(41,y+4,6,3,ink);r(42,y+5,2,1,'#65ff92')
      o(34,y,16,6,ink);o(34,y,14,4,'#c3eaff')
      o(34,y-1,12,3,'#eefaff');o(35,y-1,10,2,'#b8dcf7')
    }
  }
  function chest(){
    box(16,19,36,23,'#b5572e');r(18,22,32,14,'#dd7741')
    box(16,15,36,16,'#f29434');r(19,18,30,3,'#ffc048')
    for(const x of [20,43]){r(x,16,5,24,ink);r(x+1,17,3,22,'#ffce58')}
    box(28,25,12,11,'#ffc445');r(33,28,2,4,ink)
  }
  function sprout(){
    box(20,30,28,11,'#b55832');box(18,25,32,9,'#eb9045')
    r(24,27,17,2,'#ffd592');r(32,16,4,10,ink)
    for(let i=0;i<2;i++){
      const x=i?35:16,y=i?5:10
      box(x,y,18,12,'#51bb49');r(x+3,y+2,12,3,'#b7f455')
      r(i?34:29,y+7,5,7,ink);r(i?36:28,y+6,4,5,'#449b35')
    }
  }
  function envelope(){
    box(15,14,38,26,'#ffb342');r(17,16,34,20,'#ffda77')
    p(ink,16,16,52,16,34,32);p('#fff1bd',19,16,49,16,34,29)
    r(32,28,5,5,'#d85540')
  }
  function portal(){
    o(34,24,16,18,ink);o(34,24,14,16,'#8f64d9');o(34,25,11,14,'#d499f8');o(34,26,9,13,'#6139ac')
    o(34,27,6,10,'#39275c');box(15,36,38,7,'#c5c0d7')
    for(const [x,y] of [[31,13],[42,25],[24,22],[35,31]]){r(x-2,y,5,1,pale);r(x,y-2,1,5,pale)}
  }
  function scroll(){
    box(22,10,25,30,'#ffe5b4')
    box(17,8,32,9,'#f5b25d');box(18,34,32,8,'#f5b25d')
    for(let i=0;i<4;i++)r(27,19+i*4,15-(i%2)*6,2,'#aa6036')
  }
  function flag(){
    box(21,36,26,6,'#8895b0');r(27,8,4,30,ink);r(28,8,1,28,'#fcdb80')
    p(ink,29,8,54,8,50,16,54,25,29,25);p('#ed6240',31,10,51,10,47,16,51,23,31,23)
    r(31,10,19,2,'#ffae50');r(36,15,6,2,pale);r(38,13,2,6,pale)
  }
  function pip(){
    r(33,6,3,10,ink)
    box(31,3,7,7,'#fca631')
    box(21,28,26,12,'#8bb6d0')
    box(16,13,36,20,'#f5f9ff')
    r(18,23,32,7,'#b7dbe1')
    box(20,16,28,14,'#184563')
    for(const x of [25,40]){r(x,20,3,5,'#7bfce9');r(x,20,3,1,'white')}
    r(32,25,4,1,'#7bfce9');r(31,24,1,1,'#7bfce9');r(36,24,1,1,'#7bfce9')
    box(12,19,6,10,'#ffa021');box(50,19,6,10,'#ffa021')
    r(26,33,16,5,'#ecf9fc');r(32,34,5,3,'#24b78a')
    box(21,38,10,5,'#6879a2');box(37,38,10,5,'#6879a2')
  }
  function star(){
    p(ink,34,4,40,15,55,18,44,29,47,42,34,36,21,42,24,29,13,18,28,15)
    p('#ffc139',34,8,39,17,51,19,42,28,44,39,34,33,24,39,26,28,17,19,30,17)
    p('#fff986',34,8,35,16,29,19,19,20,30,17)
    r(28,22,2,5,ink);r(38,22,2,5,ink);r(32,28,4,1,ink)
  }
  const tiles={monitor,tower,gears,book,db,chest,sprout,envelope,portal,scroll,flag,pip,star}
  tiles[type]()
}

