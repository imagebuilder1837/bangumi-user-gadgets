import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { startApp } from "../src/entry.mjs";
import { host, card, garage, settle, setup } from "./support/fixtures.mjs";

const menu = (href) =>
  `<div class="idBadgerNeue"><ul id="badgeUserPanel"><li class="group"><a href="${href}">小组</a></li></ul></div>`;

for (const [scenario, url, markup, expected] of [
  [
    "话题页菜单指向本站查看者",
    "https://chii.in/group/topic/472126#gadgets",
    menu("https://chii.in/user/42/groups"),
    ["https://chii.in/user/42#gadgets"],
  ],
  [
    "本人好友页的两个入口保留分页并替换原锚点",
    "https://bgm.tv/user/alice/friends?page=2#posts",
    menu("/user/alice/groups") + host,
    Array(2).fill("https://bgm.tv/user/alice/friends?page=2#gadgets"),
  ],
  [
    "本人收藏页的两个入口都在原地打开",
    "https://bgm.tv/book/list/alice/wish",
    menu("/user/alice/groups") + host,
    Array(2).fill("https://bgm.tv/book/list/alice/wish#gadgets"),
  ],
  [
    "路径与个人导航身份冲突时菜单回到查看者主页",
    "https://bgm.tv/user/bob/friends",
    menu("/user/bob/groups") + host,
    ["https://bgm.tv/user/bob#gadgets"],
  ],
  [
    "浏览他人主页时菜单指向查看者，个人导航仍指向页主",
    "https://bgm.tv/user/alice",
    menu("/user/bob/groups") + host,
    ["https://bgm.tv/user/bob#gadgets", "https://bgm.tv/user/alice#gadgets"],
  ],
  [
    "跨域菜单链接无法确认查看者时仍可浏览页主作品",
    "https://bgm.tv/user/alice",
    menu("https://example.com/user/bob/groups") + host,
    ["https://bgm.tv/user/alice#gadgets"],
  ],
]) {
  test(scenario, (t) => {
    const { window } = new JSDOM(markup, { url });
    t.after(() => window.close());
    const original = [...window.document.links];
    const options = { window, fetch: () => assert.fail("提前读取") };
    const app = startApp(options);
    startApp(options);
    const links = [...window.document.links].filter(
      (a) => a.textContent === "组件",
    );
    assert.deepEqual(
      links.map((a) => a.href),
      expected,
    );
    app.stop();
    assert.deepEqual([...window.document.links], original);
  });
}

test("入口不读取，激活后精确匹配作者、安全显示，退出与重入复用", async () => {
  let reads = 0;
  const { d, w, app } = setup(undefined, async () => {
    reads++;
    return new Response(garage(card() + card("32", "other")));
  });
  assert.equal(reads, 0);
  const link = d.querySelector("[data-user-gadgets-link] a");
  link.click();
  // A native hashchange schedules another task; under parallel jsdom load,
  // a fixed 20 ms sleep can finish before that second task runs.
  for (let tries = 0; d.title !== "同名 的组件" && tries < 50; tries++)
    await settle();
  assert.equal(d.title, "同名 的组件");
  assert.equal(
    d.querySelectorAll("[data-user-gadgets-view] .gadgetList li").length,
    1,
  );
  assert.equal(
    d.querySelector("[data-user-gadgets-view] .btnToggleGadget").textContent,
    "启用",
  );
  assert.equal(d.querySelector("[data-user-gadgets-view] script"), null);
  const original = d.querySelector("#original");
  w.location.hash = "";
  await settle();
  assert.equal(d.querySelector("[data-user-gadgets-view]"), null);
  assert.equal(d.querySelector("#original"), original);
  w.location.hash = "#gadgets";
  await settle();
  assert.equal(reads, 1);
  app.stop();
  w.close();
});

test("后台完成不重开，重入复用在途任务，新文档重新读取", async () => {
  let resolve,
    reads = 0;
  const fetch = () => {
    reads++;
    return new Promise((r) => {
      resolve = r;
    });
  };
  const { d, w, app } = setup("https://bgm.tv/user/alice#gadgets", fetch);
  await settle();
  assert.match(d.querySelector('[role="status"]').textContent, /正在加载组件/);
  w.location.hash = "";
  await settle();
  resolve(new Response(garage()));
  await settle();
  assert.equal(d.querySelector("[data-user-gadgets-view]"), null);
  w.location.hash = "#gadgets";
  await settle();
  assert.equal(reads, 1);
  app.stop();
  w.close();
  const other = setup("https://bgm.tv/user/alice#gadgets", async () => {
    reads++;
    return new Response(garage());
  });
  await settle();
  assert.equal(reads, 2);
  other.app.stop();
  other.w.close();
});
