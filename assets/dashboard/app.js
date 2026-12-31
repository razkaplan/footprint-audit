const $=id=>document.getElementById(id),num=n=>n.toLocaleString('en-US'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const labels=['Public','Public group','Private group','Friends','Friends of friends','Custom','Only me','Unknown']
const colors=['#10ad99','#3565ce','#8967c6','#df9e46','#c2cddb'],groups=['Public','Friends & extended','Private group','Restricted','Unknown']
const states=['Undecided','Keep','Discuss','Not mine','Archive','Remove','Limit audience'], recs=['Remove','Review','Verify','Keep']
const topics=['Politics','News','Drugs','Gambling','Alcohol','Crime & violence','Harsh language','Work & tech']
const modal=$('modal'),step=25
let data=[],coverage=[],marks={},mode=0,group=-1,page=0,filtered=[],pos=0,local=true,key,audit,years=[],topic='',recent=false
function save(){try{localStorage.setItem(key,JSON.stringify(marks))}catch{local=false}if(!local)$('info').innerText='Storage blocked. Export choices before closing.'}
const state=x=>marks[x.id]?.s||0, year=x=>x.date.slice(0,4)||'none'
const opts=(id,first,pairs)=>{$(id).innerHTML='<option value="">'+first+'</option>'+pairs.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')}
const criteria=[()=>true,x=>x.hidden,x=>x.action==='Remove',x=>x.action==='Review']
const paths=['M3 6h18v15H3z M2 3h20v4H2z M9 11h6','M3 3l18 18 M9 5c5-2 10 2 13 7l-3 4 M6 6l-4 6q7 10 15 6 M9 9a4 4 0 0 0 6 6','M5 21V3h14l-3 5 3 5H5','M12 7v5l4 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0']
const titles=['All records','Public but hidden','Consider removal','Review context']
function choose(i){mode=i;recent=false;privateFilter='';topic='';$('rec').value='';refresh()}
function reset(draw=true){mode=0;group=-1;topic='';recent=false;privateFilter='';queue='';$('evidence').value='';for(let k of ['query','year','site','aud','status','rec'])$(k).value='';$('sort').selectedIndex=0;if(draw)refresh()}
function setYear(y){$('year').value=$('year').value===y?'':y;refresh()}
function setGroup(i){group=group===i?-1:i;$('aud').value='';refresh()}
const count=(a,f)=>a.reduce((n,x)=>n+Number(f(x)),0)
const tone=s=>s==='Remove'?'red':s==='Review'?'flag':s==='Keep'?'pub':''
const badge=s=>'<span class="pill rec '+tone(s)+'">'+esc(s==='Remove'?'Consider removal':s)+'</span>'
function pick(i){topic=topic===topics[i]?'':topics[i];refresh()}
function refresh(keep=false){
 if(!keep)page=0
 const scope=data.filter(x=>net==='All'||family(x)===net)
 paintSources(scope)
 $('activeSource').textContent=(net==='All'?'All sources':net)+' / '+($('site').value||'All categories')
 const val=k=>$(k).value,q=val('query').trim().toLowerCase(),y=val('year'),aud=val('aud'),site=val('site'),status=val('status'),rec=val('rec')
 let reviewed=count(data,x=>state(x)>0)
 $('discuss').textContent='My choices ('+reviewed+')';$('done').textContent=num(reviewed)+' of '+num(data.length)+' decided';$('progress').firstChild.style.width=reviewed/data.length*100+'%'
 const scoped=scope.filter(x=>(!site||x.site===site)&&(!val('evidence')||x.kind===val('evidence')))
 const captions=['In this source','Hidden on Facebook profile','Read the reasons first','Check the original thread']
 $('cards').innerHTML=titles.map((t,i)=>'<button class="card '+(mode===i?'active':'')+'" onclick="choose('+i+')"><span class="ic" style="color:'+['#275cca','#b25b18','#b5392e','#008578'][i]+';background:'+['#e8f0ff','#fff0e2','#ffe9e6','#def7f1'][i]+'"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg></span><b>'+t+'</b><strong>'+num(count(scoped,criteria[i]))+'</strong><small>'+captions[i]+'</small></button>').join('')
 privacySummary(scoped)
 const candidates=scoped.filter(x=>privacyMatch(x)&&criteria[mode](x)&&(!recent||x.new)&&(!rec||x.action===rec)&&(!site||x.site===site)&&(!q||(/^r\d{3,}$/.test(q)?x.id.toLowerCase()===q:x.search.includes(q)))&&(status===''||state(x)===+status))
 const fits=x=>(group<0||x.g===group)&&(!aud||x.aud===aud),time=x=>!y||year(x)===y
 const subset=candidates.filter(x=>fits(x)&&time(x))
 $('topics').innerHTML=topics.map((t,i)=>{let items=subset.filter(x=>x.topics[t]),n=items.length,r=count(items,x=>x.action==='Remove'),p=count(items,x=>x.g===0);return '<button class="'+(t===topic?'on':'')+'" onclick="pick('+i+')"><span class="line"><b>'+t+'</b><strong>'+n+'</strong></span><i><b style="width:'+(n?Math.max(2,n/Math.max(1,subset.length)*100):0)+'%"></b></i><small>'+p+' public · '+r+' to consider</small></button>'}).join('')
 $('recent').textContent=(recent?'Clear new filter':'New discoveries')+' ('+count(scoped,x=>!!x.new)+')'
 const base=candidates.filter(x=>!topic||x.topics[topic])
 const byyear=base.filter(fits),bygroup=base.filter(time)
 filtered=byyear.filter(time)
 const sort=$('sort').selectedIndex
 filtered.sort((a,b)=>(sort?0:Number(high(b))-Number(high(a))||recs.indexOf(a.action)-recs.indexOf(b.action)||Number(b.g===0)-Number(a.g===0)||Number(b.flag)-Number(a.flag))||(!a.date-!b.date)||a.date.localeCompare(b.date)*(sort===2?1:-1)||a.id.localeCompare(b.id))
 let series=years.map(yr=>byyear.filter(x=>year(x)===yr)),peak=Math.max(1,...series.map(a=>a.length))
 $('bars').innerHTML=series.map((a,i)=>{let n=a.length,p=count(a,x=>x.g===0),v=100*p/(n||1);return '<button class="'+(years[i]===y?'on':'')+'" title="'+years[i]+' · '+n+' records · '+p+' public" onclick="setYear(years['+i+'])"><b>'+n+'</b><i style="height:'+128*n/peak+'px;background:linear-gradient(to top,#10ad99 '+v+'%,#3565ce '+v+'%)"></i><span>'+'’'+years[i].slice(-2)+'</span></button>'}).join('')
 $('undated').textContent=num(count(byyear,x=>!x.date))+' undated';$('undated').classList.toggle('on',y==='none')
 let percent=0,stops=[]
 $('audlist').innerHTML=groups.map((t,i)=>{let n=count(bygroup,x=>x.g===i),prev=percent;percent+=100*n/(bygroup.length||1);stops.push(colors[i]+' '+prev+'% '+percent+'%');return '<button class="'+(group===i?'on':'')+'" onclick="setGroup('+i+')"><span><i class="dot" style="--c:'+colors[i]+'"></i>'+t+'</span><b>'+num(n)+'</b></button>'}).join('')
 $('ring').style.background=bygroup.length?'conic-gradient('+stops.join(',')+')':'#eff2f6';$('total').textContent=num(bygroup.length)
 $('chips').innerHTML=[mode?titles[mode]:'',groups[group],site,aud,y==='none'?'Undated':y,states[status],q,topic,rec,recent?'New only':'',privateFilter,val('evidence'),net==='All'?'':net].map((v,i)=>v?'<button onclick="removeChip('+i+')">'+esc(v)+' ×</button>':'').join('')
 $('label').textContent=num(filtered.length)+' matching records'
 page=Math.min(page,Math.max(0,Math.ceil(filtered.length/step)-1));let start=page*step
 $('list').innerHTML=filtered.slice(start,start+step).map((x,i)=>'<button class="row" onclick="detail('+(start+i)+')"><span>'+esc(x.site)+'<span class="sub">'+x.id+' · '+esc(x.kind)+'</span></span><span class="title"><b class="cut" dir="auto">'+esc(safeTitle(x))+'</b><span class="cut">'+badge(x.action)+(x.privacy.tags.length?'<span class="pill rec '+(high(x)?'sensitive':'protected')+'">'+(high(x)?'High privacy':'Privacy')+'</span>':'')+esc(Object.keys(x.topics).join(' · '))+'</span><span class="sub cut">'+esc(x.why)+'</span></span><span class="pill '+(x.g===0?'pub':'')+'">'+esc(x.aud)+(x.hidden?' · Hidden':'')+'</span><span class="date">'+(esc(x.date)||'—')+'</span><span class="pill '+(state(x)?'chosen':'')+'">'+states[state(x)]+'</span><span class="arrow">›</span></button>').join('')||'<div class="empty">No matches. <button class="link" onclick="reset()">Reset filters</button></div>'
 $('pages').textContent=filtered.length?(start+1)+'–'+Math.min(filtered.length,start+step)+' of '+num(filtered.length):'0 records'
 $('prev').disabled=!page;$('next').disabled=start+step>=filtered.length
}
function removeChip(i){if(i===10)privateFilter='';else if(i===11)$('evidence').value='';else if(i===12){net='All';$('site').value=''}else if(i===0)mode=0;else if(i===1)group=-1;else if(i===7)topic='';else if(i===9)recent=false;else $(['site','aud','year','status','query','topic','rec'][i-2]).value='';refresh()}
function show(content){modal.innerHTML='<div class="box">'+content+'</div>';if(!modal.open)modal.showModal();modal.scrollTop=0}
const closeBtn='<button aria-label="Close" onclick="modal.close()">✕</button>'
function detail(i){
 pos=i;let x=filtered[i];if(!x)return modal.close()
 let tags=(x.privacy.tags.length?'<div class="reviewnote"><b>'+esc(x.privacy.level)+' · '+esc(x.privacy.tags.join(' / '))+'</b><p>'+esc(x.privacy.why)+'</p><button class="link" id="reveal" onclick="revealText()">Reveal original</button></div>':'')+Object.entries(x.topics).map(([k,a])=>'<span class="tag">'+esc(k)+' · <bdi>'+esc(x.privacy.tags.length?'Matched':a.join(', '))+'</bdi></span>').join('')
 show('<div class="line"><h2>'+esc(x.site)+' · '+x.id+'</h2>'+closeBtn+'</div><p>'+esc(x.date||'Undated')+' · '+esc(x.aud)+' · '+esc(x.kind)+'</p><div class="content" id="originalText" dir="auto">'+esc(safeTitle(x))+'</div>'+tags+'<div class="explain">'+badge(x.action)+'<p>'+esc(x.why)+'</p><small>'+esc(x.note)+'</small></div><h3>Your choice</h3><div class="actions">'+states.map((s,j)=>limited(x)&&j>3?'':'<button class="'+(state(x)===j?'on':'')+'" onclick="decide('+j+')">'+s+'</button>').join('')+'</div><textarea id="memo" placeholder="Add a private note…" aria-label="Note">'+esc(marks[x.id]?.memo)+'</textarea><small id="hint">Choices stay in this browser. No account changes.</small><div class="foot"><a class="primary" target="_blank" rel="noreferrer noopener" href="'+esc(x.url)+'">'+(x.kind==='Index lead'?'Profile snapshot ↗':x.kind==='Press reference'&&!x.url.includes('x.com/')?'Read article ↗':x.url.includes('mail.google')?'View notification ↗':x.url.includes('recent-activity')?'Open activity ↗':'Open original ↗')+'</a><nav><button onclick="detail(pos-1)" '+(!i?'disabled':'')+'>Previous</button><button onclick="detail(pos+1)" '+(i+1===filtered.length?'disabled':'')+'>Next</button></nav></div>')
 if(x.imported){
 modal.querySelector('.actions').remove()
 $('memo').remove();$('hint').textContent='Preview only. Refresh to clear.'
 modal.querySelector('h3').textContent='Verify before deciding'
 if(!x.url)modal.querySelector('a')?.remove()
 return
 }
 $('memo').oninput=e=>{marks[x.id]={s:state(x),memo:e.target.value};save();$('hint').textContent=local?'Note saved locally':'Export before closing. Local storage blocked.'}
}
function decide(j){let x=filtered[pos];if(x.imported||limited(x)&&j>3)return;marks[x.id]={s:j,memo:$('memo').value};save();detail(pos);$('hint').textContent=local?'✓ Saved locally. No action taken.':'Export before closing.'}
modal.onclose=()=>refresh(true)
$('coverage').onclick=()=>show('<div class="line"><h2>Scan coverage</h2>'+closeBtn+'</div><p>Records may overlap. Public includes public groups. Each chart shows alternatives in its own dimension.</p>'+coverage.map(([s,v,t])=>'<div class="coverage"><h3>'+esc(s)+'</h3><b>'+esc(v)+'</b><p>'+esc(t)+'</p></div>').join(''))
$('methods').onclick=()=>show('<div class="line"><h2>Review guide</h2>'+closeBtn+'</div><p>Keywords and contextual review identify topics in available text. Matches can be incomplete or figurative. A topic is not evidence of conduct. Newsroom reporting is assessed separately from personal views.</p><h3>Consider removal</h3><p>Specific language may harm someone or read very differently without its original context. Inspect the source and decide individually.</p><h3>Review / Verify</h3><p>Check context, authorship, missing media and current visibility. Keep means no clear removal reason was found in the text available.</p><h3>Next step</h3><p>Choose an action on individual records, then export your selections and attach the file in chat. Nothing is sent automatically. The audit will verify exact originals and prepare a backup before requesting approval for account changes.</p>')
function choices(){return data.filter(x=>!x.imported&&state(x)>0&&(!limited(x)||state(x)<=3))}
function summary(){let a=choices();show('<div class="line"><h2>My choices · '+a.length+'</h2>'+closeBtn+'</div><p>Export the file and attach it to your audit chat to continue. Nothing will change until you approve the exact batch.</p><div class="explain">'+states.slice(1).map((s,i)=>s+' '+count(a,x=>state(x)===i+1)).join(' · ')+'</div>'+(a.length?'<button class="primary" onclick="download()">Export selections ↓</button>':'<p>Open a record and choose an action first.</p>')+a.map(x=>'<button class="reviewItem" onclick="revisit(\''+x.id+'\')"><b>'+x.id+' · '+esc(x.site)+' · '+states[state(x)]+'</b><span class="cut" dir="auto">'+esc(safeTitle(x))+'</span></button>').join(''))}
function revisit(id){net='All';reset();detail(filtered.findIndex(x=>x.id===id))}
function download(){let rows=choices().map(x=>({id:x.id,url:x.url,site:x.site,date:x.date,choice:states[state(x)],note:marks[x.id].memo||''}));if(!rows.length)return summary();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({audit,choices:rows},null,2)],{type:'application/json'}));a.download='footprint-selections.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('discuss').onclick=summary;$('export').onclick=download
$('recent').onclick=()=>{let next=!recent;reset(false);recent=next;refresh()}
$('reset').onclick=()=>{net='All';reset()};$('undated').onclick=()=>setYear('none')
for(let k of ['site','aud','year','status','query','sort','rec','evidence'])$(k).oninput=()=>{if(k==='aud')group=-1;refresh()}
for(let k of ['prev','next'])$(k).onclick=()=>{page+=k==='prev'?-1:1;refresh(true);$('table').scrollIntoView()}
function init(a){rawData=a;
 audit=a.audit;key=a.storage||audit;coverage=a.c
 try{marks=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{local=false}
 data=a.d.map(prepare).map(x=>({...x,g:({'Public':0,'Public group':0,Friends:1,'Friends of friends':1,'Private group':2,Custom:3,'Only me':3})[x.aud]??4,search:[x.id,x.site,x.title,x.note,x.why,x.url,x.kind,...x.privacy.tags,...Object.keys(x.topics)].join(' ').toLowerCase()}))
 years=[...new Set(data.map(year).filter(v=>/^\d{4}$/.test(v)))].sort()
 $('asof').textContent='Snapshot · '+a.asOf+' · Review first, then export your choices'
 opts('site','All sources',[...new Set(data.map(x=>x.site))].sort((a,b)=>count(data,x=>x.site===b)-count(data,x=>x.site===a)).map(s=>[s,s]))
 opts('evidence','All evidence',[...new Set(data.map(x=>x.kind))].sort().map(s=>[s,s]));opts('aud','All audiences',labels.map(s=>[s,s]));opts('status','All choices',states.map((s,i)=>[i,s]));opts('rec','All suggestions',recs.map(s=>[s,s==='Remove'?'Consider removal':s]));opts('year','All years',[...years].reverse().map(y=>[y,y]).concat([['none','Undated']]))
 refresh()
}
$('privInfo').onclick=()=>show('<div class="line"><h2>Privacy review</h2>'+closeBtn+'</div><p>Possible matches are masked in lists and open behind a reveal button. Masking is a display safeguard. Original text is still in your private dataset. Photos, videos and text outside the collected excerpt have not been scanned.</p><h3>High priority</h3><p>Review sensitive combinations such as a child’s health or routines, home clues with contact details, and private identifiers. Consider redaction or a smaller audience.</p><h3>Context</h3><p>Business lines and public places may be intentional. A birthday greeting does not establish a date of birth. No contact values are included in the selection export unless you write them in a note or they are part of a source URL.</p>')
$('jump').onclick=()=>$('table').scrollIntoView({behavior:'smooth'})
$('importBtn').onclick=importDialog
fetch('./data.json').then(r=>r.json()).then(init).catch(()=>{$('label').textContent='Could not load the audit. Refresh to try again.'})
