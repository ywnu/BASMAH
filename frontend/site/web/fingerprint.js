(() => {
  const drawing = document.querySelector('.live-print');
  if (!drawing) return;
  const plate = drawing.closest('.plate');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Level sets of five separate ridge fields. Open arches traverse both sides,
  // loops fold back to the entering edge, and the whorl contains closed circuits.
  const patterns = [
    {type:'left', tilt:-.13, width:.82, height:1.01},
    {type:'whorl', tilt:.07, width:.90, height:.97},
    {type:'arch', tilt:-.05, width:.88, height:.93},
    {type:'right', tilt:.16, width:.80, height:1.03},
    {type:'tent', tilt:-.10, width:.84, height:.99}
  ];
  const cols = 121, rows = 151, cell = .016;
  const left = -(cols-1)*cell/2, top = -(rows-1)*cell/2;
  const pitch = .047;
  const clamp = t => Math.min(1,Math.max(0,t));
  const blend = (a,b,t) => a+(b-a)*t;
  function ridgeField(x,y,pattern) {
    const u = x*Math.cos(pattern.tilt)+y*Math.sin(pattern.tilt);
    const v = y*Math.cos(pattern.tilt)-x*Math.sin(pattern.tilt);
    const wobble = .010*Math.sin(9*u+5*v)+.005*Math.cos(12*v-3*u);
    const dx = u+.035*Math.sin(3*v+1);
    let phase;
    if (pattern.type==='arch' || pattern.type==='tent') {
      const tent = pattern.type==='tent';
      const center = dx+(tent ? .13 : -.09)*v;
      const peak = tent ? Math.exp(-2.7*Math.hypot(center,.03)) : Math.exp(-2.6*center*center);
      phase = .90-v-(tent ? .85 : .54)*peak*Math.exp(-.82*(v+.08)**2)+.08*u*v;
    } else {
      let core, floor;
      if (pattern.type==='whorl') {
        const c = dx-.06+.13*v;
        core = Math.hypot(c*(1+.10*v),(v+.14)*.87);
        floor = 1.34-.88*v-.35*u*u+.06*Math.sin(4*u);
      } else {
        const side = pattern.type==='left' ? 1 : -1;
        const along = side*dx-.08;
        const across = v+.20+.61*along+.13*Math.sin(3*along);
        // Distance to a half-line makes nested hairpins with two open legs.
        core = Math.hypot(Math.max(along,0)*1.16,across);
        floor = 1.19-.82*v-.17*side*u+.05*Math.sin(3*u);
      }
      // Basal ridges continue horizontally underneath the recurving field.
      const k = 23;
      phase = Math.min(core,floor)-Math.log1p(Math.exp(-k*Math.abs(core-floor)))/k;
    }
    return (phase+wobble)/pitch;
  }
  const fields = patterns.map(pattern=>Float32Array.from({length:cols*rows},(_,i)=>
    ridgeField(left+(i%cols)*cell,top+Math.floor(i/cols)*cell,pattern)));
  const grid = new Float32Array(cols*rows);
  function outline(a,b,t) {
    ctx.beginPath();
    const width=blend(a.width,b.width,t),height=blend(a.height,b.height,t),tilt=blend(a.tilt,b.tilt,t);
    for(let i=0;i<=120;i++) {
      const angle=i*Math.PI/60, sin=Math.sin(angle), cos=Math.cos(angle);
      const x=width*cos*(1+.065*sin+.017*Math.sin(3*angle)) + .045*sin*sin;
      const y=height*sin;
      const px=x*Math.cos(tilt)-y*Math.sin(tilt),py=y*Math.cos(tilt)+x*Math.sin(tilt);
      if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.closePath();ctx.clip();
  }

  // March each contour through the grid. Interpolating the fields lets open
  // ridges connect or split into closed curves during a change of pattern.
  const edges = [[0,1],[1,2],[3,2],[0,3]];
  const cornerX=[0,1,1,0], cornerY=[0,0,1,1], values=new Float32Array(4);
  function vertex(edge,level,x,y,move) {
    const [i,j]=edges[edge],f=(level-values[i])/(values[j]-values[i]);
    const px=x+cell*blend(cornerX[i],cornerX[j],f);
    const py=y+cell*blend(cornerY[i],cornerY[j],f);
    if(move)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  const crossings=[[],[0,3],[0,1],[3,1],[1,2],null,[0,2],[3,2],[3,2],[0,2],null,[1,2],[3,1],[0,1],[0,3],[]];
  function drawRidges() {
    ctx.beginPath();
    for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++) {
      const n=r*cols+c,x=left+c*cell,y=top+r*cell;
      const a=grid[n],b=grid[n+1],d=grid[n+cols],e=grid[n+cols+1];
      const min=Math.ceil(Math.min(a,b,d,e)),max=Math.floor(Math.max(a,b,d,e));
      if(min>max)continue;
      values[0]=a;values[1]=b;values[2]=e;values[3]=d;
      for(let level=min;level<=max;level++) {
        const mask=(a>level?1:0)|(b>level?2:0)|(e>level?4:0)|(d>level?8:0);
        let pairs=crossings[mask];
        if(!pairs)pairs=((a-level)*(e-level)>(b-level)*(d-level))?[0,1,2,3]:[0,3,1,2];
        for(let j=0;j<pairs.length;j+=2) {
          vertex(pairs[j],level,x,y,true);vertex(pairs[j+1],level,x,y,false);
        }
      }
    }
    ctx.stroke();
  }

  drawing.replaceChildren(canvas);
  const period=4050, hold=1450;
  let time=0, frame=0, last=0, painted=0, visible=true, lastPose='';
  function paint(force=false) {
    const i=Math.floor(time/period)%patterns.length, j=(i+1)%patterns.length;
    const fraction=clamp((time%period-hold)/(period-hold));
    const t=fraction*fraction*(3-2*fraction);
    const pose=i+'-'+t;
    if(!force && pose===lastPose)return;
    lastPose=pose;
    for(let k=0;k<grid.length;k++)grid[k]=blend(fields[i][k],fields[j][k],t);
    const scale=canvas.height/2.20;
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.save();outline(patterns[i],patterns[j],t);
    ctx.strokeStyle=getComputedStyle(drawing).color;ctx.lineWidth=.015;ctx.lineCap='round';
    drawRidges();ctx.restore();
  }
  function resize() {
    const height=Math.min(drawing.clientHeight,drawing.clientWidth*1.13);
    canvas.style.height=height+'px';canvas.style.width=height*.89+'px';
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.height=Math.max(1,Math.round(height*ratio));canvas.width=Math.max(1,Math.round(height*.89*ratio));
    paint(true);
  }
  function tick(now) {
    if(last)time=(time+now-last)%(period*patterns.length);
    last=now;
    if(now-painted>=32){paint();painted=now;}
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);last=0;
    if(!motion.matches && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(drawing);
  new MutationObserver(()=>paint(true)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(plate);
  plate.addEventListener('pointerenter',()=>paint(true));
  plate.addEventListener('pointerleave',()=>paint(true));
  motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  resize();sync();
})();
