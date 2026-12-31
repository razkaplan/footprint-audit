function importDialog(){
 show('<div class="line"><h2>Preview an archive</h2>'+closeBtn+'</div><p>Select extracted X tweets.js or tweets-part files, or Facebook posts, group posts and comments JSON. Choose only your own files. No messages, ZIP files or media.</p><p>Preview stays in this tab until refresh. Decisions are disabled for preview rows. Supply files separately in your private audit chat to verify records.</p><input type="file" id="files" multiple accept=".js,.json"><p id="report" role="status"></p>')
 $('files').onchange=async e=>{
 let rows=[],skip=0,seen=new Set(data.map(signature))
 for(let f of e.target.files){
 try{
 if(!/^(?:tweets?(?:-part\d+)?\.js|(?:your_|group_|your_group_)?(?:posts|comments)[\w-]*\.json)$/i.test(f.name)){skip++;continue}
 let items=parseRecords(await f.text(),/\.js$/i.test(f.name))
 if(!items.length)skip++
 for(let row of items){
 let key=signature(row)
 if(seen.has(key))continue
 seen.add(key);rows.push({...row,id:'Preview'+(data.length+rows.length+1)})
 }
 }catch{skip++}
 }
 if(rows.length){net='All';reset(false);init({...rawData,d:rawData.d.concat(rows)});$('evidence').value='Archive preview';refresh()}
 $('report').textContent=rows.length+' new previews added. '+skip+' unsupported, unreadable or empty files. Close this panel to review.'
 }
}
function signature(x){return x.site==='X'&&x.url.match(/status\/(\d+)/)?.[1]||[family(x),x.date,x.title.trim()].join('|')}
function parseRecords(s,isX){
 let obj=JSON.parse(s.trim().replace(/^window\.YTD\.tweets?\.part\d+\s*=\s*/,'').replace(/;\s*$/,'')),out=[]
 for(let a of Array.isArray(obj)?obj:obj.comments_v2||obj.group_posts_v2||obj.posts||[]){
 let t=a.tweet||a,id=t.id_str||t.id,title=isX?t.full_text||t.text:a.data?.[0]?.post||a.data?.[0]?.comment?.comment
 if(typeof title!=='string'||!title.trim()||isX&&!/^\d+$/.test(String(id)))continue
 if(!isX&&/^[\x00-\xff]+$/.test(title))try{title=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(title,c=>c.charCodeAt(0)))}catch{}
 let d=new Date(isX?t.created_at:a.timestamp*1000),tags={}
 ;[/election|politic|בחירות|ממשלה/i,/news|חדשות/i,/cannabis|drugs|סמים|קנאביס/i,/casino|poker|gambling|הימורים/i,/beer|wine|alcohol|בירה|אלכוהול/i,/crime|murder|רצח/i,/fuck|shit/i,/\bAI\b|startup|הייטק/i].forEach((r,i)=>{let m=title.match(r);if(m)tags[topics[i]]=[m[0]]})
 out.push({site:isX?'X':'Facebook archive',title,url:isX?'https://x.com/i/web/status/'+id:'',date:isNaN(d)?'':d.toISOString().slice(0,10),topics:tags,kind:'Archive preview',action:'Verify',aud:'Unknown',hidden:false,new:true,imported:true,why:'Preview only. Verify the author, original and current audience.',note:'Temporary text scan. No decisions saved.'})
 }
 return out
}
