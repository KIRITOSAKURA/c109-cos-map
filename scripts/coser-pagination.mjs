import { readFileSync, writeFileSync } from "node:fs";
const file="dist/server/index.js";
const source=readFileSync(file,"utf8"),nl=source.indexOf("\n");
if(!source.startsWith("const PAGE=")||source[nl-1]!==";")throw Error("C109 PAGE source missing");
let h=JSON.parse(source.slice(11,nl-1));
function one(a,b){if(h.split(a).length!==2)throw Error("C109 pagination anchor mismatch: "+a.slice(0,100));h=h.replace(a,()=>b);}
one('<div id="person-list" aria-label="Coser 名单"></div>',
    '<nav id="person-pagination" class="person-pagination" aria-label="Coser 名单分页" tabindex="-1" hidden></nav><div id="person-list" aria-label="Coser 名单"></div>');
one('#person-index{scroll-margin-top:16px}',
    '#person-index{scroll-margin-top:16px}\n.person-pagination{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 12px}.person-pagination[hidden]{display:none}.person-pagination select,.person-pagination button{min-height:40px;margin:0}.person-pagination button:disabled{opacity:.48;cursor:default}.person-pagination:focus-visible{outline:2px solid currentColor;outline-offset:3px}');
one('activeProfile=key;profileOpen=true;fieldView("coser");','activeProfile=key;profileOpen=true;profilePageJump=true;fieldView("coser");');
one('function paintPeople(){',`const profilePageSize=100;
let profilePage=0,profilePageFilter=null,profilePageJump=false,profilePageCount=0;
const profilePageLabels={
 "zh-CN":["Coser 名单分页","上一页","下一页","跳到 Coser 页码","第 "," 页"," 人"],
 "zh-TW":["Coser 名單分頁","上一頁","下一頁","跳到 Coser 頁碼","第 "," 頁"," 人"],
 ja:["コスプレイヤー一覧のページ","前へ","次へ","ページへ移動",""," ページ"," 人"],
 ko:["코스어 목록 페이지","이전","다음","페이지로 이동",""," 페이지","명"]
};
function profilePager(total){
 const nav=get("person-pagination"),pages=Math.ceil(total/profilePageSize);
 profilePageCount=total;nav.replaceChildren();nav.hidden=pages<2;if(nav.hidden)return;
 const [label,back,forward,go,prefix,suffix,unit]=profilePageLabels[document.documentElement.lang]||profilePageLabels["zh-CN"];
 nav.setAttribute("aria-label",label);
 const turn=page=>{
  if(!Number.isInteger(page)||page===profilePage||page<0||page>=pages)return;
  profilePage=page;profilePageJump=false;profileOpen=false;
  if(keyedHash())history.replaceState(null,"","#person-index");
  get("person-list").scrollTop=0;paintPeople();nav.focus({preventScroll:true});
 };
 const prev=button(back,()=>turn(profilePage-1)),next=button(forward,()=>turn(profilePage+1));
 prev.disabled=profilePage===0;next.disabled=profilePage>=pages-1;
 const pick=el("select");pick.setAttribute("aria-label",go);
 for(let i=0;i<pages;i++){const o=el("option",prefix+(i+1)+" / "+pages+suffix);o.value=String(i);pick.append(o);}
 pick.value=String(profilePage);pick.addEventListener("change",()=>turn(Number(pick.value)));
 const offset=profilePage*profilePageSize;
 const status=el("span",(offset+1)+"–"+Math.min(total,offset+profilePageSize)+" / "+total+unit,"muted");
 status.setAttribute("role","status");nav.append(prev,pick,next,status);
}
new MutationObserver(()=>profilePager(profilePageCount)).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
function paintPeople(){`);
one(' const before=root.scrollTop,pane=get("profile-pane"),desktop=!fieldMobile.matches;',` const sig=JSON.stringify([q,mode,country,day,kind,hour,booth]);
 const changed=sig!==profilePageFilter;
 if(changed){profilePage=0;profilePageFilter=sig;}
 if(profilePageJump){
  const i=rows.findIndex(x=>x.key===activeProfile);
  if(i>=0)profilePage=Math.floor(i/profilePageSize);
  profilePageJump=false;
 }
 profilePage=Math.min(profilePage,Math.max(0,Math.ceil(rows.length/profilePageSize)-1));
 const offset=profilePage*profilePageSize,visibleRows=rows.slice(offset,offset+profilePageSize);
 profilePager(rows.length);
 const before=changed?0:root.scrollTop,pane=get("profile-pane"),desktop=!fieldMobile.matches;`);
one('const inlineIndex=profileOpen?rows.findIndex(x=>x.key===activeProfile):-1;','const inlineIndex=profileOpen?visibleRows.findIndex(x=>x.key===activeProfile):-1;');
one(' for(const [index,x] of rows.entries()){\n  const b=el("a",undefined,"profile-index-row");',' for(const [index,x] of visibleRows.entries()){\n  const b=el("a",undefined,"profile-index-row");');
one('Math.min(rows.length-1,inlineIndex-(inlineIndex%2)+1)','Math.min(visibleRows.length-1,inlineIndex-(inlineIndex%2)+1)');
one('  const o=el("option",displayPerson(x.name));o.value=x.key;pick.append(o);\n }\n root.scrollTop=before;',
    ' }\n for(const x of rows){const o=el("option",displayPerson(x.name));o.value=x.key;pick.append(o);}\n root.scrollTop=before;');
writeFileSync(file,"const PAGE="+JSON.stringify(h)+";"+source.slice(nl));
