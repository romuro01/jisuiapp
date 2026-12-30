// ファイル名から作品名と巻数を読み取り、同じ作品をまとめる
const KD='〇一二三四五六七八九',NUM='(\\d{1,4}(?:\\.\\d)?|[〇零一二三四五六七八九十百]+)';
function toNum(t){if(/^[\d.]+$/.test(t))return+t;let n=0,c=0,seen=false;for(const x of t.replace(/零/g,'〇')){if(x==='百'){n+=(c||1)*100;c=0;seen=true}else if(x==='十'){n+=(c||1)*10;c=0;seen=true}else c=seen?KD.indexOf(x):c*10+KD.indexOf(x)}return n+c}
// 作品名に関係のない言葉
const NOISE=/(?:DL|ダウンロード|電子|電子書籍|デジタル)版|自炊|高画質|高解像度|低解像度|スキャン|(?<![a-z])(?:raw|scans?|scanned|digital|complete|webp|jpe?g|png|zip|cbz|pdf|hq|hd)(?![a-z])|完結(?:済み?)?|\d{3,4}\s*(?:px|dpi)/gi;
const PARTS={上:1,中:2,下:3,前:1,後:3},trim=t=>t.replace(/^[\s\-–—~・,、.:;|/&]+|[\s\-–—・,、.:;|/&]+$/g,'').replace(/^~+|\s+~+$/g,'').replace(/\s{2,}/g,' ').trim();
export const norm=t=>{let s=t.normalize('NFKC').toLowerCase().replace(NOISE,' ').replace(/^the\s+/,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[^\p{L}\p{N}]|ー/gu,'');return s||t.normalize('NFKC').toLowerCase().trim()};

/* 1つの名前を読む。
   title: 作品名 (読み取れなければ null)  vol: 並べる順の番号  label: 「3巻」など  unit: 巻 / 話
   weak: 番号が作品名の一部かもしれない (「エリア88」など)。同じ作品の別の巻があるときだけ巻数とみなす  whole: 番号を外さない名前 */
export function parse(raw){
 let s=String(raw).normalize('NFKC').replace(/\.(zip|cbz|rar|cbr|7z|pdf|epub|jpe?g|png|webp)$/i,'').replace(/[_+]/g,' ').replace(/[「」『』"“”]/g,' ');
 if(!/\s/.test(s)&&(s.match(/[a-z]\.[a-z]/gi)||[]).length>1)s=s.replace(/\.(?!\d)|(?<=[a-z])\.(?=\d)/gi,' '); // Gin.no.Saji.v01
 let inNum=null,tags=[];
 const out=s.replace(/[[(〔【{<《≪]([^\])〕】}>》≫[(〔【{<《≪]*)[\])〕】}>》≫]/g,(_,c)=>{c=c.trim();const m=c.match(new RegExp('^第?\\s*'+NUM+'\\s*(?:巻|卷|冊|集)?$'))||c.match(/^(?:vol(?:ume)?|v)\.?\s*(\d{1,3}(?:\.\d)?)$/i),p=c.match(/^([上中下])巻?$|^([前中後])[編篇]$/);
  if(m&&toNum(m[1])<1000)inNum??={vol:toNum(m[1])};else if(p)inNum??={vol:PARTS[p[1]||p[2]],label:c};else if(c)tags.push(c);return' '});
 s=trim(out.replace(/[\])〕】}>》≫]/g,' ').replace(NOISE,' ').replace(/全\s*\d+\s*[巻冊](?:セット|\s*完)?/g,' '));
 const full=trim(s),R=(a,b,o)=>{const title=trim(a)||trim(b||'');return title&&/[\p{L}\p{N}]/u.test(title)?{title,unit:'巻',weak:false,whole:full,...o,label:o.label??(o.vol2>o.vol?o.vol+'〜'+o.vol2:o.vol)+(o.unit||'巻')}:null};
 const last=re=>[...s.matchAll(re)].at(-1),cut=m=>[s.slice(0,m.index),s.slice(m.index+m[0].length)];let m,r,only=null;
 const hit=(m,o,back=true)=>{if(!m)return null;const[a,b]=cut(m),r=R(a,back?b:'',o);if(!r)only??=o;return r};
 // 3巻・第三巻・01-05巻
 m=last(new RegExp('(?:第\\s*|(?<![\\d〇零一二三四五六七八九十百.]))'+NUM+'\\s*(?:[-~]\\s*(?:第\\s*)?'+NUM+'\\s*)?(?:巻|卷|冊)(?!き|頭)','g'));if(m&&/[〇-九十百]/.test(m[1])&&!m[0].startsWith('第')&&m.index&&!/\s/.test(s[m.index-1]))m=null;
 if(r=hit(m,m&&{vol:toNum(m[1]),vol2:m[2]?toNum(m[2]):0}))return r;
 // vol.3・v03・#3
 m=last(/(?<![a-z])(?:vol(?:ume)?|v)\s*[.\-]?\s*(\d{1,3}(?:\.\d)?)(?:\s*[-~]\s*v?(\d{1,3}))?(?![\da-z])|#\s*(\d{1,3})(?!\d)/gi);
 if(r=hit(m,m&&{vol:+(m[1]||m[3]),vol2:+(m[2]||0)}))return r;
 // 第12話・ch.12
 m=last(new RegExp('第?\\s*'+NUM+'\\s*(?:[-~]\\s*第?\\s*'+NUM+'\\s*)?話|(?<![a-z])(?:ch(?:apter)?|ep(?:isode)?)\\s*\\.?\\s*(\\d{1,4}(?:\\.\\d)?)(?![\\da-z])','gi'));
 if(r=hit(m,m&&{vol:toNum(m[1]||m[3]),vol2:m[2]?toNum(m[2]):0,unit:'話'}))return r;
 // 第3集・第3
 m=last(new RegExp('第\\s*'+NUM+'\\s*(?:集|弾|(?=\\s|$))','g'));if(r=hit(m,m&&{vol:toNum(m[1])}))return r;
 // 上巻・下・前編
 m=s.match(/(?:(?<=[\s\-・])|^)([上中下])\s*$|([上中下])巻|(?<=[\s\-・])([前中後])[編篇]\s*$/);if(r=hit(m,m&&{vol:PARTS[m[1]||m[2]||m[3]],label:m[3]?m[0].trim():(m[1]||m[2])+'巻'}))return r;
 if(inNum){r=R(s,'',inNum);if(r)return r;only??=inNum}
 // 末尾の番号
 m=s.match(/(?:^|[\s\-,、.・:~])(\d{1,3}(?:\.\d)?)(?:\s*[-~]\s*(\d{1,3}))?\s*(?:完|end|fin)?\s*$/i);if(r=hit(m,m&&{vol:+m[1],vol2:+(m[2]||0)},false))return r;
 m=s.match(/(?<=[^\d.\s])(\d{1,3})\s*$/);if(r=hit(m,m&&{vol:+m[1],weak:!/^0\d/.test(m[1])},false))return r;
 // 途中の番号 (後ろに作者名や副題)、先頭の番号
 m=s.match(/(?<=\S\s*)[\s\-](\d{1,3})(?=[\s\-]+\D)/);if(r=hit(m,m&&{vol:+m[1],weak:!/^0\d/.test(m[1])},false))return r;
 m=s.match(/^(\d{1,3})(?:[\s.\-、:]+)(?=\D)/);if(m){r=R(s.slice(m[0].length),'',{vol:+m[1],weak:!/^0\d/.test(m[1])});if(r)return r}
 if(full&&!only&&/\p{L}/u.test(full))return{title:full,vol:null,label:'',unit:'巻',weak:false,whole:full};
 // 番号だけが外にあって、作品名がかっこの中のとき: [銀の匙][01]
 const o=only||(/^\d{1,3}$/.test(full)?{vol:+full}:null),t=tags.filter(x=>!/^(?:一般)?(?:コミック|漫画|マンガ|comic)|^(?:成年|少年|少女|青年)/i.test(x)).at(-1);
 if(t&&o)return{title:t,unit:'巻',weak:false,whole:t,...o,label:o.label??o.vol+(o.unit||'巻')};
 if(t)return{title:t,vol:null,label:'',unit:'巻',weak:false,whole:t};
 return{title:null,vol:o?.vol??null,label:o?(o.label??o.vol+(o.unit||'巻')):'',unit:o?.unit||'巻',weak:false,whole:full||String(raw)}}

const JA=/[\u3040-\u30ff\u3400-\u9fff]/,LAT=/^[a-z0-9]+$/,KANA=/^[\u3040-\u309f]+$/,
 // 名前の後ろに付くと別の作品になりやすい言葉
 OTHER=/^(?:super|after|another|gaiden|returns?|next|zero|alternative|origin|neo|new|remix|plus|side|season|part|final|dash|jr|kids|girls?|boys?|full|color|colour|(?:z|gt|r|s|x|ii+|iv|v|ex|dx)$)/;
const coll=new Intl.Collator('ja',{numeric:true,sensitivity:'base'});
function near(a,b){if(a.length!==b.length||a.length<7)return false;let d=0,at=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]){d++;at=i}return d===1&&!/[\d〇一二三四五六七八九十上中下前後新続真]/.test(a[at]+b[at])}

/* books: [{id,title,ser?,vn?}]。ser / vn は自分で直した作品名と巻。返り値: id → {key,name,vol,label,unit} と、作品ごとの一覧 */
export function group(books){
 const G=new Map(),put=(k,name,x,fixed)=>{let g=G.get(k);if(!g)G.set(k,g={key:k,names:new Map(),list:[],alts:new Set(),fixed:false});g.names.set(name,(g.names.get(name)||0)+(fixed?1000:1));g.fixed||=!!fixed;x.name=name;g.list.push(x);return g};
 const P=books.map(b=>{const p=parse(b.title),x={b,p,vol:p.vol,label:p.label,unit:p.unit};if(b.vn){const v=parse('x '+b.vn+(/^[\d.]+$/.test(b.vn)?'巻':''));x.vol=v.vol;x.label=v.vol==null?b.vn:v.label;x.unit=v.unit;x.p={...p,weak:false}}return x});
 const weak=[];for(const x of P){const{b,p}=x;if(b.ser)put(norm(b.ser),b.ser,x,true);else if(p.weak)weak.push(x);else{const t=p.title||b.title,g=put(norm(t),t,x);for(const a of t.split(/\s+[-–—~]\s*|\s*[|/]\s*|~/)){const k=norm(a);if(a.trim()&&k.length>1&&k!==g.key)g.alts.add(k)}}}
 const W=new Map();for(const x of weak){const k=norm(x.p.title);(W.get(k)||W.set(k,[]).get(k)).push(x)}
 for(const[k,l]of W){const yes=G.has(k)||new Set(l.map(x=>x.vol)).size>1;for(const x of l)if(yes)put(k,x.p.title,x);else{x.vol=null;x.label='';put(norm(x.p.whole),x.p.whole,x)}}
 // 書き方の違う同じ作品をつなぐ。同じ巻が両方にあるときは、別の作品とみなして分けておく
 const vols=g=>new Set(g.list.filter(x=>x.vol!=null).map(x=>x.unit+x.vol)),clash=(a,b)=>{const v=vols(a);for(const q of vols(b))if(v.has(q))return true;return false};
 const same=(a,b)=>{const[s,l]=a.key.length<=b.key.length?[a.key,b.key]:[b.key,a.key];
  if(s.length>1&&l.startsWith(s)&&l!==s){const r=l.slice(s.length);if(!OTHER.test(r)&&(JA.test(s)&&LAT.test(r)&&/[a-z]{4}/.test(r)||LAT.test(s)&&s.length>2&&KANA.test(r)&&r.length>2))return true}
  if(s.length>1&&l.endsWith(s)&&l!==s){const r=l.slice(0,-s.length);if(JA.test(s)&&LAT.test(r)&&/[a-z]{4}/.test(r)||LAT.test(s)&&s.length>3&&KANA.test(r)&&r.length>2)return true}
  return a.alts.has(b.key)||b.alts.has(a.key)||near(a.key,b.key)};
 const L=[...G.values()].sort((a,b)=>b.list.length-a.list.length);
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(!a||!b||a.fixed||b.fixed||!same(a,b)||clash(a,b))continue;a.list.push(...b.list);for(const[n,c]of b.names)a.names.set(n,(a.names.get(n)||0)+c);for(const k of b.alts)a.alts.add(k);G.delete(b.key);L[j]=null}
 const of=new Map(),all=new Map();
 for(const g of G.values()){const rank=x=>x.vol==null?.95:x.vol;
  g.list.sort((a,b)=>(a.unit==='話')-(b.unit==='話')||rank(a)-rank(b)||coll.compare(a.b.title,b.b.title));// 作品名は、いちばん多い書き方。同じ数なら若い巻のもの
  const top=Math.max(...g.names.values()),name=g.list.find(x=>g.names.get(x.name)===top).name,s={key:g.key,name,list:g.list.map(x=>x.b)};all.set(g.key,s);for(const x of g.list)of.set(x.b.id,{key:g.key,name,vol:x.vol,label:x.label,unit:x.unit,s})}
 return{of,all}}
