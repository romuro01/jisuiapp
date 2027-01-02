// 見つけたコマを、読む順のまま「一度に映すまとまり」に分ける。小さいコマは隣と一緒に映し、1ページを数回で読み終えられるようにする。
// list: [{b:[左,上,幅,高さ], p:[[x,y],...]}]、W,H: 画面の広さ、w,h: 拡大前のページの大きさ、fine: few(2回まで) mid(3回まで) four(4回まで) all(1コマずつ)。見開き1枚の画像は2ページ分なので、その倍まで
const grow=([x,y,a,b],m=.014)=>{const x0=Math.max(0,x-m),y0=Math.max(0,y-m*.7);return[x0,y0,Math.min(1,x+a+m)-x0,Math.min(1,y+b+m*.7)-y0]};
const around=l=>{const x=Math.min(...l.map(q=>q.b[0])),y=Math.min(...l.map(q=>q.b[1]));return[x,y,Math.max(...l.map(q=>q.b[0]+q.b[2]))-x,Math.max(...l.map(q=>q.b[1]+q.b[3]))-y]};
// 段ごと: コマを途中で切らず、横に並んだコマの段がちょうど画面に収まる大きさで映す。段が低いときは、大きさがほとんど変わらない範囲で次の段も一緒に映す
// 映す範囲は、枠線 (f) が見つかったコマでは枠線ぴったりにして、外側の余白やページ番号を入れない
const aroundF=l=>around(l.map(q=>({b:q.f||q.b})));
function rows(list,{W,H,w,h,rtl,max}){const all=grow(aroundF(list),.0015),wide=W/(all[2]*w),fit=l=>{const r=grow(aroundF(l),.0015);return{r,v:r,z:Math.min(4.6,W/(r[2]*w),H/(r[3]*h)),qs:l}};
 // 段の境目が斜めのページもあるので、上下は、傾けた線でも分けられれば別の段とする。コマは読む順 (上の段から) に並んでいる
 const no=new Map(list.map((q,i)=>[q,i])),pts=q=>q.p?.length>2?q.p:[[q.b[0],q.b[1]],[q.b[0]+q.b[2],q.b[1]],[q.b[0]+q.b[2],q.b[1]+q.b[3]],[q.b[0],q.b[1]+q.b[3]]],SL=Array.from({length:27},(_,i)=>(i-13)*.0125);
 const tiers=l=>{const o=[[]];l.forEach((q,i)=>{if(i&&SL.some(k=>Math.max(...l.slice(0,i).flatMap(pts).map(([x,y])=>y-k*x))<=Math.min(...l.slice(i).flatMap(pts).map(([x,y])=>y-k*x))+.022))o.push([]);o.at(-1).push(q)});return o};
 // すき間でまっすぐ切れる所で分ける (k=1: 上下、k=0: 左右)
 const cut=(l,k)=>{if(k){const t=tiers(l);if(t.length>1)return t}const s=[...l].sort((a,b)=>a.b[k]-b.b[k]),o=[];let end=-1;for(const q of s){const e=q.b[k]+q.b[k+2];if(end<0||q.b[k]>end-.022){o.push([q]);end=e}else{o.at(-1).push(q);end=Math.max(end,e)}}return o.map(g=>g.sort((a,b)=>no.get(a)-no.get(b)))};
 const go=(l,near)=>{const one=fit(l);if(l.length<2)return[one];const R=cut(l,1);
  if(R.length>1){const soft=near===1||R.some(x=>around(x)[3]>.55)?1:4,F=[[0,[]]]; // 大きなコマが1つあるページでは、残りの低い段どうしをまとめやすくする
   for(let e=1;e<=R.length;e++){F[e]=[1e9];for(let s=0;s<e;s++){const g=fit(R.slice(s,e).flat()),lost=Math.max(0,1-g.z/Math.min(...R.slice(s,e).map(x=>fit(x).z))),low=Math.max(0,.62-g.z/wide),c=F[s][0]+.12+(e-s>1?lost*lost*soft+low*3:0);if(c<F[e][0])F[e]=[c,[...F[s][1],R.slice(s,e).flat()]]}}
   const G=F[R.length][1];return G.length>1?G.flatMap(x=>go(x,soft)):[one]}
  if(one.z>=wide*.5)return[one];const K=cut(l,0);if(K.length<2)return[one];if(rtl)K.reverse();const parts=K.map(x=>go(x));return parts.some(x=>x.length>1)||Math.min(...parts.flat().map(x=>x.z))>one.z*1.25?parts.flat():[one]};
 const c=[all[1],all[1]+all[3]];
 // 回数の上限を超えるときは、文字がなるべく小さくならない組み合わせで、続いている段どうしをまとめる
 let S=go(list);if(S.length>max){const n=S.length,F=[Array.from({length:n+1},(_,e)=>[e?1e9:0,[]])];for(let k=1;k<=max;k++){F[k]=[[1e9]];for(let e=1;e<=n;e++){F[k][e]=[1e9];for(let s=0;s<e;s++){if(F[k-1][s][0]>1e8)continue;const g=e-s>1?fit(S.slice(s,e).flatMap(x=>x.qs)):S[s];let c=F[k-1][s][0];if(e-s>1)for(const x of S.slice(s,e))c+=(Math.max(1,x.z/g.z)-1)**2+Math.max(0,wide*.62/g.z-1)**2;if(c<F[k][e][0])F[k][e]=[c,[...F[k-1][s][1],g]]}}}S=F[max][n][1]}
 return S.map(s=>({...s,c}))}
export function views(list,{W,H,w,h,rtl=true,fine='mid',wide='width'}){
 if(list.length<2)return[{v:[0,0,1,1],qs:[],z:1}]; // コマに分けられなかったページは、1枚のまま映す
 const n=list.length,land=W/w>H/h*1.35,double=w>h*1.15,big=land&&wide==='full'&&fine!=='few',T=big?Math.min(6,(double?2000:1120)/w):Math.min(3.2,Math.max(1.4,(double?1150:700)/w)),top=fine==='all'?5:T*1.3,max=fine==='all'?1e9:({few:2,four:4}[fine]||3)*(double?2:1),K=Math.min(n,max),zoomOf=r=>Math.min(top,W/(r[2]*w),H/(r[3]*h));
 if(land&&wide==='width'&&fine!=='all'&&!double)return rows(list,{W,H,w,h,rtl,max});
 const all=list.reduce((s,q)=>s+q.b[2]*q.b[3],0),A=list.map(q=>q.b[2]*q.b[3]/all),lam=fine==='all'?.004:big?.06:.16,cost=[],box=[];
 for(let i=0;i<n;i++){cost.push([]);box.push([]);for(let j=i;j<n;j++){const r=grow(aroundF(list.slice(i,j+1)),.004),z=zoomOf(r),miss=z<T?((T-z)/T)**2*6:0;let c=lam;
   for(let k=0;k<n;k++){const q=list[k].b;if(k>=i&&k<=j){c+=A[k]*miss;continue}const ox=Math.min(q[0]+q[2],r[0]+r[2])-Math.max(q[0],r[0]),oy=Math.min(q[1]+q[3],r[1]+r[3])-Math.max(q[1],r[1]);if(ox>.03&&oy>.025)c+=ox*oy/(q[2]*q[3])*(.12+A[k])}   // 別のコマが大きく入り込む分け方は避ける
   if(fine==='all'&&j>i)c+=(j-i)*(Math.min(...list.slice(i,j+1).map(q=>q.b[2]*q.b[3]))<.02?.002:9);if(fine!=='all'&&list.slice(i,j+1).reduce((s,q)=>s+q.b[2]*q.b[3],0)<.032)c+=.3; // 題名だけ、小さなコマ1つだけの拡大は避ける
   cost[i][j]=c;box[i][j]=r}}
 let best=null;const F=Array.from({length:K+1},()=>Array(n+1).fill(1e9)),B=Array.from({length:K+1},()=>Array(n+1).fill(0));F[0][0]=0;
 for(let k=1;k<=K;k++)for(let e=1;e<=n;e++)for(let s=k-1;s<e;s++){const v=F[k-1][s]+cost[s][e-1];if(v<F[k][e]){F[k][e]=v;B[k][e]=s}}
 for(let k=1;k<=K;k++)if(!best||F[k][n]<F[best][n]-1e-9)best=k;
 const out=[];for(let k=best,e=n;k>0;k--){const s=B[k][e],r=box[s][e-1];out.unshift({qs:list.slice(s,e),r,v:r,z:zoomOf(r)});e=s}
 // 横向き: 幅や高さが画面に余るまとまりは、少し重ねながら2〜3回に分けて、画面いっぱいまで大きく映す
 if(big){const cut2=s=>{const r=s.r,zx=W/(r[2]*w),zy=H/(r[3]*h),wide=zy>zx,z=Math.min(top,Math.max(zx,zy),T);let p=wide?W/(z*r[2]*w):H/(z*r[3]*h);if(s.z>T*(wide?.78:.6)||z<s.z*1.25||p>.8)return[s];
   const lap=.1,m=Math.min(wide||s.z<T*.36?3:2,Math.ceil((1-lap)/(p-lap)));p=Math.max(p,(1+lap*(m-1))/m);return Array.from({length:m},(_,i)=>{const t=i/(m-1)*(1-p),v=wide?[r[0]+(rtl?1-p-t:t)*r[2],r[1],p*r[2],r[3]]:[r[0],r[1]+t*r[3],r[2],p*r[3]];return{...s,v,z:zoomOf(v)}})};
  const most=Math.min(9,max);let room=most-out.length;const parts=new Map();for(const s of[...out].sort((a,b)=>a.z-b.z)){const c=fine==='all'||out.length<most?cut2(s):[s];if(c.length-1<=room||fine==='all'){parts.set(s,c);room-=c.length-1}else parts.set(s,[s])}return out.flatMap(s=>parts.get(s))}
 if(fine==='all'||out.length<=2&&n<=2){const o=[];for(const s of out){const r=s.r,zx=W/(r[2]*w),zy=H/(r[3]*h);if(s.z<1.45&&zy>zx*1.5&&r[2]*w>r[3]*h*1.15){const p=r[2]*.56,L=[r[0],r[1],p,r[3]],Q=[r[0]+r[2]-p,r[1],p,r[3]];for(const v of rtl?[Q,L]:[L,Q])o.push({...s,v,z:zoomOf(v)})}else o.push(s)}if(o.length<=max)return o}
 return out}
