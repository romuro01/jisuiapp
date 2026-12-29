// 見つけたコマを、読む順のまま「一度に映すまとまり」に分ける。小さいコマは隣と一緒に映し、1ページを数回で読み終えられるようにする。
// list: [{b:[左,上,幅,高さ], p:[[x,y],...]}]、W,H: 画面の広さ、w,h: 拡大前のページの大きさ、fine: few(2回まで) mid(4回まで) all(1コマずつ)
const grow=([x,y,a,b],m=.014)=>{const x0=Math.max(0,x-m),y0=Math.max(0,y-m*.7);return[x0,y0,Math.min(1,x+a+m)-x0,Math.min(1,y+b+m*.7)-y0]};
const around=l=>{const x=Math.min(...l.map(q=>q.b[0])),y=Math.min(...l.map(q=>q.b[1]));return[x,y,Math.max(...l.map(q=>q.b[0]+q.b[2]))-x,Math.max(...l.map(q=>q.b[1]+q.b[3]))-y]};
const plain=(x,y,a,b)=>({r:[x,y,a,b],v:[x,y,a,b],qs:[],plain:true});
// 段ごと: コマを途中で切らず、横に並んだコマの段がちょうど画面に収まる大きさで映す。段が低いときは、大きさがほとんど変わらない範囲で次の段も一緒に映す
function rows(list,{W,H,w,h,rtl}){const all=grow(around(list),.006),wide=W/(all[2]*w),fit=l=>{const r=grow(around(l),.006);return{r,v:r,z:Math.min(4.6,W/(r[2]*w),H/(r[3]*h)),qs:l}};
 // すき間でまっすぐ切れる所で分ける (k=1: 上下、k=0: 左右)
 const cut=(l,k)=>{const s=[...l].sort((a,b)=>a.b[k]-b.b[k]),o=[];let end=-1;for(const q of s){const e=q.b[k]+q.b[k+2];if(end<0||q.b[k]>end-.022){o.push([q]);end=e}else{o.at(-1).push(q);end=Math.max(end,e)}}return o};
 const go=l=>{const one=fit(l);if(l.length<2)return[one];const R=cut(l,1);
  if(R.length>1){const F=[[0,[]]];for(let e=1;e<=R.length;e++){F[e]=[1e9];for(let s=0;s<e;s++){const g=fit(R.slice(s,e).flat()),lost=Math.max(0,1-g.z/Math.min(...R.slice(s,e).map(x=>fit(x).z))),low=Math.max(0,.62-g.z/wide),c=F[s][0]+.12+(e-s>1?lost*lost*4+low*3:0);if(c<F[e][0])F[e]=[c,[...F[s][1],R.slice(s,e).flat()]]}}
   const G=F[R.length][1];return G.length>1?G.flatMap(go):[one]}
  if(one.z>=wide*.5)return[one];const K=cut(l,0);if(K.length<2)return[one];if(rtl)K.reverse();const parts=K.map(go);return parts.some(x=>x.length>1)||Math.min(...parts.flat().map(x=>x.z))>one.z*1.25?parts.flat():[one]};
 const c=[all[1],all[1]+all[3]];return go(list).map(s=>({...s,c}))}
function strips({W,H,w,h}){const z=Math.min(W/w,4),l=H/(z*h),n=Math.max(1,Math.ceil((1-l*.1)/(l*.9)));return Array.from({length:n},(_,i)=>{const r=[0,n>1?i/(n-1)*(1-l):0,1,Math.min(1,l)];return{r,v:r,z,qs:[]}})}
export function views(list,{W,H,w,h,rtl=true,fine='mid',cut=false,wide='width'}){
 const n=list.length,land=W/w>H/h*1.35,double=w>h*1.15,big=land&&wide==='full'&&fine!=='few',T=big?Math.min(6,(double?2000:1120)/w):Math.min(3.2,Math.max(1.4,(double?1150:700)/w)),top=fine==='all'?5:T*1.3,K=(fine==='few'?2:fine==='mid'?big?8:4:n)+(double&&fine!=='all'?2:0),zoomOf=r=>Math.min(top,W/(r[2]*w),H/(r[3]*h));
 if(land&&wide==='width'&&fine==='mid'&&!double&&(n>1||cut))return n>1?rows(list,{W,H,w,h,rtl}):strips({W,H,w,h});
 if(n<2){ // コマに分けられなかったページ。区切りの跡があるときだけ、決まった分け方で映す
  if(!cut)return[{v:[0,0,1,1],qs:[],z:1}];const o=land?[plain(0,0,1,.38),plain(0,.31,1,.38),plain(0,.62,1,.38)]:rtl?[plain(.45,0,.55,.53),plain(0,0,.55,.53),plain(.45,.47,.55,.53),plain(0,.47,.55,.53)]:[plain(0,0,.55,.53),plain(.45,0,.55,.53),plain(0,.47,.55,.53),plain(.45,.47,.55,.53)];return o.map(s=>({...s,z:zoomOf(s.v)}))}
 const all=list.reduce((s,q)=>s+q.b[2]*q.b[3],0),A=list.map(q=>q.b[2]*q.b[3]/all),lam=fine==='all'?.004:big?.06:.16,cost=[],box=[];
 for(let i=0;i<n;i++){cost.push([]);box.push([]);for(let j=i;j<n;j++){const r=grow(around(list.slice(i,j+1)),land?.009:.014),z=zoomOf(r),miss=z<T?((T-z)/T)**2*6:0;let c=lam;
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
  let room=9-out.length;const parts=new Map();for(const s of[...out].sort((a,b)=>a.z-b.z)){const c=fine==='all'||out.length<9?cut2(s):[s];if(c.length-1<=room||fine==='all'){parts.set(s,c);room-=c.length-1}else parts.set(s,[s])}return out.flatMap(s=>parts.get(s))}
 if(fine==='all'||out.length<=2&&n<=2){const o=[];for(const s of out){const r=s.r,zx=W/(r[2]*w),zy=H/(r[3]*h);if(s.z<1.45&&zy>zx*1.5&&r[2]*w>r[3]*h*1.15){const p=r[2]*.56,L=[r[0],r[1],p,r[3]],Q=[r[0]+r[2]-p,r[1],p,r[3]];for(const v of rtl?[Q,L]:[L,Q])o.push({...s,v,z:zoomOf(v)})}else o.push(s)}return o}
 return out}
