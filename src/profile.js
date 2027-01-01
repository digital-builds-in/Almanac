const MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WD='https://www.wikidata.org/w/api.php?format=json&origin=*&';
const SKIP=/^(see also|references|notes|notes and references|footnotes|external links|further reading|sources|citations|bibliography|explanatory notes)$/i;
const MEM={};let modalToken=0,lastFocus=null;
const $=id=>document.getElementById(id);
const smart=s=>s.replace(/(^|[\s(\[—–])"/g,'$1“').replace(/"/g,'”').replace(/(^|[\s(\[—–])'/g,'$1‘').replace(/'/g,'’');
const para=t=>t.replace(/E = mc2\b/g,'E = mc²').split(/\n{2,}/).map(p=>p.trim()).filter(Boolean).map(p=>p.startsWith('###')?'<h4>'+esc(smart(p.slice(3,-3)))+'</h4>':'<p class="panel-copy">'+esc(smart(p)).replace(/\n/g,'<br>')+'</p>').join('');
const put=(i,h)=>{const e=$(i);if(e)e.querySelector('.pb').innerHTML=h};
const hide=i=>{const e=$(i);if(e)e.classList.add('hidden')};
const jf=u=>{const c=new AbortController();setTimeout(()=>c.abort(),15000);return fetch(u,{signal:c.signal}).then(r=>{if(!r.ok)throw new Error('http');return r.json()})};
function sents(t){const p=t.replace(/\s+/g,' ').trim().split(/(?<=[.!?]["”']?)\s+(?=[A-Z“"])/),o=[];p.forEach(s=>{if(o.length&&/(\b[A-Z]|\b(?:Dr|Mr|Mrs|Ms|St|Jr|Sr|Mt|vs|No))\.["”']?$/.test(o[o.length-1]))o[o.length-1]+=' '+s;else o.push(s)});return o}
function cut(t,max){const s=sents(t);let i=0,n=0;while(i<s.length&&(i===0||n+s[i].length<=max)){n+=s[i].length+1;i++}return[s.slice(0,i).join(' '),s.slice(i).join(' ')]}
function parse(txt){const re=/^(={2,4})\s*(.+?)\s*\1\s*$/gm,S=[{t:'',l:1,b:''}];let last=0,m,cur=S[0];while((m=re.exec(txt))){cur.b=txt.slice(last,m.index).trim();cur={t:m[2],l:m[1].length,b:''};S.push(cur);last=re.lastIndex}cur.b=txt.slice(last).trim();return S}
function sec(S,re){const i=S.findIndex(s=>s.l>1&&re.test(s.t));if(i<0)return'';let b=S[i].b;for(let j=i+1;b.length<80&&j<S.length&&S[j].l>S[i].l;j++)b+=(b?'\n\n':'')+S[j].b;return b}
function fmt(v){const m=v&&/^([+-])(\d+)-(\d\d)-(\d\d)/.exec(v.time||'');if(!m)return'';const y=(+m[2])+(m[1]==='-'?' BCE':''),p=v.precision;return p>=11?(+m[4])+' '+MO[m[3]-1]+' '+y:p===10?MO[m[3]-1]+' '+y:p===9?y:'c. '+y}
const claim=(c,p)=>{const a=(c[p]||[]).filter(x=>x.rank!=='deprecated'&&x.mainsnak&&x.mainsnak.datavalue),f=a.filter(x=>x.rank==='preferred');return(f.length?f:a).map(x=>x.mainsnak.datavalue.value)};

function openModal(name,category){
  const tok=++modalToken,title=WIKI_OVERRIDE[name]||name,id='reflection-'+tok,rk='almanac-reflection:'+name;
  lastFocus=document.activeElement;
  modalBackdrop.classList.remove('hidden');document.body.style.overflow='hidden';document.querySelector('.site-shell').inert=true;
  const sk='<p class="panel-copy skeleton">Loading this story…</p>';
  const panel=(i,l,b,c)=>'<section class="profile-panel '+(c||'')+'" id="'+i+'"><h3 class="panel-label"><span class="pl">'+l+'</span></h3><div class="pb">'+b+'</div></section>';
  modalBody.setAttribute('aria-labelledby','profileTitle');
  modalBody.innerHTML='<button class="modal-close" id="modalCloseBtn" aria-label="Close">×</button>'
    +'<div class="profile-head"><div class="profile-monogram" id="profilePortraitFallback" style="background:'+colorFor(name)+'">'+esc(initials(name))+'</div>'
    +'<div><div class="profile-eyebrow">Almanac · profile dossier</div><h2 class="modal-name profile-name" id="profileTitle">'+esc(name)+'</h2><p class="modal-desc" id="modalDesc">'+esc(category)+'</p><div class="profile-dates" id="dates"></div></div></div>'
    +'<div class="profile-grid">'+panel('pOrigin','Origin',sk,'full')+panel('pSum','Significance & summary',sk,'wide')+panel('pImp','Impact',sk)+panel('pWorks','Notable works',sk)+panel('pViews','Views & ideas',sk)+panel('pGlance','Life at a glance',sk)
    +panel('pStory','The full story','<div class="story" id="story"></div>','full hidden')
    +'<section class="profile-panel full"><h3 class="panel-label">Your reflection</h3><div class="reflection-box"><label for="'+id+'">What do you think about '+esc(name)+' or their ideas?</label><textarea id="'+id+'" placeholder="Share your view, question their ideas, or note what you agree or disagree with…"></textarea><div class="reflection-actions"><small>Stays on this device. It is never sent anywhere.</small><button type="button" id="saveReflection">Save reflection</button></div><div class="reflection-saved" id="reflectionSaved" aria-live="polite"></div></div></section></div>'
    +'<div class="profile-source" id="profileSource"></div>';
  const ta=$(id);try{ta.value=localStorage.getItem(rk)||MEM[rk]||''}catch(e){ta.value=MEM[rk]||''}
  $('modalCloseBtn').addEventListener('click',closeModal);$('modalCloseBtn').focus();
  $('saveReflection').addEventListener('click',()=>{const v=ta.value.trim();let ok=true;MEM[rk]=v;try{localStorage.setItem(rk,v)}catch(e){ok=false}$('reflectionSaved').textContent=v?(ok?'Saved on this device.':'Saved until you close this page.'):'Write a thought first, then save it.'});
  load(name,title,category,tok).catch(e=>{
    if(tok!==modalToken)return;
    if(!document.querySelector('#pSum .skeleton')){document.querySelectorAll('.profile-panel .skeleton').forEach(n=>n.closest('.profile-panel').classList.add('hidden'));return}
    const amb=e.message==='amb';
    put('pSum','<p class="panel-copy">'+(amb?'This name matches several people. Try searching with a fuller name.':'We couldn’t load this profile. Check your connection, then try again.')+'</p>'+(amb?'':'<button class="retry-btn" id="retryBtn" type="button">Try again</button>'));
    ['pOrigin','pImp','pWorks','pViews','pGlance'].forEach(hide);const b=$('retryBtn');if(b)b.onclick=()=>openModal(name,category);
  });
}

const CACHE={};
const WPQ='https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&';
async function wdFetch(u){
  const j=await jf(u),k=Object.keys(j.entities||{})[0],e=k&&k!=='-1'&&j.entities[k];if(!e)return null;
  const C=e.claims||{},g=n=>claim(C,n).filter(v=>v.id).map(v=>v.id),G={bp:g('P19').slice(0,1),dp:g('P20').slice(0,1),co:g('P27').slice(0,2),oc:g('P106').slice(0,3),aw:g('P166'),wk:g('P800').slice(0,8)},L={};
  const all=[...new Set([].concat(G.bp,G.dp,G.co,G.oc,G.aw.slice(0,6),G.wk))].slice(0,50);
  if(all.length){try{const l=await jf(WD+'action=wbgetentities&props=labels&languages=en&ids='+all.join('|'));for(const x in l.entities)L[x]=(l.entities[x].labels.en||{}).value}catch(e){}}
  return{C,G,L};
}
// Small requests start together (and early, on hover/touch); the big full-article request waits until it is needed.
function fast(name,title){
  if(CACHE[title])return CACHE[title];
  const T=encodeURIComponent(title),wp=jf(WPQ+'prop=extracts|pageprops|pageimages|description&exintro=1&explaintext=1&ppprop=wikibase_item|disambiguation&piprop=thumbnail&pithumbsize=480&titles='+T);
  wp.catch(()=>{delete CACHE[title]});
  return CACHE[title]={wp,wd:wdFetch(WD+'action=wbgetentities&props=claims&sites=enwiki&normalize=1&titles='+T).catch(()=>null),full:null};
}
const getFull=(c,title)=>c.full||(c.full=jf(WPQ+'prop=extracts&explaintext=1&exsectionformat=wiki&titles='+encodeURIComponent(title)).then(j=>((j.query.pages||[])[0]||{}).extract||''));

async function load(name,title,category,tok){
  const live=()=>tok===modalToken,c=fast(name,title);
  const j=await c.wp;if(!live())return;
  const p=((j.query||{}).pages||[])[0];
  if(!p||p.missing||!p.extract)throw new Error('missing');
  if(p.pageprops&&'disambiguation' in p.pageprops)throw new Error('amb');
  const lead=p.extract.trim(),fp=getFull(c,title).catch(()=>'');

  // 1) Instant paint: portrait, tagline, summary, attribution
  if(p.thumbnail){const img=new Image();img.alt='Portrait of '+name;img.className='profile-portrait';img.decoding='async';img.onload=()=>{const f=$('profilePortraitFallback');if(live()&&f)f.replaceWith(img)};img.src=p.thumbnail.source}
  if(p.description)$('modalDesc').textContent=p.description;
  const [head,rest]=cut(lead.replace(/\s*\([^()]*(?:\d{4}\s*[–—-]\s*|born\s+)[^()]*\d{4}[^()]*\)/,''),480),told=sents(rest).filter(s=>/\b(influen|legacy|impact|regarded|pioneer|revolutioni[sz]|transformed|considered (one of|the|to be)|greatest|most (important|influential))/i.test(s)),impA=cut(told.join(' ')||rest,520)[0];
  put('pSum',para(head));if(impA)put('pImp',para(impA));
  $('profileSource').innerHTML='Text from <a href="https://en.wikipedia.org/wiki/'+encodeURIComponent(p.title.replace(/ /g,'_'))+'" target="_blank" rel="noopener">Wikipedia</a> and facts from Wikidata, shared under CC BY-SA 4.0.';

  // 2) Life facts (already loading in parallel)
  let d=await c.wd;const qid=p.pageprops&&p.pageprops.wikibase_item;
  if(!d&&qid){try{d=await wdFetch(WD+'action=wbgetentities&props=claims&ids='+qid)}catch(e){}}
  if(!live())return;
  const C=d?d.C:{},G=d?d.G:{bp:[],dp:[],co:[],oc:[],aw:[],wk:[]},L=d?d.L:{},lb=a=>a.map(i=>L[i]).filter(Boolean);
  let born=fmt(claim(C,'P569')[0]),died=fmt(claim(C,'P570')[0]);
  if(!born){const D='(\\d{1,2} [A-Z][a-z]+ \\d{4}|[A-Z][a-z]+ \\d{1,2}, \\d{4}|\\d{4})',m=(lead.slice(0,400).match(/\(([^()]*)\)/)||[])[1]||'',r=m.match(new RegExp(D+'\\s*[–—-]\\s*'+D)),b=m.match(new RegExp('born\\s+'+D,'i'));if(r){born=r[1];died=died||r[2]}else if(b)born=b[1]}
  $('dates').innerHTML=(born?'<span class="date-chip">Born '+esc(born)+'</span>':'')+(died?'<span class="date-chip">Died '+esc(died)+'</span>':'');
  const row=(k,v)=>v?'<li><strong>'+k+'</strong>'+esc(v)+'</li>':'',aw=[...new Set(lb(G.aw.slice(0,12)))].slice(0,3);
  const org=row('Birthplace',lb(G.bp)[0])+row('Born',born)+row('Citizenship',lb(G.co).join(', '));
  org?put('pOrigin','<ul class="fact-list origin">'+org+'</ul>'):hide('pOrigin');
  const gl=row('Died',[died,lb(G.dp)[0]].filter(Boolean).join(' · '))+row('Known as',lb(G.oc).join(', '))+row('Honours',G.aw.length?G.aw.length+' recorded award'+(G.aw.length>1?'s':'')+(aw.length?', including '+aw.join(', '):''):'')+row('Field',CATEGORIES.includes(category)?category:'');
  gl?put('pGlance','<ul class="fact-list">'+gl+'</ul>'):hide('pGlance');
  const showWorks=(w,l)=>{put('pWorks','<div class="work-chips">'+w.map(x=>'<span class="work-chip">'+esc(smart(x))+'</span>').join('')+'</div>');$('pWorks').querySelector('.pl').textContent=l};
  let works=lb(G.wk);if(works.length)showWorks(works,'Notable works');

  // 3) Full article arrives last and only fills what is still missing
  const S=parse(await fp||'');if(!live())return;
  const imp=sec(S,/^(legacy|impact|influence|cultural impact|public image|reception|recognition|legacy and impact)/i);
  if(!impA){if(imp)put('pImp',para(cut(imp,520)[0]));else hide('pImp')}
  if(!works.length){
    works=sec(S,/^(selected |notable |major )?(works|publications|discography|filmography|bibliography|inventions)/i).split('\n').map(x=>x.trim()).filter(x=>x.length>2&&x.length<72&&!/\.$/.test(x)&&!/^\d+$/.test(x)).slice(0,8);
    if(works.length)showWorks(works,'Notable works');else if(G.aw.length)showWorks([...new Set(lb(G.aw.slice(0,12)))].slice(0,6),'Honours & awards');else hide('pWorks');
  }
  let vt=sec(S,/(views|beliefs|philosoph|ideolog|political|religio|thought|ideas|activis|humanitarian|advocacy|principles|approach)/i),vl='Views & ideas';
  if(!vt){vt=sec(S,/^(career|work|research|scientific|professional)/i);vl='Career & work'}
  if(!vt){vt=sec(S,/^(early life|early years|personal life|background|life)/i);vl='Life story'}
  if(vt){put('pViews',para(cut(vt,520)[0]));$('pViews').querySelector('.pl').textContent=vl}else hide('pViews');
  let cur=null;const top=[];
  S.forEach(s=>{if(s.l===2){cur=SKIP.test(s.t)?null:{t:s.t,b:s.b};if(cur)top.push(cur)}else if(s.l>2&&cur&&s.b)cur.b+='\n\n###'+s.t+'###\n\n'+s.b});
  const parts=top.filter(x=>x.b.length>80).slice(0,14);
  if(parts.length){$('story').innerHTML=parts.map(x=>'<details><summary>'+esc(x.t)+'</summary><div>'+para(x.b)+'</div></details>').join('');$('pStory').classList.remove('hidden')}
}
function closeModal(){
  modalToken++;modalBackdrop.classList.add('hidden');modalBody.innerHTML='';document.body.style.overflow='';document.querySelector('.site-shell').inert=false;
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
