import {classifyBoothCast} from "./official-cos.mjs";
import {createHash} from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
mkdirSync("dist/server",{recursive:true});
let p = readFileSync("worker/index.js", "utf8");
const assets = JSON.parse(readFileSync("worker/web-portraits.json", "utf8"));
const extra = JSON.parse(readFileSync("worker/portrait-additions.json","utf8"));
Object.assign(assets,extra.assets);
const fallback = JSON.parse(readFileSync("docs/app-cosers.json","utf8"));
const fresh = JSON.stringify(fallback);
const tag=JSON.stringify('"'+createHash("sha256").update(fresh).digest("hex")+'"');
const cachedPattern = /let cachedData=(\{.*?\}),cachedTag=(".*?");/;
if(!cachedPattern.test(p))throw Error("Missing Coser fallback marker");
p=p.replace(cachedPattern,()=> "let cachedData="+fresh+",cachedTag="+tag+";");
const marker = "const WEB_PORTRAIT_ASSETS={};";
if (p.split(marker).length !== 2 || !Object.entries(assets).every(([key,val]) => /^web-cache-[0-9a-f]{16}\.webp$/.test(key) && typeof val === "string")) throw new Error("Invalid Web portrait asset table");
const dir = "worker/booth-assets";
const media = {};
for (const file of readdirSync(dir).filter(x => /^images-\d{2}\.json$/.test(x)).sort()) {
  Object.assign(media, JSON.parse(readFileSync(dir + "/" + file, "utf8")));
}
const meta = readFileSync(dir + "/metadata.json", "utf8");
const place = "__C109_BOOTH_META_JSON__";
const mediaMarker = "const BOOTH_MEDIA={};";
if (p.split(place).length !== 2 || p.split(mediaMarker).length !== 2 || Object.keys(media).length === 0) throw new Error("Invalid booth media build inputs");
JSON.parse(meta);
const nl=p.indexOf("\n"), pageLine=p.slice(0,nl);
if (!pageLine.startsWith("const PAGE=") || !pageLine.endsWith(";")) throw new Error("Invalid page source");
let page=JSON.parse(pageLine.slice(11,-1));
const tail="</body></html>", portraits="const missingWebPortraits=Object.freeze({";
if (page.split(portraits).length!==2)throw Error("Missing runtime portrait marker");
page=page.replace(portraits,()=>portraits+JSON.stringify(extra.links).slice(1,-1)+",");
const legacyBoothPortrait="  const portrait=portraitInfo(e);if(portrait)pictures.append(portraitMedia(portrait));";
if(page.split(legacyBoothPortrait).length!==2) throw Error("Missing unique booth portrait renderer");
page=page.replace(legacyBoothPortrait,"  const linkedProfile=isNamedPerson(e)?indexProfiles().get(profileKeyFor(e)):null;\n  const portrait=(linkedProfile&&publishedPortrait(linkedProfile))||portraitInfo(e);\n  if(portrait)pictures.append(portraitMedia(portrait));");
page=classifyBoothCast(page);
const ui=readFileSync("docs/locale.js","utf8");
if (!page.endsWith(tail) || /<\/script/i.test(ui)) throw new Error("Invalid locale module");
const additions=JSON.parse(readFileSync("worker/booth-roster-additions.json","utf8"));
function replaceSnapshot(s,marker,closing,transform) {
 const i=s.indexOf(marker); if(i<0)throw Error("Invalid booth roster marker: "+marker);
 const start=i+marker.length,end=s.indexOf(closing,start);
 if(end<0)throw Error("No booth roster terminator: "+marker);
 return s.slice(0,start)+JSON.stringify(transform(JSON.parse(s.slice(start,end)))).replace(/</g,"\\u003c")+s.slice(end);
}
const rosterFollowers=Object.fromEntries(fallback.people.flatMap(person => {
 if(!Number.isSafeInteger(person.followersX) || person.followersX<0) return [];
 const profile=person.xAccounts?.[0];
 const handle=typeof profile==="string" ? profile.match(/^https:\/\/x\.com\/([a-z0-9_]{1,15})\/?$/i)?.[1]?.toLowerCase() : null;
 return handle ? [[handle,person.followersX]] : [];
}));
page=replaceSnapshot(page,"const xFollowers=Object.freeze(",");\n",existing=>({...rosterFollowers,...existing}));
page=replaceSnapshot(page,"const rosterXCandidates=",";\n",list=>list.concat(additions.candidates));
page=replaceSnapshot(page,"const c109CircleMapByX=Object.freeze(","\);\n",index=>{
 for(const [h,rows] of Object.entries(additions.maps)){
   const prev=index[h]??[], used=new Set(prev.map(x=>JSON.stringify(x)));
   index[h]=prev.concat(rows.filter(x=>!used.has(JSON.stringify(x))));
 }
 return index;
});
page=replaceSnapshot(page,'<script type="application/json" id="lk-contributed-accounts">',"</script>",index=>({...index,...additions.accounts}));
const localized="const PAGE="+JSON.stringify(page.slice(0,-tail.length)+"<script>"+ui+"</script>"+tail)+";"+p.slice(nl);
writeFileSync("dist/server/index.js", localized.replace(marker, () => "const WEB_PORTRAIT_ASSETS=" + JSON.stringify(assets) + ";")
  .replace(place, () => JSON.stringify(meta).slice(1,-1))
  .replace(mediaMarker, () => "const BOOTH_MEDIA=" + JSON.stringify(media) + ";"));
await import("../booth-update/build.mjs");
await import("./coser-pagination.mjs");
