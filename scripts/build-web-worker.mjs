import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
mkdirSync("dist/server",{recursive:true});
const p = readFileSync("worker/index.js", "utf8");
const assets = JSON.parse(readFileSync("worker/web-portraits.json", "utf8"));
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
writeFileSync("dist/server/index.js", p.replace(marker, () => "const WEB_PORTRAIT_ASSETS=" + JSON.stringify(assets) + ";")
  .replace(place, () => JSON.stringify(meta).slice(1,-1))
  .replace(mediaMarker, () => "const BOOTH_MEDIA=" + JSON.stringify(media) + ";"));
