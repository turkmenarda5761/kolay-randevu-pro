const fs = require('fs'), path = require('path'), zlib = require('zlib');
const distSeg = (px,py,ax,ay,bx,by) => { const vx=bx-ax,vy=by-ay,wx=px-ax,wy=py-ay,c1=vx*wx+vy*wy; if(c1<=0)return Math.hypot(px-ax,py-ay); const c2=vx*vx+vy*vy; if(c2<=c1)return Math.hypot(px-bx,py-by); const t=c1/c2; return Math.hypot(px-(ax+t*vx),py-(ay+t*vy)); };
const distRR = (px,py,cx,cy,hw,hh,r) => { const qx=Math.abs(px-cx)-(hw-r),qy=Math.abs(py-cy)-(hh-r); return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r; };
const distArc = (px,py,cx,cy,r) => { const dx=px-cx,dy=py-cy,a=Math.atan2(dy,dx); return (a>=-Math.PI/2&&a<=Math.PI/2)?Math.abs(Math.hypot(dx,dy)-r):Math.min(Math.hypot(px-cx,py-(cy-r)),Math.hypot(px-cx,py-(cy+r))); };
const ct=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);ct[n]=c>>>0;}
const crc=b=>{let c=0xffffffff;for(let i=0;i<b.length;i++)c=ct[(c^b[i])&0xff]^(c>>>8);return(c^0xffffffff)>>>0;};
const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length,0);const tb=Buffer.from(t,'ascii'),cb=Buffer.alloc(4);cb.writeUInt32BE(crc(Buffer.concat([tb,d])),0);return Buffer.concat([l,tb,d,cb]);};
function makePng(S){
  const raw=Buffer.alloc(S*(1+S*4)), edge=1.5*(256/S);
  for(let py=0;py<S;py++){const rs=py*(1+S*4);raw[rs]=0;for(let px=0;px<S;px++){
    const x=(px+0.5)*256/S, y=(py+0.5)*256/S;
    const a=Math.max(0,Math.min(1,(0.5*256/S-distRR(x,y,128,128,118,118,48))/(256/S)));if(a<=0)continue;
    const t=(x+y)/512;let r=Math.round(79+(124-79)*t),g=Math.round(70+(58-70)*t),b=Math.round(229+(237-229)*t);
    const dg=Math.hypot(x-202,y-54)-24;if(dg<edge){const ga=Math.max(0,Math.min(1,(0.5*256/S-dg)/(256/S)));r=Math.round(r*(1-ga)+251*ga);g=Math.round(g*(1-ga)+191*ga);b=Math.round(b*(1-ga)+36*ga);}
    const dc=Math.min(distSeg(x,y,192,54,199,62),distSeg(x,y,199,62,213,46))-3;if(dc<edge){const ca=Math.max(0,Math.min(1,(0.5*256/S-dc)/(256/S)));r=Math.round(r*(1-ca)+30*ca);g=Math.round(g*(1-ca)+27*ca);b=Math.round(b*(1-ca)+75*ca);}
    const dk=Math.min(distSeg(x,y,58,78,58,182),distSeg(x,y,108,78,60,130),distSeg(x,y,74,116,110,182))-10.5;
    const dr=Math.min(distSeg(x,y,138,78,138,182),distSeg(x,y,138,78,168,78),distSeg(x,y,138,132,168,132),distArc(x,y,168,105,27),distSeg(x,y,166,132,196,182))-10.5;
    const dt=Math.min(dk,dr);if(dt<edge){const ta=Math.max(0,Math.min(1,(0.5*256/S-dt)/(256/S)));r=Math.round(r*(1-ta)+255*ta);g=Math.round(g*(1-ta)+255*ta);b=Math.round(b*(1-ta)+255*ta);}
    const i=rs+1+px*4;raw[i]=r;raw[i+1]=g;raw[i+2]=b;raw[i+3]=Math.round(a*255);
  }}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(S,0);ih.writeUInt32BE(S,4);ih[8]=8;ih[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]);
}
const p256=makePng(256),hdr=Buffer.from([0,0,1,0,1,0,0,0,0,0,1,0,32,0]),sz=Buffer.alloc(4),off=Buffer.alloc(4);
sz.writeUInt32LE(p256.length,0);off.writeUInt32LE(22,0);
const pd=path.join(process.cwd(),'public');if(!fs.existsSync(pd))fs.mkdirSync(pd);
fs.writeFileSync(path.join(pd,'icon.ico'),Buffer.concat([hdr,sz,off,p256]));
const resDir=path.join(process.cwd(),'android','app','src','main','res');
if(fs.existsSync(resDir)){
  fs.rmSync(path.join(resDir,'mipmap-anydpi-v26'),{recursive:true,force:true});
  for(const [f,s] of [['mipmap-mdpi',48],['mipmap-hdpi',72],['mipmap-xhdpi',96],['mipmap-xxhdpi',144],['mipmap-xxxhdpi',192]]){
    const d=path.join(resDir,f);if(!fs.existsSync(d))fs.mkdirSync(d,{recursive:true});
    const b=makePng(s);
    fs.writeFileSync(path.join(d,'ic_launcher.png'),b);
    fs.writeFileSync(path.join(d,'ic_launcher_round.png'),b);
  }
}
console.log('TUM PC VE ANDROID IKONLARI HAZIR!');
