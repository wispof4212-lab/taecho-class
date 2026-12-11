/* Green OMROPRO Korean form: answer panels 1–20, 21–34, 35–45.
   Local only. Candidate geometry is registered independently for each panel. */
((root) => {
  'use strict';
  const W = 400, H = 1300;
  // Coordinates relative to the entire printed panel, not to the camera crop.
  const grids = [
    {count:20, x:182, dx:45.9, drift:0.36, y:104, dy:61.25, slope:-0.36},
    {count:14, x:184.5, dx:45.4, drift:0.00, y:104, dy:61.12, slope:0.23},
    {count:11, x:183.5, dx:45.6, drift:-0.18, y:155, dy:60.02, slope:0.38},
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const median=(a)=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)];};

  function fitLine(points, tolerance) {
    if (points.length<12) return null;
    let best=[], cost=Infinity;
    const step=Math.max(1,Math.floor(points.length/11));
    for(let i=0;i<points.length;i+=step) for(let j=i+step*3;j<points.length;j+=step) {
      const a=points[i],b=points[j],m=(b[1]-a[1])/(b[0]-a[0]),c=a[1]-m*a[0];
      if(!Number.isFinite(m)||Math.abs(m)>.50) continue;
      const hits=[];let err=0;
      for(const p of points) {const d=Math.abs(p[1]-m*p[0]-c);if(d<=tolerance){hits.push(p);err+=d;}}
      if(hits.length>best.length || (hits.length===best.length&&err<cost)){best=hits;cost=err;}
    }
    if(best.length<points.length*.49 || best.at(-1)[0]-best[0][0]<(points.at(-1)[0]-points[0][0])*.60) return null;
    let x=0,y=0,xx=0,xy=0;
    for(const [a,b] of best){x+=a;y+=b;xx+=a*a;xy+=a*b;}
    const n=best.length, m=(n*xy-x*y)/(n*xx-x*x);
    return [m,(y-m*x)/n];
  }
  function cross(a,b) {
    const x=(b[0]*a[1]+b[1])/(1-a[0]*b[0]);
    return [x,a[0]*x+a[1]];
  }
  function mapper([a,b,c,d]) {
    const dx1=b[0]-c[0], dx2=d[0]-c[0], dx3=a[0]-b[0]+c[0]-d[0];
    const dy1=b[1]-c[1], dy2=d[1]-c[1], dy3=a[1]-b[1]+c[1]-d[1];
    const k=dx1*dy2-dx2*dy1;
    if(Math.abs(k)<1) return null;
    const g=(dx3*dy2-dx2*dy3)/k, h=(dx1*dy3-dx3*dy1)/k;
    return (x,y)=>{
      const u=x/W,v=y/H,z=1+g*u+h*v;
      return [(a[0]+(b[0]*(1+g)-a[0])*u+(d[0]*(1+h)-a[0])*v)/z,
        (a[1]+(b[1]*(1+g)-a[1])*u+(d[1]*(1+h)-a[1])*v)/z];
    };
  }

  function boxes(p,w,h,cut,[rg,rb]) {
    const n=w*h, raw=new Uint8Array(n), ids=new Int32Array(n), queue=new Int32Array(n), out=[];
    for(let i=0;i<n;i++){
      const j=i*4,r=p[j],g=p[j+1],b=p[j+2];
      const gr=g-r+rg,br=b-r+rb;
      raw[i]=(gr>=cut && (br>=cut*.20 || gr-br>=cut*.10) && g>30)?1:0;
    }
    // One pixel dilation each side closes small breaks from JPEG/printing.
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
      const i=y*w+x;
      if(raw[i]||raw[i-1]||raw[i+1]||raw[i-w]||raw[i+w]) ids[i]=-1;
    }
    let id=0;
    for(let i=0;i<n;i++){
      if(ids[i]!==-1)continue;
      id++;ids[i]=id;queue[0]=i;
      let hq=0,tq=1,x0=w,y0=h,x1=0,y1=0;
      while(hq<tq){
        const s=queue[hq++], y=Math.floor(s/w),x=s-y*w;
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        let v=s-1;if(ids[v]===-1){ids[v]=id;queue[tq++]=v;}
        v=s+1;if(ids[v]===-1){ids[v]=id;queue[tq++]=v;}
        v=s-w;if(ids[v]===-1){ids[v]=id;queue[tq++]=v;}
        v=s+w;if(ids[v]===-1){ids[v]=id;queue[tq++]=v;}
      }
      const bw=x1-x0,bh=y1-y0;
      if(tq<400 || bw<w*.095 || bw>w*.30 || bh<h*.52 || bh>h*.98 || bh/bw<2.3 || bh/bw>5.75)continue;
      const top=[],bottom=[],left=[],right=[];
      for(let x=Math.ceil(x0+bw*.23);x<x1-bw*.23;x+=2){
        let a=y0,b=y1;while(a<=y1&&ids[a*w+x]!==id)a++;while(b>=y0&&ids[b*w+x]!==id)b--;
        if(a<=b){top.push([x,a]);bottom.push([x,b]);}
      }
      for(let y=Math.ceil(y0+bh*.19);y<y1-bh*.19;y+=3){
        let a=x0,b=x1;while(a<=x1&&ids[y*w+a]!==id)a++;while(b>=x0&&ids[y*w+b]!==id)b--;
        if(a<=b){left.push([y,a]);right.push([y,b]);}
      }
      const tol=Math.max(2.7,w*.003), L=[top,bottom,left,right].map(a=>fitLine(a,tol));
      if(L.some(x=>!x))continue;
      const [t,b,l,r]=L,corners=[cross(t,l),cross(t,r),cross(b,r),cross(b,l)];
      if(corners.some(([x,y])=>x<0||y<0||x>=w||y>=h))continue;
      if(corners[1][0]-corners[0][0]<bw*.69||corners[2][0]-corners[3][0]<bw*.69)continue;
      const map=mapper(corners);
      if(map)out.push({x:(x0+x1)/2,y0,y1,bw,bh,map});
    }
    return out.sort((a,b)=>a.x-b.x);
  }

  function readPanel(panel, cfg, pixels, width, height, [rg,rb]) {
    const p=panel.map;
    function rgb(x,y) {
      const [u,v]=p(x,y),j=(clamp(Math.round(v),0,height-1)*width+clamp(Math.round(u),0,width-1))*4;
      return [pixels[j],pixels[j+1],pixels[j+2]];
    }
    const reds=[[-9,0],[9,0],[0,-9],[0,9],[-6,-6],[6,-6],[-6,6],[6,6],[-5,0],[5,0]];
    const redPixel=(r,g,b)=>r-g-rg>=10&&r-b-rb>=7;
    function red(x,y){
      let f=0;for(const [a,b] of reds){
        const [r,g,bv]=rgb(x+a,y+b);
        if(redPixel(r,g,bv))f++;
      }return f;
    }
    function xy(j,k){return [cfg.x+k*cfg.dx+j*cfg.drift,cfg.y+j*cfg.dy+k*cfg.slope];}
    let shift=[0,0],fit=-1;
    for(let sy=-8;sy<=8;sy+=4) for(let sx=-8;sx<=8;sx+=4){
      let score=-.04*(Math.abs(sx)+Math.abs(sy));
      for(let j=0;j<cfg.count;j++)for(let k=0;k<5;k++){
        const [x,y]=xy(j,k);score+=red(x+sx,y+sy);
      }
      if(score>fit){fit=score;shift=[sx,sy];}
    }
    let printed=0, validRows=0;
    const result=[];
    for(let j=0;j<cfg.count;j++){
      const scores=[],evidence=[];
      for(let k=0;k<5;k++){
        let [x,y]=xy(j,k);x+=shift[0];y+=shift[1];evidence.push(red(x,y));
        const tone=(a,b)=>{const [r,g,bv]=rgb(a,b);return (r+g+bv)/3;};
        const bg=median([[0,-22],[0,22],[19,0],[-19,0],[-14,-16],[14,-16],[-14,16],[14,16]].map(([a,b])=>tone(x+a,y+b)));
        const threshold=Math.min(132,bg*.69,bg-30);
        let ink=0,total=0;
        for(let a=-10;a<=10;a+=2)for(let b=-10;b<=10;b+=2){
          if(a*a+b*b>107)continue;
          const [r,g,bv]=rgb(x+a,y+b);
          const dark=(r+g+bv)/3;
          if(dark<threshold&&(!redPixel(r,g,bv)||dark<bg*.40))ink++;
          total++;
        }
        scores.push(ink/total);
      }
      const ev=evidence.filter(v=>v>0).length;
      printed+=ev;if(ev>=2)validRows++;
      const order=[0,1,2,3,4].sort((a,b)=>scores[b]-scores[a]);
      const first=scores[order[0]], second=scores[order[1]];
      if(first>=.21&&first-second>=.16&&second<.21)result.push({value:order[0]+1,state:'read'});
      else if(first<.09 && ev>=2)result.push({value:null,state:'blank'});
      else result.push({value:null,state:'review', candidates:order.filter(k=>scores[k]>=.09).map(k=>k+1)});
    }
    return {result,printed,validRows};
  }

  // Pure pixel function is also exercised in offline regression tests.
  function scanPixels({data,width,height}) {
    if(width<700||height<350||width/height<1.15||width/height>2.35)return null;
    const rg=[],rb=[];
    for(let y=Math.floor(height*.10);y<height*.90;y+=17)for(let x=Math.floor(width*.09);x<width*.93;x+=19){
      const i=(y*width+x)*4,r=data[i],g=data[i+1],b=data[i+2];
      if(Math.min(r,g,b)>80&&Math.max(r,g,b)-Math.min(r,g,b)<60){rg.push(r-g);rb.push(r-b);}
    }
    const tint=rg.length>25?[median(rg),median(rb)]:[0,0];
    let best=null;
    for(const cutoff of [10,7,15,5]){
      const c=boxes(data,width,height,cutoff,tint);
      for(let i=0;i<c.length-2;i++) for(let j=i+1;j<c.length-1;j++) for(let k=j+1;k<c.length;k++){
        const a=c[i],b=c[j],d=c[k], g1=b.x-a.x,g2=d.x-b.x;
        if(Math.abs(g1-g2)>.25*Math.max(g1,g2)||g1<width*.125||g1>width*.31)continue;
        if([b,d].some(z=>Math.abs(z.y0-a.y0)>height*.11||Math.abs(z.y1-a.y1)>height*.12||Math.abs(z.bw-a.bw)>a.bw*.36))continue;
        const results=[a,b,d].map((s,m)=>readPanel(s,grids[m],data,width,height,tint));
        if(results.some((r,m)=>r.printed<grids[m].count*1.60||r.validRows<grids[m].count*.56))continue;
        const score=results.reduce((s,r)=>s+r.printed+2*r.validRows,0);
        if(!best||score>best.score)best={items:results.flatMap(z=>z.result),score};
      }
      if(best&&best.score>225)break;
    }
    return best;
  }

  async function fromFile(file) {
    if(!file||file.size===0)throw new Error('사진 파일을 한 장 올려 주세요.');
    if(file.size>24*1024*1024)throw new Error('24MB 이하 사진을 올려 주세요.');
    let image, url;
    try{
      if(typeof createImageBitmap==='function'){
        try{image=await createImageBitmap(file);}catch{/* fall back to the browser image decoder */}
      }
      if(!image){
        url=URL.createObjectURL(file);image=new Image();
        await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});
      }
    }catch{
      if(url)URL.revokeObjectURL(url);
      throw new Error('사진을 열 수 없어요. JPG, PNG 또는 WEBP로 저장한 뒤 다시 올려 주세요.');
    }
    try{
      let best=null;
      for(const angle of (image.width>=image.height?[0,180,270,90]:[270,90,0,180])){
        const a=angle%180!==0, ow=a?image.height:image.width,oh=a?image.width:image.height;
        if(ow/oh<1.15||ow/oh>2.35)continue;
        // Limit canvas RAM for recent phone cameras without undersampling bubbles.
        const canvas=document.createElement('canvas'),s=Math.min(1,1450/ow);
        canvas.width=Math.round(ow*s);canvas.height=Math.round(oh*s);
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.scale(canvas.width/ow,canvas.height/oh);
        if(angle===90){ctx.translate(ow,0);ctx.rotate(Math.PI/2);}
        else if(angle===180){ctx.translate(ow,oh);ctx.rotate(Math.PI);}
        else if(angle===270){ctx.translate(0,oh);ctx.rotate(-Math.PI/2);}
        ctx.drawImage(image,0,0);
        const r=scanPixels(ctx.getImageData(0,0,canvas.width,canvas.height));
        if(r&&(!best||r.score>best.score))best={...r,angle};
        canvas.width=canvas.height=1;
        if(best&&best.score>=225)break;
      }
      if(!best)throw new Error('초록색 국어 OMR의 답안 영역을 찾지 못했어요. 답안지 전체가 잘리지 않게, 밝은 곳에서 평평하게 놓고 다시 찍어 주세요.');
      return best;
    }finally{image.close?.();if(url)URL.revokeObjectURL(url);}
  }
  const api={scanPixels,fromFile};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TaechoOmr28Reader=api;
})(typeof globalThis!=='undefined'?globalThis:this);
