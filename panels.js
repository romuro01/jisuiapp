// 漫画のページからコマを見つける (Workerとして動く)。
// 余白の帯を、傾きも試しながら探して紙面を2つに切ることを繰り返す。上から下、同じ段では右から左の順になる。
// 返す値: [{b:[左,上,幅,高さ], p:[[x,y],...]}] (0〜1)。見つからなければ空。
// コマの間が黒いページ (回想の場面など) は、明るさを逆にして同じ方法で探す。
function findPanels(L,w,h,rtl){
 const a=cutPanels(L,w,h,rtl);if(a.inv)return a;const g=darkBands(L,w,h);
 if(g&&!(a.length>1&&g.full<.93)){const b=cutPanels(L,w,h,rtl,g.cut);if(b.length>1&&(a.length<2||b.length>a.length)){b.black=true;return b}}
 // 分けられなかったか、ページの半分より大きなコマが残ったとき: 段の枠線を手がかりにした切り方も試す
 const big=l=>Math.max(0,...l.map(q=>q.b[2]*q.b[3]));if(a.length<2||big(a)>.5){const c=cutPanels(L,w,h,rtl,null,true);if(c.lined&&c.length>1&&(a.length<2||c.length>a.length||big(c)<big(a)-.12))return c}
 return a}
// ページの端から端まで続く黒い帯があるか調べる。黒いコマや枠線と間違えないよう、帯の太さも見る
function darkBands(L,w,h){
 const N=w*h,H=new Uint32Array(256);for(let i=0;i<N;i++)H[L[i]]++;let paper=255,black=0,s=0;while(paper>120&&(s+=H[paper])<N*.06)paper--;s=0;while(black<100&&(s+=H[black])<N*.02)black++;if(paper-black<90)return null;
 const T=black+(paper-black)*.38;let best=null;
 for(const rows of[true,false]){const D=rows?h:w,Q=rows?w:h;for(const k of[0,.008,-.008,.016,-.016,.026,-.026,.045,-.045,.07,-.07]){let run=0,sum=0;for(let c=Math.floor(D*.06);c<=D*.94;c++){let n=0,m=0;for(let t=2;t<Q-2;t+=3){const v=(c+k*(t-Q/2)+.5)|0;if(v<0||v>=D)continue;m++;if((rows?L[v*w+t]:L[t*w+v])<T)n++}const f=n/m;
   if(f>=.8){run++;sum+=f;continue}if(run>=D*.011&&run<=D*.065){const full=sum/run;if(!best||full>best.full)best={full,rows,k,c0:c-run,c1:c-1}}run=0;sum=0}}}
 if(!best)return null;const v=[],{rows,k,c0,c1}=best,Q=rows?w:h,D=rows?h:w;for(let c=c0+1;c<c1;c+=2)for(let t=2;t<Q-2;t+=5){const y=(c+k*(t-Q/2)+.5)|0;if(y>=0&&y<D)v.push(rows?L[y*w+t]:L[t*w+y])}v.sort((a,b)=>a-b);const mid=v[v.length>>1];
 return{full:best.full,cut:mid+Math.max(24,(paper-mid)*.24)}}
function cutPanels(L,w,h,rtl,dark,byLine){let used=false;
 const N=w*h,hist=new Uint32Array(256),edge=[];for(let i=0;i<N;i++)hist[L[i]]++;
 for(let x=0;x<w;x+=2)edge.push(L[2*w+x],L[(h-3)*w+x]);for(let y=0;y<h;y+=2)edge.push(L[y*w+2],L[y*w+w-3]);edge.sort((a,b)=>a-b);
 let paper=255,s=0;while(paper>120&&(s+=hist[paper])<N*.06)paper--;let black=0;s=0;while(black<100&&(s+=hist[black])<N*.02)black++;
 const inv=dark!=null||edge[edge.length>>1]<70,lit=dark??black+58,cut=paper-Math.max(40,(paper-black)*.27),ink=new Uint8Array(N);for(let i=0;i<N;i++)ink[i]=inv?(L[i]>lit?1:0):(L[i]<cut?1:0);
 // 黒い枠線2本に挟まれた細い余白は、にじんで灰色になる。両側より明るい筋なら余白として扱う
 if(!inv)for(let y=5;y<h-5;y++)for(let x=5,i=y*w+5;x<w-5;x++,i++){const v=L[i];if(v>=cut||v<paper*.42)continue;let a=v,b=v,c=v,d=v;for(let k=1;k<5;k++){if(L[i-k]<a)a=L[i-k];if(L[i+k]<b)b=L[i+k];if(L[i-k*w]<c)c=L[i-k*w];if(L[i+k*w]<d)d=L[i+k*w]}if(a<v-34&&b<v-34||c<v-34&&d<v-34)ink[i]=0}
 const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return Math.abs(a)/2};
 const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]};
 const clip=(p,A,B,C)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],u=A*a[0]+B*a[1]-C,v=A*b[0]+B*b[1]-C;if(u<=0)o.push(a);if(u<0&&v>0||u>0&&v<0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
 // 向き rows: 線は y=c+k*x、それ以外: x=c+k*y。多角形の内側に入る範囲を返す
 const span=(p,rows,k,c)=>{let lo=1e9,hi=-1e9;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ax=rows?a[0]:a[1],ay=rows?a[1]:a[0],bx=rows?b[0]:b[1],by=rows?b[1]:b[0],u=ay-k*ax-c,v=by-k*bx-c;if(u===0){lo=Math.min(lo,ax);hi=Math.max(hi,ax)}if(u<0&&v>0||u>0&&v<0){const t=u/(u-v),x=ax+(bx-ax)*t;lo=Math.min(lo,x);hi=Math.max(hi,x)}}return hi>lo?[Math.ceil(lo),Math.floor(hi)]:null};
 const at=(rows,k,c,t)=>{const v=(c+k*t+.5)|0;return rows?(v<0||v>=h||t<0||t>=w?0:ink[v*w+t]):(v<0||v>=w||t<0||t>=h?0:ink[t*w+v])};
 const hits=(rows,k,c,lo,hi,max)=>{let n=0;for(let t=lo;t<=hi;t++)if(at(rows,k,c,t)&&++n>max)return n;return n};
 const dk=inv?paper-(paper-black)*.4:black+(paper-black)*.5,frame=(rows,k,c,dir,lo,hi)=>{ // 枠線は濃い。薄いトーンの境目を枠線と間違えないよう、濃さも見る
  let b=0;for(let d=1;d<6;d++){let n=0;const e=c+dir*d;for(let t=Math.max(0,lo);t<=hi;t++){const v=(e+k*t+.5)|0;if(v<0||v>=(rows?h:w)||t>=(rows?w:h))continue;const l=L[rows?v*w+t:t*w+v];if(inv?l>dk:l<dk)n++}b=Math.max(b,n/(hi-lo+1))}return b};
 const inkIn=(p)=>{const b=box(p);let n=0;for(let y=Math.max(0,Math.ceil(b[1]));y<=Math.min(h-1,b[3]);y+=2){const r=span(p,true,0,y);if(r)for(let x=Math.max(0,r[0]);x<=Math.min(w-1,r[1]);x+=2)n+=ink[y*w+x]}return n*4};
 const KS=[0];for(const v of[.01,.02,.032,.045,.06,.08,.1,.125,.15,.18,.21,.25,.3])KS.push(v,-v);
 const split=(p,rows,k,c)=>rows?[clip(p,-k,1,c),clip(p,k,-1,-c)]:[clip(p,1,-k,c),clip(p,-1,k,-c)];
 const okPart=(p,rows)=>{if(p.length<3)return false;const b=box(p),d=rows?(b[3]-b[1])/h:(b[2]-b[0])/w;if(d>=.055&&area(p)>N*.012)return true;if(d<.008||inkIn(p)>N*.0035)return false;const q=tight(p);if(q.length<3)return true;const z=box(q);return rows?z[2]-z[0]<w*.25:z[3]-z[1]<h*.25}; // ページ番号のような小さな書き込みだけは切り離す
 function strict(p,rows,only){const D=rows?h:w,gm=rows?Math.max(2,D*.004):1.5;let best=null;
  const tryK=k=>{let a=1e9,b=-1e9;for(const q of p){const c=rows?q[1]-k*q[0]:q[0]-k*q[1];a=Math.min(a,c);b=Math.max(b,c)}
   let run=0;const end=Math.floor(b);for(let c=Math.ceil(a);c<=end+1;c++){let clear=false,r=null;if(c<=end&&(r=span(p,rows,k,c))){const len=r[1]-r[0]+1,T=rows?w:h,e0=r[0]<4?7:0,e1=r[1]>T-5?7:0;clear=len>24&&hits(rows,k,c,r[0]+e0,r[1]-e1,Math.max(1,len*.006))<=Math.max(1,len*.006)}
    if(clear){run++;continue}
    if(run>=gm&&c-run>a+3&&c<=end){const m=c-run/2-.5,q=span(p,rows,k,m);if(q){const mid=rows?m+k*w/2:m+k*h/2;if(!only||Math.abs(mid/D-.5)<.045){const A=frame(rows,k,c-run,-1,q[0],q[1]),B=frame(rows,k,c-1,1,q[0],q[1]),g=run/D;
     if(only||run>=Math.max(2,D*.003)&&A>.42&&B>.42||A>.75&&B>.75||g>.0075&&(A>.42||B>.42)&&A+B>.5||g>.013&&A>.12&&B>.12){const sc=Math.min(g,.03)*28+Math.min(A,.9)+Math.min(B,.9)-Math.abs(k)*.7;if(!best||sc>best.sc){const parts=split(p,rows,k,m);if(okPart(parts[0],rows)&&okPart(parts[1],rows))best={sc,k,m,parts}}}}}}
    run=0}};
  for(const k of KS){if(only&&Math.abs(k)>.03)continue;tryK(k)}if(best){const k=best.k;for(const d of[.005,-.005,.01,-.01])tryK(k+d)}return best}
 // 吹き出しや人物が余白をまたぐとき: 途中の1〜2か所がふさがっていても、残りが空いていて両側に枠線があれば切る
 function loose(p,rows){const D=rows?h:w,gm=Math.max(2,D*(rows?.004:.003)),S=6;let best=null;
  const cells=(k,c,r)=>{const n=Math.floor((r[1]-r[0]+1)/S);if(n<10)return null;const o=new Uint8Array(n);let bad=0;for(let i=0;i<n;i++){let x=0;for(let t=r[0]+i*S,e=t+S;t<e;t++)if(at(rows,k,c,t)){x=1;break}if(x){o[i]=1;if(++bad>n*.4)return null}}return o};
  // ふさがった所のすぐ外側に、帯の両側へ続く別の余白があれば、そこは隣の縦長コマ。切ってはいけない (o: 空いている側の向き)
  const wall=(k,c0,c1,t,o)=>{for(let e=1;e<18;e+=2)for(const q of[0,.05,-.05,.11,-.11]){let bad=0,line=0;for(let d=7;d<79&&bad<4;d+=3)for(const c of[c0-d,c1+d]){const x=Math.round(t+o*e+q*(c-c0));if(at(rows,k,c,x)||at(rows,k,c,x+o))bad++;for(let z=1;z<10;z++)if(at(rows,k,c,x-o*z)){line++;break}}if(bad<4&&line>42)return true}return false};
  for(const k of KS){if(Math.abs(k)>.19)continue;let a=1e9,b=-1e9;for(const q of p){const c=rows?q[1]-k*q[0]:q[0]-k*q[1];a=Math.min(a,c);b=Math.max(b,c)}
   let run=0;const end=Math.floor(b);for(let c=Math.ceil(a);c<=end+2;c+=2){let r=c<=end?span(p,rows,k,c):null,o=r&&cells(k,c,r);if(o){run+=2;continue}
    if(run>=gm&&run<D*.05&&c-run>a+3&&c<=end){const m=c-run/2-.5,q=span(p,rows,k,m),z=q&&cells(k,m,q);if(z){for(let i=0,last=-99;i<=z.length;i++)if(i===z.length||z[i]){const from=last<0?0:last+1;if(last<0?i<7&&i<z.length:i-last<12&&(i<z.length||i-last<8))for(let j=from;j<i;j++)z[j]=1;last=i}let n=0,A=0,B=0,blocks=0;for(let i=0;i<z.length;i++){if(z[i]){if(!i||!z[i-1])blocks++;continue}n++;const t=q[0]+i*S+3;for(let d=1;d<9;d++)if(at(rows,k,c-run-d,t)||at(rows,k,c-run-d,t+2)){A++;break}for(let d=0;d<8;d++)if(at(rows,k,c+d,t)||at(rows,k,c+d,t+2)){B++;break}}A/=n;B/=n;
     let ok=A>.6&&B>.6&&blocks<=3&&n>z.length*.58;for(let i=0;ok&&i<z.length;i++)if(z[i]){let j=i;while(j<z.length&&z[j])j++;const L0=i===0,R0=j===z.length;if((L0||R0)&&(j-i)*S>(q[1]-q[0])*.3)ok=false;if(!L0&&wall(k,c-run,c-1,q[0]+i*S,-1)||!R0&&wall(k,c-run,c-1,q[0]+j*S,1))ok=false;i=j}
     if(ok){const sc=A+B+n/z.length-Math.abs(k);if(!best||sc>best.sc){const parts=split(p,rows,k,m);if(okPart(parts[0],rows)&&okPart(parts[1],rows))best={sc,k,m,parts}}}}}
    run=0}}return best}
 // 枠線のない大きな絵が、すき間を埋めて隣の段まで届いているとき: 段の枠線だけを手がかりに切る。
 // 絵の中の横線と間違えないよう、線の片側に「線まで届く縦のすき間」か「線の端から始まる左右の枠線」があることを確かめる
 function lined(p,rows){const D=rows?h:w,Q=rows?w:h,b=box(p),lo0=rows?b[0]:b[1],hi0=rows?b[2]:b[3],len=hi0-lo0;if(len<Q*.45)return null;const C=[];
  for(const k of[0,.006,-.006,.012,-.012,.02,-.02]){let a=1e9,e=-1e9;for(const q of p){const c=rows?q[1]-k*q[0]:q[0]-k*q[1];a=Math.min(a,c);e=Math.max(e,c)}
   for(let c=Math.ceil(a+D*.06);c<e-D*.06;c++){const r=span(p,rows,k,c);if(!r)continue;let n=0,m=0;for(let t=r[0]+2;t<r[1]-1;t+=2){m++;const v=(c+k*t+.5)|0;if(v<0||v>=D)continue;if((rows?L[v*w+t]:L[t*w+v])<dk)n++}if(n/m>.75)C.push([n/m,k,c])}}
  C.sort((x,y)=>y[0]-x[0]);
  // 段の左右の端 (少なくとも片方) に、段の高さいっぱいの枠線があるか
  const sides=q=>{const z=box(q),a0=Math.max(0,Math.ceil(rows?z[1]:z[0])),a1=Math.min(rows?h:w,rows?z[3]:z[2]),n=Math.max(1,a1-a0),frac=(v0,kk,T)=>{let m=0;for(let t=a0;t<a1;t++){const v=(v0+kk*(t-(a0+a1)/2)+.5)|0;if(v>=0&&v<Q&&(rows?L[t*w+v]:L[v*w+t])<T)m++}return m/n};
   for(const[e,dir]of[[rows?z[0]:z[1],1],[rows?z[2]:z[3],-1]])for(const kk of[0,.01,-.01])for(let d=-3;d<Q*.13;d++){if(frac(e+dir*d,kk,dk)<=.7)continue;let out=0;for(let u=6;u<11;u+=2)out=Math.max(out,frac(e+dir*(d-u),kk,cut));if(out<.3)return true;break}return false};const seen=[];let best=null;
  for(const[f,k,c]of C){const mid=c+k*Q/2;if(seen.some(v=>Math.abs(v-mid)<D*.012))continue;seen.push(mid);if(seen.length>10)break;
   for(const o of[-1,1]){ // o: 枠のある段が、線の上 (-1) か下 (1) か
    const parts=split(p,rows,k,c-o*2);if(!okPart(parts[0],rows)||!okPart(parts[1],rows))continue;let g=null,two0=null,at1=0;for(const off of[3,6,10]){const two=split(p,rows,k,c+o*off),q=tight(two[o<0?0:1]);if(q.length<3||!sides(q))continue;const wide2=g=>g.parts.every(z=>{const y=box(tight(z));return(rows?y[2]-y[0]:y[3]-y[1])>Q*.11});g=strict(q,!rows);if(!g||g.sc<=1.05||!wide2(g)){g=loose(q,!rows);if(!g||g.sc<2.4||!wide2(g)){g=null;continue}}two0=two;at1=c+o*off;break}if(!two0)continue;
    const sc=f+Math.min(1,g.sc*.3);if(!best||sc>best.sc)best={sc,k,m:at1,parts:two0,side:o<0?0:1}}}
  return best}
 const tight=p=>{const b=box(p),X=new Uint32Array(w),Y=new Uint32Array(h);for(let y=Math.max(0,Math.ceil(b[1]));y<=Math.min(h-1,b[3]);y++){const r=span(p,true,0,y);if(r)for(let x=Math.max(0,r[0]);x<=Math.min(w-1,r[1]);x++)if(ink[y*w+x]){X[x]++;Y[y]++}}
  const ty=Math.max(1,(b[2]-b[0])*.006),tx=Math.max(1,(b[3]-b[1])*.006);let x0=0,x1=w-1,y0=0,y1=h-1;while(x0<x1&&X[x0]<=tx)x0++;while(x1>x0&&X[x1]<=tx)x1--;while(y0<y1&&Y[y0]<=ty)y0++;while(y1>y0&&Y[y1]<=ty)y1--;return clip(clip(clip(clip(p,-1,0,-x0),1,0,x1+1),0,-1,-y0),0,1,y1+1)};
 const leaves=[];
 // how: open=線で切り離した、枠線のない絵の側 (絵の中では切らない) firm=枠のある段の側 (まず左右に切り、上下にはきちんとしたすき間だけで切る)
 const walk=(p,d,how)=>{p=tight(p);if(p.length<3||area(p)<N*.004)return;if(d<14&&area(p)>N*.03){
   for(const[f,rows]of how==='open'?[[strict,true],[lined,true]]:how==='firm'?[[strict,false],[loose,false],[strict,true]]:byLine?[[strict,true],[lined,true],[loose,true],[strict,false],[loose,false]]:[[strict,true],[loose,true],[strict,false],[loose,false]]){const c=f(p,rows);if(c){const[a,b]=c.parts;let ha=how,hb=how;if(f===lined){used=true;ha=c.side?'open':'firm';hb=c.side?'firm':'open'}else if(how==='open'){const low=c.m+(rows?c.k*w/2:0)<h/2;ha=low?'':'open';hb=low?'open':''}
    if(rows||!rtl){walk(a,d+1,ha);walk(b,d+1,hb)}else{walk(b,d+1,hb);walk(a,d+1,ha)}return}}}
  leaves.push(p)};
 // 黒い枠の外側に白い余白があるページは、余白を先に落とす。端の近くに、端から端まで続く黒い筋があるかで見分ける
 let R=[0,0,w,h];if(dark!=null){const at0=(rows,c)=>{let n=0,m=0;const Q=rows?w:h;for(let t=(Q*.12)|0;t<Q*.88;t+=2){m++;if((rows?L[c*w+t]:L[t*w+c])<=lit)n++}return n/m>.8},side=(rows,back)=>{const D=rows?h:w,M=(D*.1)|0;let first=-1;for(let d=0;d<M;d++)if(at0(rows,back?D-1-d:d)){first=d;break}return first>2?first:0};R=[side(false,false),side(true,false),w-side(false,true),h-side(true,true)]}
 let root=tight([[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]]);if(root.length<3||area(root)<N*.1)return[];
 const mid=w>h*1.15?strict(root,false,true):null;if(mid){const[a,b]=mid.parts;for(const q of rtl?[b,a]:[a,b])walk(q,1)}else walk(root,0);
 let list=leaves.filter(p=>{const b=box(p),n=inkIn(p);return area(p)>N*.005&&b[2]-b[0]>w*.045&&b[3]-b[1]>h*.028&&n>area(p)*.008}); // 小さなコマも残す (映すときに隣とまとめる)
 if(list.length<2||list.length>28||list.reduce((t,p)=>t+area(p),0)<area(root)*.45){const o=[];o.cut=leaves.length>1;o.inv=inv;return o}
 // コマの枠線の位置。ページ番号や、枠から少しはみ出した絵で広がった分を除き、枠線ぴったりに映すために使う。見つからない側は、もとの端のまま
 const frameOf=b=>{const o=[...b];[[0,1],[1,1],[2,-1],[3,-1]].forEach(([i,dir])=>{const ver=i%2===0,lo=b[ver?1:0],hi=b[ver?3:2],n=hi-lo,far=Math.min((ver?w:h)*.04,(ver?b[2]-b[0]:b[3]-b[1])*.3),a0=Math.ceil(lo+n*.06),a1=Math.floor(hi-n*.06),mid=(lo+hi)/2;if(a1-a0<12)return;
   const at=(v0,k,T)=>{let m=0,c=0;for(let t=a0;t<=a1;t++){const v=(v0+k*(t-mid)+.5)|0;if(v<0||v>=(ver?w:h))continue;c++;if((ver?L[t*w+v]:L[v*w+t])<T)m++}return c?m/c:0};
   let hit=null;for(let d=-2;d<=far&&!hit;d++)for(const k of[0,.004,-.004,.008,-.008,.013,-.013,.019,-.019])if(at(b[i]+dir*d,k,inv?cut:dk)>.66){hit={d,k};break}if(!hit||inv)return;
   let s=0;for(let d=0;d<hit.d-1;d++)s+=at(b[i]+dir*d,hit.k,cut);if(hit.d>2&&s/(hit.d-1)>.16)return;
   // 左右 (上下) の枠線が、見つけた線より外まで続いているなら、それは枠線ではなく絵の中の線
   if(hit.d>4)for(const[e,g]of[[lo,1],[hi,-1]])for(let u=-3;u<9;u++){let m=0,c=0;const t=(e+g*u+.5)|0;if(t<0||t>=(ver?h:w))continue;for(let d=0;d<hit.d-2;d++){const v=(b[i]+dir*d+.5)|0;if(v<0||v>=(ver?w:h))continue;c++;if((ver?L[t*w+v]:L[v*w+t])<cut)m++}if(c&&m/c>.7)return}
   o[i]=b[i]+dir*(hit.d-2)-dir*Math.abs(hit.k)*n/2});
  o[0]=Math.max(0,o[0],b[0]);o[1]=Math.max(0,o[1],b[1]);o[2]=Math.min(w,o[2],b[2]);o[3]=Math.min(h,o[3],b[3]);return o};
 const res=list.map(p=>{const b=box(p),f=frameOf(b);return{f:[f[0]/w,f[1]/h,(f[2]-f[0])/w,(f[3]-f[1])/h].map(v=>+v.toFixed(4)),b:[b[0]/w,b[1]/h,(b[2]-b[0])/w,(b[3]-b[1])/h],p:p.map(([x,y])=>[+(x/w).toFixed(4),+(y/h).toFixed(4)])}});res.inv=inv;res.lined=used;return res}
if(typeof WorkerGlobalScope!=='undefined')onmessage=e=>{const{id,buf,w,h,rtl}=e.data;let list=[];try{list=findPanels(new Uint8Array(buf),w,h,rtl)}catch(x){console.warn(x)}postMessage({id,list,cut:!!list.cut})};
