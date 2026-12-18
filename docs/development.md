# 开发与交付

## 环境与调试

在仓库根目录使用 Node.js 和 npm。获准安装依赖后运行 `npm ci`。从[架构与维护源](architecture.md)定位入口，用 `node --test test/integration.test.mjs` 等命令单独复现问题。

- 跨模块行为用[测试样本](../test/support/fixtures.mjs)在 jsdom 中启动应用，控制请求和时间，用导航、点击及输入验证可见结果、请求和宿主恢复。重入、后台完成和其他组件修改 DOM 的场景尤其需要经过应用入口。
- HTML 样本仅保留复现所需结构，移除认证信息、无关脚本及扩展注入，动作令牌用假值。所有网络请求在本地模拟。

## 构建与检查

`npm run build` 生成可独立安装、无第三方运行时依赖的 `src/index.user.js`。`npm run check` 只读检查维护源、模板、版本与产物的一致性并运行测试。产物过期时核对[审批范围](agents/metadata.md)，单独构建、检查差异再验证。提交与发布分别需要明确授权。
