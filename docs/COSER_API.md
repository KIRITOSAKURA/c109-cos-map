# C109 App：公开 Coser 名录

**一个请求**：`GET https://c109-cos-photo-watch.mellowcastle64.chatgpt.site/api/cosers`，无需登录。离线打包可直接使用本目录的 [app-cosers.json](app-cosers.json)。线上接口读取该文件；已有 `/api/events` 不变。

- `schemaVersion: 1`；`people[]` 包含 `name`、`xAccounts[]` 和 `appearanceEventIds[]`。
- 人物图片（兼容新增）：`people[].photo` 是已核实、可直接加载的 HTTPS 头像／本人单人照 URL；可选 `photoLabel`（显示说明）和 `photoSource`（本人公开来源）。名录与出演卡片都从同一个人物读 `photo`，无需用 `events[].photo`，也不要把 X 主页 URL 当图片。加载失败可回退至已验证的本人照片；没有可靠图片时不要显示图片或占位文字。不混用角色立绘、企业企划或多人照。旧 JSON 没有该字段，不影响 schemaVersion。
- `events[]` 是已确认的 Coser 出展记录。用 `appearanceEventIds[]` 连接 `events[].id`，读取 `hall`、`booth`、`brand`、`dates`、`slots`、`source`。`eventsUpdated` 是原出展数据更新时间。
- 没有出展 ID 时只显示在「名单」，不显示在「出演」。`dates` 用 `29` / `30` / `31`（2026 年 12 月）；`slots` 如 `31 14:00-14:30`，全部日本时间。空时段表示未公布，勿按全天处理。
- 接口返回失败时保留 App 上次成功读取的快照，不要清空本地名录。
- 维护：只用公开网页名录与核实过的出展记录生成快照；变更人物与出展映射时同步生成此文件。不同人即使同艺名，也不要只按姓名合并。

```js
const res = await fetch('https://c109-cos-photo-watch.mellowcastle64.chatgpt.site/api/cosers');
if (!res.ok) throw new Error('Keep the last successful C109 snapshot');
const data = await res.json();
if (data.schemaVersion !== 1) throw new Error('Unsupported C109 feed');
const byId = new Map(data.events.map(event => [event.id, event]));
const people = data.people.map(person => ({
  ...person,
  portraitUrl: person.photo ?? null,
  appearances: person.appearanceEventIds.map(id => byId.get(id)).filter(Boolean),
}));
```

## Android 1.8.4 头像接入补丁说明

本接口已返回人物照片，无需再建接口，也不需要改 APK 二维码。Android 1.8.4 能请求名录，但 [parseCosers](https://github.com/Desgard/comike109-map/blob/APP1.8.4/src/lib/cosers.ts#L4-L30) 没有保留图片字段，刷新后也不会把这些照片传到卡片。

1. 在 `DirectoryPerson` 和 `parseCosers` 保留可选 `photo`、`photoLabel`、`photoSource`。图片 URL 仅接受 HTTPS；旧数据没有这些字段也应正常解析。不要把 `xAccounts` 或 `photoSource` 当成图片 URL。
2. 在 [bindDirectory / portraitFor](https://github.com/Desgard/comike109-map/blob/APP1.8.4/src/lib/profiles.ts) 沿用现有活动 ID 和 X 账号绑定，不以同名强行合并，也不改收藏键。名单、人物详情和 [出演卡片](https://github.com/Desgard/comike109-map/blob/APP1.8.4/src/lib/castCards.ts) 统一优先读取人物 `photo`，加载失败再用已有可信本人头像；没有可信图就不显示照片和占位文字，不拿海报、多人照或角色图兜底。
3. [缓存读写](https://github.com/Desgard/comike109-map/blob/APP1.8.4/src/state/data.tsx#L50-L74) 要能往返：缓存写出 `schemaVersion: 1`（或让规范化结果一直保留它），因为读回仍经 `parseCosers`。同一个 `eventsUpdated` 下，仅照片改变也应触发更新；`sameCosers` 现有人员比较需看到这三个字段。

验收示例：**飴乃かれん（@43___Karen）** 在「名单」「出演」和详情都应显示[这张 WebP](https://c109-cos-photo-watch.mellowcastle64.chatgpt.site/portrait-x/43___karen-3302e6a458d3.webp)，并关联原摊位和日期；可用[本人公告](https://x.com/43___Karen/status/2130282690817692113)检查来源。再测一次仅换照片的响应、断网重启读回名录、同名不同账号、无图条目。内置 JSON 只缓存图片 URL，不等于离线已有图片文件。Android 需要出新版并在手机验收；iOS 的行为请在新的 TestFlight 构建上另验。
