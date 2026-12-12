# ro-store

> 随缘仙境 RO 商城 · 静态发布仓库

访问：[store.casualro.top](https://store.casualro.top/)。

## 仓库分工

| 仓库 | 用途 |
| --- | --- |
| [Casual-Ragnarok/ro-store-hexo](https://github.com/Casual-Ragnarok/ro-store-hexo) | 商城源码、商品说明与图片、配置、生成工具和发布流水线 |
| [EHakker/ro-store](https://github.com/EHakker/ro-store) | 本仓库，保存生成后的商城静态站点 |
| [EHakker/ro-npcs](https://github.com/EHakker/ro-npcs) | NPC List 省流版 |

通用主题及构建镜像维护在 [EXP-Docs/hexo-store-template](https://github.com/EXP-Docs/hexo-store-template)。源码仓库已由 `hexo-store` 更名为 `ro-store-hexo`；本静态仓库仍为 `ro-store`。

## 更新方式

日常维护请到源码仓库修改或新增 `volumes/hexo/source/_posts/game/ro/npc/<模块>/README.md` 及相应资源，然后推送 `master`。

源码仓库的 `github_deploy_other.yml` 会生成商品索引和 NPC List、构建商城并发布到本仓库。`store_products.json` 由流水线生成，不需要手工维护；本仓库中的 HTML、CSS、JavaScript 和图片是发布产物。

本 README 的维护源为源码仓库的 `volumes/hexo/source/README.md`，随商城一起发布，避免后续部署覆盖文档修改。

## 域名与 CDN

- 商城域名：[store.casualro.top](https://store.casualro.top/)。
- 图片 CDN：`https://cdn.jsdelivr.net/gh/EHakker/ro-store@master`。
- 图片 CDN 失败时回退原站；应用 JS/CSS 和商品索引保持同源。

源码仓库更名不改变上述发布地址。完整开发、预览和部署说明见 [源码仓库 README](https://github.com/Casual-Ragnarok/ro-store-hexo#readme)。
