import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
mkdirSync("dist/server",{recursive:true});
const p = readFileSync("worker/index.js", "utf8");
const assets = JSON.parse(readFileSync("worker/web-portraits.json", "utf8"));
const marker = "const WEB_PORTRAIT_ASSETS={};";
if (p.split(marker).length !== 2 || !Object.entries(assets).every(([key,val]) => /^web-cache-[0-9a-f]{16}\.webp$/.test(key) && typeof val === "string")) throw new Error("Invalid Web portrait asset table");
writeFileSync("dist/server/index.js", p.replace(marker, "const WEB_PORTRAIT_ASSETS=" + JSON.stringify(assets) + ";"));
