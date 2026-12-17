'use strict';
const $=id=>document.getElementById(id),tick=()=>new Promise(ok=>setTimeout(ok,0));
let state,plan,page=0,visible=[],busy=false;
function log(s,bad=false){$('log').textContent=s;$('log').className=bad?'bad':''}
function controls(on){busy=on;$('file').disabled=on||!state;$('preview').disabled=on||!$('file').files.length||!state;$('send').disabled=on||!plan?.total||state?.paused;$('undo').disabled=on||!state||state.previous===null||state.paused}
async function api(path,body){
 const r=await fetch('/booth-update/'+path,body?{method:'POST',headers:{'content-type':'application/json','X-C109-Update':'1'},body:JSON.stringify({...body,base:state.etag||''})}:{cache:'no-store'});
 const v=await r.json();if(!r.ok)throw Error(v.error||'请求失败');return v
}
function reset(){plan=null;visible=[];page=0;for(const k of ['new','changed','pics','more'])$(k).textContent='—';$('filter').value='';draw()}
async function refresh(){
 state=null;controls(true);reset();
 try{
  state=await api('state');state.byId=new Map();
  for(const [day,halls] of Object.entries(state.directory))for(const [booth,items] of Object.entries(halls))for(const [suffix,circle,author,g,id] of items)state.byId.set(String(id),{day,booth:booth+suffix,circle});
  $('version').textContent=(state.id?'当前版本 '+state.id.slice(0,8):'当前为随站发布的初始数据')+(state.time?'　·　'+new Date(state.time).toLocaleString():'')+'　·　名录 '+state.byId.size+' 个摊位';
  if(state.paused)log('配额保护中，暂时只能预览。',true)
 }catch(e){log(e.message,true)}finally{controls(false)}
}
function draw(){
 const rows=$('rows');rows.replaceChildren();
 for(const entry of visible.slice(page*40,page*40+40)){
  const tr=rows.insertRow();
  for(const x of entry.cols)tr.insertCell().textContent=x;
  const td=tr.insertCell();if(entry.photo){const img=new Image();img.alt='预览';img.src='data:image/webp;base64,'+entry.photo;td.append(img)}else td.textContent='—';
  tr.insertCell().textContent=entry.why
 }
 const n=Math.max(1,Math.ceil(visible.length/40));$('count').textContent=visible.length+' 条 · 第 '+(page+1)+' / '+n+' 页';$('prev').disabled=!page;$('next').disabled=page+1>=n
}
$('prev').onclick=()=>{page--;draw()};$('next').onclick=()=>{page++;draw()};
$('filter').oninput=()=>{page=0;visible=(plan?.rows||[]).filter(x=>(x.cols.join(' ')+x.why).toLowerCase().includes($('filter').value.trim().toLowerCase()));draw()};
$('file').onchange=()=>{reset();$('files').textContent=Array.from($('file').files,f=>f.name).join('、');log('选择完成，点击生成预览。');controls(false)};
function info(d){
 const x={};const p=d.pixiv?.match(/\/(\d+)\/?$/);if(p)x.p=p[1];
 for(const im of d.images||[]){
  const u=im.url||'',k=['https://img.comicmarket-labo.com/c/','https://img.comicmarket-labo.com/s/melon/','https://comicmarket-labo.com/promo/'].findIndex(v=>u.startsWith(v));
  if(k>=0)(x.i??=[]).push([k,u.split(k===2?'/promo/':'labo.com/')[1]])
 }
 return x
}
async function thumb(bytes){
 if(bytes.length<26000&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,16))==="WEBPVP8 "&&(bytes[26]+256*bytes[27])===128&&(bytes[28]+256*bytes[29])===128)return btoa(String.fromCharCode(...bytes));
 const im=await createImageBitmap(new Blob([bytes]));const n=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,128,128);im.close();
 const url=c.toDataURL('image/webp',.78);if(!url.startsWith('data:image/webp;'))throw Error('请使用新版 Edge 或 Chrome');return url.split(',')[1]
}
async function readDb(file,records,photos,stats){
 if(file.size>350*1024*1024)throw Error('文件较大，请按日期或增量拆分');
 let bytes=new Uint8Array(await file.arrayBuffer());
 if(/\.zip$/i.test(file.name)){
  let size=0;
  const all=fflate.unzipSync(bytes,{filter:f=>{if(!/\.(sqlite3?|db)$/i.test(f.name))return false;size+=f.originalSize;if(size>450*1024*1024)throw Error('解压体积过大，请拆分');return true}});
  if(Object.keys(all).length!==1)throw Error('ZIP 需要包含一份采集数据库');
  bytes=Object.values(all)[0]
 }
 const SQL=await initSqlJs(),db=new SQL.Database(bytes);
 try{
  db.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON');
  const tables=new Set(db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0]?.values.flat()||[]);
  const handles=new Set();
  if(!tables.has('booths'))throw Error('请选择 C109 采集数据库');
  const rows=db.exec("SELECT id,day,booth,data FROM booths WHERE checked>0 AND coalesce(error,'')=''")[0]?.values||[];
  for(const [key,day,booth,raw] of rows){
   const id=String(key),ref=state.byId.get(id);
   if(!ref||String(day)!==ref.day||booth.slice(1)!==ref.booth)throw Error('名录不匹配，已停止。请检查 '+booth);
   const data=JSON.parse(raw),h=(data.handle||'').toLowerCase().replace(/^@/,'');
   if(h&&(!/^[a-z0-9_]{1,15}$/.test(h)||h==='__proto__'))throw Error('账号格式异常 '+booth);
   if(records.has(id))throw Error('多份文件包含同一摊位，请分别处理 '+booth);
   records.set(id,{h,x:info(data),booth});if(h)handles.add(h)
  }
  const links=new Map();
  if(tables.has('x_identity'))for(const [uid,h] of db.exec("select cast(uid as text),lower(handle) from x_identity where handle is not null")[0]?.values||[])links.set(uid,h);
  for(const [t,q] of [['x_avatar_id','select cast(uid as text),lower(current_handle),body from x_avatar_id where length(body)>0'],['x_avatar',"select '',lower(handle),body from x_avatar where length(body)>0"]]){
   if(!tables.has(t))continue;
   const stmt=db.prepare(q);
   try{while(stmt.step()){
    const [uid,h,b]=stmt.get(),name=h||links.get(uid);
    if(!name){stats.unlinked++;continue}
    if(!handles.has(name)||photos.has(name))continue;
    try{photos.set(name,await thumb(b))}catch{stats.failed++}
    if(photos.size%100===0){log('正在生成头像预览 · '+photos.size);await tick()}
   }}finally{stmt.free()}
  }
 }finally{db.close()}
}
async function preview(){
 reset();controls(true);
 try{
  const records=new Map(),pics=new Map(),stats={failed:0,unlinked:0},rows=[],accounts={},extra={},photos=new Map();
  let added=0,changed=0,locked=0;
  for(const file of $('file').files){log('正在读取 '+file.name);await tick();await readDb(file,records,pics,stats)}
  if(!records.size)throw Error('没有采集成功的记录');
  for(const [id,{h,x,booth}] of records){
   const ref=state.byId.get(id),old=state.account[id],prev=old?.x?.toLowerCase()||'',why=[];
   let now=prev;
   if(h&&h!==prev){
    if(old?.contributorChecked){locked++;why.push('保留人工核对')}
    else{accounts[id]={x:h};now=h;if(prev){changed++;why.push('换账号')}else{added++;why.push('新增账号')}}
   }
   if(Object.keys(x).length){
    const o=state.extra[id]||{},v={...o,...x};
    if(JSON.stringify(v)!==JSON.stringify(o)){extra[id]=v;why.push('作品资料')}
   }
   let photo;
   if(now&&now===h&&pics.has(h)){photo=pics.get(h);photos.set(h,photo);why.push(state.photos[h]?'刷新头像':'补头像')}
   if(why.length)rows.push({cols:['12/'+ref.day+' · '+booth,ref.circle,prev?'@'+prev:'—',now?'@'+now:'—'],photo,why:why.join(' · ')})
  }
  const count=Object.keys(extra).length;plan={rows,accounts,extra,photos,total:added+changed+count+photos.size};
  for(const [id,n] of Object.entries({new:added,changed,pics:photos.size,more:count}))$(id).textContent=n;
  visible=rows;draw();log('已读 '+records.size+' 个摊位，保护 '+locked+' 条人工核对。无法关联头像 '+stats.unlinked+' 张，解码失败 '+stats.failed+' 张。头像按账号刷新，未上传。')
 }catch(e){log('预览失败 · '+e.message,true)}finally{controls(false)}
}
$('preview').onclick=preview;
$('send').onclick=async()=>{
 if(plan?.photos.size>1280){log('一次最多发布 1,280 张头像，请选择较小的增量包。',true);return}
 if(!plan?.total||busy||!confirm('确认更新公开地图？将提交 '+Object.keys(plan.accounts).length+' 个账号关联、'+Object.keys(plan.extra).length+' 条作品资料和 '+plan.photos.size+' 张头像。'))return;
 controls(true);
 try{
  const arr=[...plan.photos],batches=[];
  for(let i=0;i<arr.length;i+=40){
   const part=arr.slice(i,i+40);log('暂存头像 '+i+' / '+arr.length+'，请保持页面打开');
   const {id}=await api('images',{images:part.map(x=>x[1])});batches.push({id,handles:part.map(x=>x[0])})
  }
  log('正在校验并发布…');const result=await api('publish',{accounts:plan.accounts,extra:plan.extra,batches});
  await refresh();if(!state||state.id!==result.id)throw Error('请刷新核对线上版本');
  log('已发布，刷新地图即可查看。')
 }catch(e){log('未确认发布 · '+e.message+'。请先刷新核对版本。',true)}finally{controls(false)}
};
$('undo').onclick=async()=>{
 if(busy||!confirm('确认切换到上一个数据版本？'))return;controls(true);
 try{const result=await api('rollback',{});await refresh();if(state?.id===result.id)log('已回退，刷新地图即可查看。')}catch(e){log(e.message,true)}finally{controls(false)}
};
refresh();
