import { test } from "node:test";
import assert from "node:assert/strict";
import { card, garage, settle, setup } from "./support/fixtures.mjs";

test("空作者显示格纳库限定的空结果", async () => {
  const { d, w, app } = setup(
    "https://bgm.tv/user/alice#gadgets",
    async () => new Response(garage(card("31", "other"))),
  );
  await settle();
  assert.match(
    d.querySelector("[data-user-gadgets-view]").textContent,
    /格纳库中未找到该用户开发的组件/,
  );
  app.stop();
  w.close();
});

test("简介保留显式换行与安全链接", async (t) => {
  const html = garage(
    card().replace("第一行\n", "普通源码\n\n换行<br>显式换行 "),
  );
  const { d, w, app } = setup(
    "https://bgm.tv/user/alice#gadgets",
    async () => new Response(html),
  );
  t.after(() => {
    app.stop();
    w.close();
  });
  await settle();
  const desc = d.querySelector("[data-user-gadgets-item] .desc");
  assert.equal(desc.querySelectorAll("br").length, 1);
  assert.match(desc.textContent, /普通源码\n\n换行/);
  assert.equal(
    desc.querySelector("a").href,
    "https://bgm.tv/group/topic/345367",
  );
  assert.equal(desc.querySelector("script"), null);
});

test("第三方警告安全呈现且排序和重入保留", async (t) => {
  const warning =
    "⚠️ 此组件含有第三方脚本或 API，可能带来潜在的安全风险，请谨慎启用。";
  const html = garage(
    card().replace(
      "</p></span></li>",
      `</p><p><span class="alarm">${warning}<script>window.bad=true</script><img src=x onerror="window.bad=true"></span></p></span></li>`,
    ) + card("32"),
  );
  const { d, w, app } = setup(
    "https://bgm.tv/user/alice#gadgets",
    async () => new Response(html),
  );
  t.after(() => {
    app.stop();
    w.close();
  });
  await settle();
  const item = d.querySelector('[data-user-gadgets-item="31"]');
  const alarm = item.querySelector(".alarm");
  assert.ok(alarm, "保留格纳库警告");
  assert.equal(alarm.textContent, warning);
  assert.equal(alarm.querySelector("script, img"), null);
  assert.equal(item.querySelector("h3 a").href, "https://bgm.tv/dev/app/31");
  assert.equal(d.querySelector('[data-user-gadgets-item="32"] .alarm'), null);
  const ascending = [...d.querySelectorAll("button")].find(
    (n) => n.textContent === "从少到多",
  );
  ascending.click();
  assert.equal(d.querySelector('[data-user-gadgets-item="31"] .alarm'), alarm);
  w.location.hash = "";
  await settle();
  w.location.hash = "#gadgets";
  await settle();
  assert.equal(
    d.querySelector('[data-user-gadgets-item="31"] .alarm').textContent,
    warning,
  );
  assert.equal(w.bad, undefined);
});
