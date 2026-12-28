'use strict';
// วาด QR Code เอง (QR รุ่น 4 ระดับ M ใส่ข้อความได้ไม่เกิน 62 ตัว) จะได้ไม่ต้องพึ่งเว็บอื่น
window.MNGQR=text=>{
  const N=33, bytes=[...new TextEncoder().encode(text)];
  if (bytes.length>62) throw Error('ลิงก์ยาวเกินไป');
  const bits=[], put=(v,n)=>{while (n--) bits.push(v>>n&1);};
  put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,Math.min(4,512-bits.length));
  while (bits.length%8) bits.push(0);
  const data=[];for (let i=0;i<bits.length;i+=8) data.push(parseInt(bits.slice(i,i+8).join(''),2));
  for (let pad=0xEC;data.length<64;pad^=0xFD) data.push(pad);
  const mul=(a,b)=>{let r=0;for (;b;b>>=1) {if (b&1) r^=a;a=a<<1^(a>>7)*0x11D;}return r;};
  let gen=[1];
  for (let i=0,root=1;i<18;i++,root=mul(root,2)) {
    const next=[...gen,0];gen.forEach((c,j)=>{next[j+1]^=mul(c,root);});gen=next;
  }
  const blocks=[data.slice(0,32),data.slice(32)].map(block=>{
    const rest=[...block,...Array(18).fill(0)];
    for (let i=0;i<32;i++) {const f=rest[i];gen.forEach((c,j)=>{rest[i+j]^=mul(c,f);});}
    return {block,ecc:rest.slice(32)};
  });
  const words=[];
  for (let i=0;i<32;i++) for (const b of blocks) words.push(b.block[i]);
  for (let i=0;i<18;i++) for (const b of blocks) words.push(b.ecc[i]);
  const grid=Array.from({length:N},()=>Array(N).fill(null));
  const set=(x,y,v)=>{if (x>=0 && y>=0 && x<N && y<N) grid[y][x]=v?1:0;};
  for (const [cx,cy] of [[3,3],[N-4,3],[3,N-4]]) for (let y=-4;y<=4;y++) for (let x=-4;x<=4;x++) {
    const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2 && d!==4);
  }
  for (let y=-2;y<=2;y++) for (let x=-2;x<=2;x++) set(26+x,26+y,Math.max(Math.abs(x),Math.abs(y))!==1);
  for (let i=8;i<N-8;i++) {set(i,6,i%2===0);set(6,i,i%2===0);}
  // Format: level M (00) with mask 0.
  let rem=0;for (let i=0;i<10;i++) rem=rem<<1^(rem>>9)*0x537;
  const format=(0<<10|rem)^0x5412, f=i=>format>>i&1;
  for (let i=0;i<=5;i++) set(8,i,f(i));
  set(8,7,f(6));set(8,8,f(7));set(7,8,f(8));
  for (let i=9;i<15;i++) set(14-i,8,f(i));
  for (let i=0;i<8;i++) set(N-1-i,8,f(i));
  for (let i=8;i<15;i++) set(8,N-15+i,f(i));
  set(8,N-8,1);
  let k=0;
  for (let right=N-1;right>0;right-=2) {
    if (right===6) right=5;
    for (let v=0;v<N;v++) for (const x of [right,right-1]) {
      const y=(right+1&2)===0?N-1-v:v;
      if (grid[y][x]!==null) continue;
      const bit=k<800?words[k>>3]>>7-(k&7)&1:0;k++;
      grid[y][x]=bit^((x+y)%2===0?1:0);
    }
  }
  let d='';grid.forEach((row,y)=>row.forEach((v,x)=>{if (v) d+=`M${x+4} ${y+4}h1v1h-1z`;}));
  return `<svg viewBox="0 0 ${N+8} ${N+8}" role="img" aria-label="QR Code เข้าห้อง" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${N+8}v${N+8}H0z"/><path fill="#1d1238" d="${d}"/></svg>`;
};
