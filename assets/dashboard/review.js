const privateTypes=['Children','Health','Home & routines','Personal dates','Phone','Email','Family','Personal identifiers','Business contacts']
function inspectPrivacy(x){
 if(x.privacy)return x.privacy
 let t=x.title.replace(/https?:\/\/\S+/gi,' '),tags=[]
 function detect(label,re){if(re.test(t))tags.push(label)}
 detect('Email',/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)
 detect('Phone',/(?:^|[^\d])(?:(?:\+972[ .-]?|0)(?:[57]\d|[23489])(?:[ .-]?\d){7}|\+\d(?:[- ().]*\d){9,14}|\(\d{3}\)\s*\d{3}-\d{4})(?!\d)/)
 detect('Children',/\b(?:my|our) (?:[\d -]+year.old |young |little )?(?:baby|kid[s]?|toddler|daughter|son|children|child)\b|הבן (שלי|שלנו)|הבת (שלי|שלנו)|תינוק[ית]?נו|הילד(?:ה|ים)? (?:שלנו|שלי)|בני בן \d|בתי בת \d|ילדיי|הקטנ[הי] שלי|מחפש[ת]? מטפל[ת.]/i)
 detect('Home & routines',/my address|our address|i live at|our house|at my place|pick .* up from school|\b\d{1,5} [A-Za-z .'-]{2,30} (?:St|Road|Rd|Lane|Blvd|Avenue|Street)\b|(?:רחוב |רח[׳'] |שדרות )[א-ת '"׳-]{2,23} \d{1,4}|בבית שלנו|הדירה שלנו|הכתובת שלי|אצלנו בבית|מספר דירה|הבית שלי|קוד כניסה|הגן של(?:י|נו)/i)
 detect('Personal dates',/\b(?:my birthday|born on|wedding anniversary|date of birth|our anniversary|due date)\b|נולד(?:תי|ה)? ב[-־ ]?\d|תאריך לידה|יום הולדת|יומולדת|התחתנו ב|יום הנישואין/i)
 detect('Family',/\b(?:my wife|my husband|my spouse|my family)\b|אשתי|בעלי ואני|משפחתי ואני|למשפחה שלי|אחותי הקטנה/i)
 detect('Health',/(?:my |our |שלי |שלנו |עבר(?:תי|ה)? |אובחנ).{0,42}(?:surgery|diagnos|hospital|medical|ניתוח|אושפז|אובחן|מחלה|בית חולים)|(?:i was|he was|she was) diagnosed/i)
 detect('Personal identifiers',/(?:passport|ID number|bank account|door code|access code|תעודת זהות|מספר דרכון|סיסמ[אה]|קוד לדלת|חשבון בנק|ת\.ז\.).{0,12}\d{3,}|(?:^|\s)\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}(?!\d)/i)
 let high=tags.includes('Personal identifiers')||tags.includes('Children')&&tags.some(t=>['Health','Home & routines'].includes(t))
 return {tags,level:high?'High':'Check',why:'Check the original context and audience. Redact identifying details or restrict visibility if they are personal. This is a possible match, not verified ownership.'}
}
const family=x=>x.site.startsWith('Facebook')?'Facebook':['Instagram','X','LinkedIn','Reddit'].includes(x.site)?x.site:'Other'
const networks=['All','Facebook','X','Instagram','Reddit','LinkedIn','Other']
const netColors=['#273751','#2864d8','#152335','#b73782','#c34b22','#116aa5','#7664ba']
let net='All',privateFilter='',queue='',rawData
const safeTitle=x=>x.privacy.tags.length?'Hidden for privacy · '+x.privacy.tags.join(' / '):x.title
const limited=x=>['Index lead','External reference','Press reference','Unconfirmed author','Mention'].includes(x.kind)
const high=x=>x.privacy.level==='High',isPublic=x=>x.g===0
function sourceSwitch(i){
 net=networks[i];reset(false);refresh()
}
function privacyPick(v){privateFilter=privateFilter===v?'':v;refresh()}
function paintSources(scope){
 $('networks').innerHTML=networks.map((n,i)=>{
 let nrows=n==='All'?data:data.filter(x=>family(x)===n)
 return '<button aria-pressed="'+(net===n)+'" style="--net:'+netColors[i]+'" onclick="sourceSwitch('+i+')"><i>'+['◫','f','𝕏','◎','r','in','···'][i]+'</i><span>'+(n==='All'?'All sources':n)+'<b>'+num(nrows.length)+'</b></span></button>'}).join('')
 let options=[...new Set(scope.map(x=>x.site))],v=$('site').value
 opts('site','All categories',options.map(s=>[s,s+' ('+num(count(scope,x=>x.site===s))+')']))
 $('site').value=options.includes(v)?v:''
 $('site').parentElement.hidden=options.length<2
 let known=scope.map(year).filter(y=>y!=='none').sort()
 let span=known.length?known[0]+'–'+known.at(-1):'No dates'
 $('scopeText').textContent=(net==='All'?'All sources':net)+'  /  '+num(scope.length)+' records · '+span+' · '+count(scope,x=>year(x)==='none')+' undated'
 $('gap').textContent=net==='X'?'Partial timeline. Filter by evidence to separate profile posts from historical notifications and unverified leads.':net==='Facebook'?'Choose posts, groups or comments above. The activity log has gaps, especially in older comments and groups.':net==='Instagram'?'Links only. Images, people in photos and captions still need review.':'Counts reflect collected records, including possible overlaps. Select a network to focus the entire dashboard.'
}
function privacySummary(rows){
 let a=rows.filter(x=>x.privacy.tags.length)
 let options=[['Any','Privacy matches',a.length],['High','High priority',count(a,high)],['Public','Public matches',count(a,isPublic)],...privateTypes.map(t=>[t,t,count(a,x=>x.privacy.tags.includes(t))])]
 $('privateButtons').innerHTML=options.map(([v,label,n])=>'<button aria-pressed="'+(privateFilter===v)+'" onclick="privacyPick(\''+v+'\')">'+label+' <b>'+n+'</b></button>').join('')
}
function privacyMatch(x){let p=x.privacy;if(!privateFilter)return true
 return !!p.tags.length&&(privateFilter==='Any'||privateFilter==='High'&&high(x)||privateFilter==='Public'&&isPublic(x)||p.tags.includes(privateFilter))}
function revealText(){let x=filtered[pos],e=$('originalText');let masked=e.dataset.visible!=='1';e.textContent=masked?x.title:safeTitle(x);e.dataset.visible=masked?'1':'0';$('reveal').textContent=masked?'Hide original':'Reveal original'}
function prepare(v){
 let x={...v},p=inspectPrivacy(x)
 x.privacy=p
 if(p.tags.length&&p.level!=='Context'&&x.action==='Keep'){
  x.action='Review';x.why='Check identifying details before keeping this visible.'
 }
 return x
}
