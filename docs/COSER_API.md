# C109 App：公开 Coser 名录

**一个请求**：`GET https://c109-cos-photo-watch.mellowcastle64.chatgpt.site/api/cosers`，无需登录。离线打包可直接使用本目录的 [app-cosers.json](app-cosers.json)。线上接口读取该文件；已有 `/api/events` 不变。

- `schemaVersion: 1`；`people[]` 包含 `name`、`xAccounts[]` 和 `appearanceEventIds[]`。
- 人物图片（兼容新增）：`people[].photo` 是已核实、可直接加载的 HTTPS 头像／本人单人照 URL；可选 `photoLabel`（显示说明）和 `photoSource`（本人公开来源）。名录与出演卡片都从同一个人物读 `photo`，无需用 `events[].photo`，也不要把 X 主页 URL 当图片。字段缺失或加载失败用默认头像，不混用角色立绘、企业企划或多人照。旧 JSON 没有该字段，不影响 schemaVersion。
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
