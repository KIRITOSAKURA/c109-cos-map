const boothUpdate=(()=>{
 const center='/statistics',view='/statistics?view=booth-update',root='/booth-update',key='c109/live-v1/',pointer=key+'current.json',safe=/^[a-z0-9_]{1,15}$/,uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;
 const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
 const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{...headers,'content-type':'application/json; charset=utf-8'}});
 const fail=(msg,status=400)=>{throw Object.assign(new Error(msg),{status})};
 const check=(ok,msg)=>{if(!ok)fail(msg||'文件格式不符')};
 function owner(r,e){return ownerPlanStatus(r,e)===200}
 const maxBatches=32;
 let memo=null;
 async function published(bucket){
  if(!bucket)return null;
  if(memo&&memo.until>Date.now())return memo;
  const state=await read(bucket);
  const delta=await version(bucket,state.id);
  const avatars=new Set(Object.values(delta.photos));
  return memo={until:Date.now()+20000,delta,avatars};
 }
 async function overlay(page,delta){
  if(!delta)return page;
  if(Object.keys(delta.accounts).length)page=inject(page,'contributed-accounts',obj=>{for(const [id,v] of Object.entries(delta.accounts))if(!obj[id]?.contributorChecked)obj[id]=v});
  if(Object.keys(delta.photos).length||Object.keys(delta.extra).length)page=inject(page,'circle-media',obj=>{Object.assign(obj.photos,delta.photos);for(const [id,patch] of Object.entries(delta.extra))obj.extra[id]={...obj.extra[id],...patch}});
  return page;
 }
 async function mapPage(r,e,protection){
  let page=PAGE;
  try{
   const data=protection?.paused?memo:await published(e.BUCKET);
   page=await overlay(page,data?.delta)
  }catch{console.warn('C109 booth overlay unavailable; serving bundled map')}
  if(owner(r,e))page=page.replace('<a id="lk-source"', '<a href="'+view+'">数据更新</a><a id="lk-source"');
  return page;
 }
 function block(page,k){const tag='id="lk-'+k+'">',i=page.indexOf(tag),a=i+tag.length,b=page.indexOf('</script>',a);check(i>=0&&b>a,'页面结构不兼容');return [a,b,JSON.parse(page.slice(a,b))]}
 function inject(page,k,fn){const [a,b,obj]=block(page,k);fn(obj);return page.slice(0,a)+JSON.stringify(obj).replaceAll('<','\\u003c')+page.slice(b)}
 const blank=()=>({accounts:{},extra:{},photos:{}});
 async function read(bucket){
  const obj=await bucket.get(pointer);
  const state=obj?await obj.json():{id:'',previous:null,time:''};
  return {...state,etag:obj?.etag||null}
 }
 async function version(bucket,id){if(!id)return blank();check(uuid.test(id));const v=await bucket.get(key+'v/'+id);if(!v)fail('找不到已保存版本',503);return v.json()}
 function validate(data){
  const clean=blank(),lookup=block(PAGE,'directory')[2][1],accounts=block(PAGE,'contributed-accounts')[2],valid=new Set();
  for(const day of Object.values(lookup))for(const rows of Object.values(day))for(const row of rows)valid.add(String(row[4]));
  check(data.accounts&&data.extra&&typeof data.accounts==='object'&&typeof data.extra==='object');
  for(const [id,u] of Object.entries(data.accounts)){
   check(valid.has(id)&&typeof u.x==='string'&&safe.test(u.x)&&u.x!=='__proto__');
   if(!accounts[id]?.contributorChecked)clean.accounts[id]={x:u.x,fromCatalog:true};
  }
  for(const [id,o] of Object.entries(data.extra)){
   check(valid.has(id));const out={};
   if(o.p){check(typeof o.p==='string'&&/^\d{1,20}$/.test(o.p));out.p=o.p}
   if(o.i){check(Array.isArray(o.i)&&o.i.length<=100);
    out.i=o.i.map(([kind,path])=>{check([0,1,2].includes(kind)&&typeof path==='string'&&path.length<1024&&/^[A-Za-z0-9_+./%~-]+$/.test(path)&&!path.includes('..')&&(kind===2||path.startsWith(kind===0?'c/':'s/melon/')),'作品链接格式不符');return [kind,path]})}
   if(out.i?.length||out.p)clean.extra[id]=out;
  }
  return clean
 }
 async function swap(bucket,old,id){
  const state={id,previous:old.id,time:new Date().toISOString()};
  const ok=await bucket.put(pointer,JSON.stringify(state),{onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
  if(!ok)fail('已有其他版本发布，请刷新后重新预览',409);
  memo=null;
  return json(state)
 }
 async function route(r,e,protection){
  const url=new URL(r.url),p=url.pathname,b=e.BUCKET,get=r.method==='GET';
  if(p!==root&&!p.startsWith(root+'/'))return null;
  try{
   const match=p.match(/^\/booth-update\/avatar\/([a-f0-9-]+)\/(\d{1,2})$/);
   if(match&&get&&uuid.test(match[1])){
    if(protection?.paused)return new Response(null,{status:503,headers});
    const active=await published(b);
    if(!active?.avatars.has(p))return new Response(null,{status:404,headers});
    const item=await b?.get(key+'images/'+match[1]);const str=item&&(await item.json())[Number(match[2])];
    if(!str)return new Response(null,{status:404});
    return new Response(Uint8Array.from(atob(str),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}})
   }
   if(!owner(r,e)){
    if(get&&[root,root+'/'].includes(p))return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>C109 摊位数据更新</title><p>此页面仅站主可用。</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Fstatistics%3Fview%3Dbooth-update">用站主 ChatGPT 账号登录</a></html>',{status:403,headers:{...headers,'content-type':'text/html; charset=utf-8'}});
    return json({error:'请使用站主账号登录原站。'},403);
   }
   if(get&&[root,root+'/'].includes(p))return new Response(null,{status:302,headers:{...headers,location:view}});
   if(get&&['app.js','sql.js','zip.js'].some(n=>p===root+'/'+n))return new Response(BUFILES[p.slice(root.length+1)],{headers:{...headers,'content-type':'application/javascript; charset=utf-8'}});
   if(!b)return json({error:'未绑定 BUCKET，无法更新。'},503);
   if(get&&p===root+'/state'){
    if(protection?.paused)return json({error:'站点配额保护中，更新后台已暂停。'},503);
    const state=await read(b),d=await version(b,state.id);
    const account=block(PAGE,'contributed-accounts')[2],media=block(PAGE,'circle-media')[2];
    for(const [id,a] of Object.entries(d.accounts))if(!account[id]?.contributorChecked)account[id]=a;
    return json({...state,account,extra:{...media.extra,...d.extra},photos:{...Object.fromEntries(Object.keys(media.photos).map(k=>[k,true])),...d.photos},directory:block(PAGE,'directory')[2][1],paused:!!protection?.paused})
   }
   if(['/images','/publish','/rollback'].some(x=>p===root+x)&&r.method==='POST'&&r.headers.get('Origin')===url.origin&&r.headers.get('content-type')==='application/json'&&r.headers.get('X-C109-Update')==='1'){
    if(!protection||protection.paused)return json({error:'站点配额保护中，更新已暂停'},503);
    const limit=p.endsWith('/images')?1800000:8000000;
    const length=Number(r.headers.get('content-length'));
    check(Number.isSafeInteger(length)&&length>=0&&length<=limit,'文件过大，请按批次拆分');
    check(r.body,'缺少请求内容');
    const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,body='';
    try{for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;
     if(size>limit){await reader.cancel();fail('文件过大，请按批次拆分',413)}
     body+=decoder.decode(chunk.value,{stream:true});
    }}finally{reader.releaseLock()}
    body+=decoder.decode();let data;try{data=JSON.parse(body)}catch{fail('请求格式错误')};check(data&&typeof data==='object'&&!Array.isArray(data));
    const old=await read(b);
    if((old.etag||'')!==data.base)fail('当前版本已变化，请刷新页面',409);
    if(p===root+'/rollback'){check(old.previous!==null,'无历史版本');await version(b,old.previous);return await swap(b,old,old.previous)}
    if(p===root+'/images'){
     check(Array.isArray(data.images)&&data.images.length>0&&data.images.length<=40);
     for(const str of data.images){
      check(typeof str==='string'&&str.length<=40000);const bytes=atob(str);
      check(bytes.slice(0,4)==='RIFF'&&bytes.slice(8,12)==='WEBP'&&bytes.length>24,'头像格式错误')
     }
     const id=crypto.randomUUID();await b.put(key+'images/'+id,JSON.stringify(data.images));return json({id})
    }
    if(p===root+'/publish'){
     const clean=validate(data),v=await version(b,old.id);
     check(Array.isArray(data.batches)&&data.batches.length<=maxBatches,'一次最多 1,280 张头像，请拆分后重试');
     for(const batch of data.batches){
      check(uuid.test(batch.id)&&Array.isArray(batch.handles)&&batch.handles.length<=40);
      const blob=await b.get(key+'images/'+batch.id);check(blob&&(await blob.json()).length===batch.handles.length,'头像上传不完整');
      batch.handles.forEach((h,i)=>{check(typeof h==='string'&&safe.test(h)&&h!=='__proto__');clean.photos[h]=root+'/avatar/'+batch.id+'/'+i})
     }
     check(Object.values(clean).some(o=>Object.keys(o).length),'没有可更新内容');
     for(const k of ['accounts','photos'])Object.assign(v[k],clean[k]);
     for(const [id,patch] of Object.entries(clean.extra))v.extra[id]={...v.extra[id],...patch};
     const snapshot=JSON.stringify(v);check(new TextEncoder().encode(snapshot).length<=8000000,'版本累计资料已达容量上限');
     const id=crypto.randomUUID();await b.put(key+'v/'+id,snapshot);return await swap(b,old,id)
    }
   }
   return json({error:'无效操作或来源'},403)
  }catch(err){return json({error:err.status?err.message:'读取或保存失败，请重新检查版本和存储。'},err.status||500)}
 }
 const navStyle='<style>.c109-admin-tabs{display:flex;flex-wrap:wrap;gap:.55rem;margin:0 0 1rem;padding:.6rem;border:1px solid #353441;border-radius:14px;background:#161822}.c109-admin-tabs a{display:inline-flex;align-items:center;min-height:40px;padding:.35rem .8rem;border-radius:9px;color:#cfd2e0;text-decoration:none;font:600 14px/1.4 system-ui}.c109-admin-tabs a:hover{background:#252636;color:#fff}.c109-admin-tabs a:focus-visible{outline:2px solid #faa6bf;outline-offset:1px}.c109-admin-tabs a[aria-current="page"]{background:#f58eaf;color:#180c16}.c109-admin-role{margin-left:auto;align-self:center;padding:0 .5rem;color:#b9bbca;font-size:12px}</style>';
 function adminNav(active,period=7){
  const base=center+(period===30?'?days=30':'');
  return '<nav class="c109-admin-tabs" aria-label="C109 数据中心功能"><a href="'+base+'"'+(active==='stats'?' aria-current="page"':'')+'>访问与运营</a><a href="'+base+'#quota">Cloudflare 额度</a><a href="'+view+'"'+(active==='update'?' aria-current="page"':'')+'>摊位数据更新</a><span class="c109-admin-role">仅站主可见</span></nav>';
 }
 function dashboard(html,r,e,period){
  if(!owner(r,e))return html;
  return html.replace('</head>',navStyle+'</head>').replace('</header><div class="layout">','</header>'+adminNav('stats',period)+'<div class="layout">');
 }
 function page(r,e){
  const h={...headers,'content-type':'text/html; charset=utf-8','x-robots-tag':'noindex, nofollow, noarchive'};
  if(!owner(r,e))return json({error:'请使用站主账号登录原站。'},403);
  const html=BUFILES.html.replace('<!--C109_ADMIN_STYLE-->',navStyle).replace('<!--C109_ADMIN_NAV-->',adminNav('update'));
  return new Response(html,{headers:h});
 }
 return {route,mapPage,dashboard,page}
})();
