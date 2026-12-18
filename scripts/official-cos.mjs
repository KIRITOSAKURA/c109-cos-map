export function classifyBoothCast(page){
 function put(old,value){if(page.split(old).length!==2)throw Error("Ambiguous enterprise cast patch: "+old.slice(0,100));page=page.replace(old,()=>value);}
 put('const tabNames={cos:"COS",free:"无料",event:"活动",photo:"合照"};',`const personalNikkeIds=new Set(["nikke-ichinose-minacs-day2-morning","nikke-kaineee170-day3-first","nikke-kirarinrin1011-day3","nikke-lilia-merrilys-day2","nikke-nanamochichi-day2","nikke-sakuraholic1119-day2"]);
const isPersonalEnterprise=e=>Boolean(e&&(e.appearanceKind==="personal"||personalNikkeIds.has(e.id)||/^【个人参加】/m.test(e.notes||"")));
const tabNames={cos:"官方 COS",personal:"个人参加",free:"无料",event:"活动",photo:"合照"};`);
 put(' const buckets={cos:rows,free:', ' const buckets={cos:rows.filter(e=>!isPersonalEnterprise(e)),personal:rows.filter(isPersonalEnterprise),free:');
 put(' if(!chosen)chosen=requestedTab()||tabOrder.find(key=>buckets[key].length)||"cos";',` const shownTabs=tabOrder.filter(key=>key!=="personal"||buckets.personal.length);
 if(!shownTabs.includes(chosen)||(!activeTab&&inMap&&!buckets.cos.some(isNamedPerson)&&buckets.personal.length))chosen=requestedTab()||shownTabs.find(key=>buckets[key].length)||"cos";
 if(!shownTabs.includes(chosen))chosen="cos";`);
 put(' bar.setAttribute("role","tablist");',' bar.style.gridTemplateColumns="repeat("+shownTabs.length+",minmax(0,1fr))";\n bar.setAttribute("role","tablist");');
 put('tabOrder[i]===key));b.tabIndex=tabOrder[i]===key','shownTabs[i]===key));b.tabIndex=shownTabs[i]===key');
 put('  if(list.length){if(key==="cos")renderCos(body,p,list,day);else renderPerks(body,p,list,day)}',`  if(key==="personal")body.append(el("p","以下为参加者本人公开确认的安排，不属于品牌官方 COS 阵容。","muted"));
  if(list.length){if(key==="cos"||key==="personal")renderCos(body,p,list,day);else renderPerks(body,p,list,day)}`);
 put('   cos:"所选日期暂无已公布的 COS 出演资料。",','   cos:"所选日期暂无已公布的官方 COS 阵容。",\n   personal:"所选日期暂无已核实的个人参加记录。",');
 put('if(focus)buttons[tabOrder.indexOf(key)].focus();','if(focus)buttons[shownTabs.indexOf(key)].focus();');
 put('for(const [i,key] of tabOrder.entries()){','for(const [i,key] of shownTabs.entries()){');
 put('({cos:"COS出演",free:"無料配布",event:"イベント",photo:"ツーショット"})','({cos:"公式COS",personal:"個人参加",free:"無料配布",event:"イベント",photo:"ツーショット"})');
 put('const next=ev.key==="ArrowLeft"?(i+3)%4:ev.key==="ArrowRight"?(i+1)%4:ev.key==="Home"?0:ev.key==="End"?3:-1;', 'const n=shownTabs.length,next=ev.key==="ArrowLeft"?(i+n-1)%n:ev.key==="ArrowRight"?(i+1)%n:ev.key==="Home"?0:ev.key==="End"?n-1:-1;');
 put('activate(tabOrder[next],true)','activate(shownTabs[next],true)');
 put('const castSize=p=>new Set(p.entries.filter(e=>!isPin(e)&&!isPerk(e)&&isNamedPerson(e)&&e.state!=="cancelled"&&activeOn(e,day)).map(e=>normalizeName(e.coser)).filter(Boolean)).size;', 'const castSize=(p,personal=false)=>new Set(p.entries.filter(e=>isNamedPerson(e)&&isPersonalEnterprise(e)===personal&&e.state!=="cancelled"&&activeOn(e,day)).map(e=>profileKeyFor(e)).filter(Boolean)).size;');
 put('   const count=castSize(p);','   const count=castSize(p),personalCount=castSize(p,true);');
 put('count?count+" 位已列出":p.type==="企业展台"?"未列出 Coser 名单":p.type','p.type==="企业展台"?(count?"官方 COS "+count+" 位":"官方阵容未列出")+(personalCount?" · 个人参加 "+personalCount+" 位":""):p.type');
 put('perk==="cos"?(!isPerk(e)&&p.type==="企业展台"','perk==="cos"?(!isPerk(e)&&!isPersonalEnterprise(e)&&p.type==="企业展台"');
 put('  if(role){const cn=chineseRole(e);copy.append','  if(isPersonalEnterprise(e))copy.append(el("span","个人参加","badge"));\n  if(role){const cn=chineseRole(e);copy.append');
 put('p.type==="企业展台"?"企业出演":"公开摄影区";','p.type==="企业展台"?(isPersonalEnterprise(e)?"个人参加":"企业官方出演"):"公开摄影区";');
 put('type==="corporate"?"企业出演":"公开活动";','type==="corporate"?(isPersonalEnterprise(e)?"个人参加":"企业官方出演"):"公开活动";');
 const oldMatch='boothFilterClass(p)===kind';
 if(page.split(oldMatch).length!==3)throw Error("Enterprise filter changed");
 page=page.split(oldMatch).join('(kind==="personal"?boothFilterClass(p)==="corporate"&&isPersonalEnterprise(e):boothFilterClass(p)===kind&&(kind!=="corporate"||!isPersonalEnterprise(e)))');
 put('select.closest("label").hidden=kind==="corporate";\n if(kind==="corporate")return "";','select.closest("label").hidden=kind==="corporate"||kind==="personal";\n if(kind==="corporate"||kind==="personal")return "";');
 const hasOption=/<option value="corporate">[^<]*<\/option>/g;
 if((page.match(hasOption)||[]).length!==1)throw Error("No unique official filter option");
 page=page.replace(hasOption,'<option value="corporate">企业官方出演</option><option value="personal">个人参加</option>');
 return page;
}
