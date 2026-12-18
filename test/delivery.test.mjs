import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { host, settle } from "./support/fixtures.mjs";

test("生成物在代表宿主页初始化并展示浏览器保存页裁剪脱敏样本", async () => {
  const dom = new JSDOM(host, {
    url: "https://bgm.tv/user/alice#gadgets",
    runScripts: "outside-only",
  });
  dom.window.scrollTo = () => {};
  const html = await readFile(
    new URL("./fixtures/garage.html", import.meta.url),
    "utf8",
  );
  let request;
  dom.window.fetch = async (url, options) => {
    request = { url, options };
    return new Response(html);
  };
  dom.window.eval(
    await readFile(new URL("../src/index.user.js", import.meta.url), "utf8"),
  );
  await settle();
  assert.equal(
    dom.window.document.querySelector("[data-user-gadgets-item] h3 a")
      .textContent,
    "评分显示优化",
  );
  assert.equal(request.url, "https://bgm.tv/dev/garage");
  assert.equal(request.options.credentials, "same-origin");
  assert.equal(
    dom.window.document.querySelectorAll("[data-user-gadgets-view] .badge_tag")
      .length,
    5,
  );
  const d = dom.window.document;
  assert.equal(d.querySelectorAll("[data-user-gadgets-item]").length, 1);
  assert.equal(
    d.querySelector("[data-user-gadgets-item]").dataset.userGadgetsItem,
    "31",
  );
  assert.match(d.querySelector(".tip_i").textContent, /更新 2020-4-4 10:30/);
  assert.match(d.querySelector(".tip_i").textContent, /21006 人启用/);
  assert.deepEqual(
    [...d.querySelectorAll(".badge_tag")].map((n) => n.textContent),
    ["功能增强", "评分与统计", "评分", "统计", "UI"],
  );
  assert.equal(d.querySelector(".btnToggleGadget").textContent, "启用");
  assert.equal(d.querySelector(".featuredContainer"), null);
  dom.window.close();
});
