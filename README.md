# 流程册

按方向整理的生信分析攻略。每个方向给出现行步骤、按数据类型分开的路径、可复制的方法学段落、可照着改的命令，以及 Europe PMC 上的高引用文献和最新文献。

这是一个静态网站，没有构建步骤，也没有账号和数据库。用浏览器打开 `index.html` 就能用。

## 怎么打开

- 本机：用浏览器直接打开 `index.html`，或在本目录起一个静态服务器。页面里的文献更新和 GitHub 仓库状态需要网络。
- GitHub Pages：<https://stephen0031.github.io/liuchengce/>
- 源码：<https://github.com/Stephen0031/liuchengce>

国内普通网络访问 GitHub Pages 时好时坏。要给国内读者一个稳定地址，需要把已备案域名解析到国内主机或腾讯 EdgeOne，再在对应控制台绑定这个域名。蓝队云免费主机上的页面必须保留页脚「蓝队云提供免费虚拟主机」及原来的链接，否则续期可能被取消。

## 页面怎么用

左侧是 18 个方向，分成五组：开始之前、基因组、微生物组、转录与调控、变异与其他组学。搜索框按方向名、步骤、工具、流程名、命令和方法学文字过滤。

点进一个方向后有三页：

- **攻略**：步骤、这一步用什么工具、成熟流程和命令。
- **高引用文献**：该方向工具论文按 Europe PMC 被引排序。带「综述」的条目是另一次检索插在前面的，不参与这条排序。步骤以攻略正文为准，不以新论文为准。
- **最新文献**：按发表日期排列。新论文要再看代码是否还在维护、数据是否公开。

一个方向如果有两条以上路径，攻略顶部可以切换。切换后只保留和这条路径对应的步骤、流程和命令。地址栏会变成 `#方向/路径`，例如 `#assembly/ont`。只有一条路径的方向（病毒组、代谢组）不显示切换，方法学段落仍然在。

每条路径有一段中文方法学，按钮是「复制方法」。复制结果包含这段文字，以及当前显示的流程命令。Nextflow 命令会在复制时加上卡片上查到的 `-r <release>`。命令里的样品表、参考序列要换成自己的文件，必填参数以该流程的 `--help` 为准。

流程卡片会向 GitHub 查询仓库是否还在、是否归档、最新 release 和最近推送，结果缓存在本机 7 天。查询失败时卡片写「这次没有查到仓库状态」，不改命令原文。

上方地图上的点是文献作者机构，位置来自 OpenAlex。在攻略页，点对应当前路径里的工具；在文献页，点对应当前文献列表。悬停时红点停止闪烁。

## 方向和路径

| 方向 | 地址 | 路径 |
| --- | --- | --- |
| 测序质控 | `#qc` | 短读长、长读长 |
| 动植物基因组组装 | `#assembly` | PacBio HiFi、ONT、仅短读长 |
| 基因组注释 | `#annotation` | 真核、细菌和古菌 |
| 比较基因组与进化 | `#evolution` | 物种树、共线性 |
| 细菌基因组完成图 | `#bacteria` | 杂交组装、纯长读长 |
| 泛基因组 | `#pangenome` | 图泛基因组、细菌基因集 |
| 真菌基因组 | `#fungi` | 基因注释、次级代谢 |
| 宏基因组 | `#metagenome` | 组装和分箱、读段分类 |
| 宏转录组 | `#metatranscriptome` | 有基因目录、从头组装 |
| 扩增子 16S 与 ITS | `#amplicon` | 16S、ITS |
| 病毒组 | `#virome` | 一条路径 |
| 转录组 | `#rnaseq` | 有参考、无参考、小 RNA、Iso-Seq、Ribo-seq |
| 单细胞与空间转录组 | `#singlecell` | 单细胞、空间 |
| 表观基因组 | `#epigenome` | ATAC 与 ChIP、甲基化、Hi-C |
| 变异与群体遗传 | `#variant` | 变异检测、群体与关联 |
| 蛋白质组 | `#proteome` | DDA、DIA |
| 代谢组 | `#metabolome` | 一条路径 |
| 多组学整合 | `#multiomics` | 无监督、有分组、相关网络 |

有的路径故意不带成熟流程，例如泛基因组的「细菌基因集」、宏转录组的「有基因目录」、单细胞的「空间」、多组学的「相关网络」。这些路径只保留步骤和方法学。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面骨架。脚本顺序是 world、guides、workflows、routes、live、origin、app |
| `css/app.css` | 样式 |
| `js/app.js` | 方向、路径、文献、复制和仓库状态 |
| `js/origin.js` | 来源地图 |
| `data/guides.js` | 18 个方向的步骤、工具和 Europe PMC 检索式。`window.GUIDES` |
| `data/routes.js` | 每条路径的名称、对应步骤或工具，以及方法学段落。`window.ROUTES` |
| `data/workflows.js` | 成熟流程和命令。`window.WORKFLOWS` |
| `data/live.js` | 已经拉取的文献和被引次数。`window.LIVE` |
| `data/world.js` | 地图底图 |
| `update.ps1` | 在本机重写 `data/live.js` |
| `assets/favicon.svg` | 图标 |

改步骤、工具或检索式，编辑 `data/guides.js`。改路径和方法学，编辑 `data/routes.js`。改命令，编辑 `data/workflows.js`。这三个文件是手写内容，`update.ps1` 只重写 `data/live.js`。

## 文献怎么更新

文献来自 Europe PMC，包括 PubMed、预印本和开放全文。

浏览器里打开页面时，如果 `data/live.js` 或本机缓存超过 12 小时，会自动再拉一次。右上角「立即更新文献」可以马上开始。18 个方向逐个请求，每完成一个方向就写入本机 `localStorage`（键名 `sx_live_v1`）。中途关掉页面，已经完成的方向会留下。这份缓存比文件新时，页面用缓存。它不会改仓库里的 `data/live.js`。

要让下一次打开网站的人看到新文献，在本目录运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1
```

脚本读出每个方向的 `queryCited`、`queryRecent` 和 `queryReview`，写回 `data/live.js`。某一类请求失败时保留该方向原来的记录。全部方向的高引用和最新文献都失败时，不改 `data/live.js`。综述失败不计入这个阈值。运行记录追加在 `data/update-log.txt`。

只检查能不能解析出 18 个方向、不访问网络：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1 -Check
```

在自己的 Windows 上登记每天 07:30 跑一次：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1 -InstallTask
```

免费虚拟主机和 GitHub Pages 都不能跑这个脚本。更新公开站点上的文献，是在本机跑完 `update.ps1`，再把新的 `data/live.js` 传上去。

## 自测

用静态服务器打开 `index.html?selftest=1`。页面会在隐藏的 `#selftest` 里写入 `PASS 18` 或失败原因。这个地址会跳过文献自动刷新和 GitHub 仓库查询，避免自测打到外网。
