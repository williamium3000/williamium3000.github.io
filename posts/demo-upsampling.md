---
title: Train more where few runs reach
title_zh: 在很少到达的地方多训练
date: 2026-12-29
tags: Agents, Post-training, Demo
summary: Past agent runs rarely contain the last steps of a task. Sampling those steps more often helps, at almost no cost to the rest.
summary_zh: 智能体过去的运行记录里，很少有任务的最后几步。多抽这些步骤会有帮助，对其余部分几乎没有影响。
source: CDUP and Frontier SFT Recipe, by Shuyao Xu | https://timxsy.com/blog/
links: Original | https://timxsy.com/cdup/; Code | https://github.com/Tim-Siu/cdup
thumb: upsampling
draft: true
---

<!-- 帖子卡片，显示在右栏目录下面。现在没有帖子，所以整段注释掉，页面上什么都不显示。
     有帖子时，把需要的那一块移到注释外面，填上链接和文字。可以放多块，按顺序显示。
     右下角的链接就是 url，点卡片任何地方都会打开它。正文里空一行就是分段。
     可选的行：title、image、video（图和视频都放在 blog/assets/ 里）、likes、date、handle。
     其他平台只写 url 也可以。

::: post
site: x
url: https://x.com/Williamiumli/status/帖子编号
date: Jan 1, 2027
likes: 点赞数
video: 文件名.mp4
image: 封面图.jpg
English text || 中文内容
:::

::: post
site: xhs
url: https://www.xiaohongshu.com/explore/笔记编号
title: English title || 笔记标题
English text || 中文内容
:::

::: post
site: zhihu
url: https://zhuanlan.zhihu.com/p/文章编号
title: English title || 文章标题
English text || 中文内容
:::
-->

::: widget film
The browser draws every frame live, so there is no video file. The dots are a sketch, not data. || 每一帧都由浏览器实时画出，没有视频文件。圆点只是示意，不是数据。
:::

::: en
## The idea

### Runs are uneven

An agent's past runs are free training data, but they are uneven. Every run contains the first steps of a task, and very few contain the last ones [@xu]. A model trained on them practises the opening again and again and hardly ever sees the ending. The drift between what a model trains on and what it meets later is an old problem in imitation learning [@ross].
:::

::: zh
## 思路

### 运行记录不均匀

智能体过去的运行记录是免费的训练数据，但分布不均匀。每次运行都包含任务的前几步，很少包含最后几步 [@xu]。用这些数据训练的模型会反复练习开头，几乎见不到结尾。训练时见到的和之后遇到的不一致，是模仿学习里的老问题 [@ross]。
:::

::: trace
title: A run that stops early || 一次提前结束的运行
sub: Invented for this demo. || 为这个演示虚构的例子。
goal: Buy running shoes in size 9 || 买一双 9 码的跑鞋
> search("running shoes")
12 results || 12 个结果
> open(result=3)
Trail shoe, sizes 8 to 11 || 越野鞋，8 到 11 码
> back()
12 results || 12 个结果
! Out of steps. The size was never chosen. || 步数用完了，一直没有选尺码。
:::

::: en
### Find the bottleneck

The fix in the original work is to find the first stage that few runs reach, then sample the steps from there onward more often while the total amount of training stays the same.

## Try it
:::

::: zh
### 找到瓶颈

原工作的做法是：找到第一个很少有运行能到达的阶段，然后更频繁地抽取从那里开始的步骤，训练总量保持不变。

## 动手试试
:::

::: widget upsampling
title: Few runs reach the end, so sample it more || 很少有运行到达结尾，所以多抽结尾
sub: Drag the slider to change how often the late steps are sampled. || 拖动滑块，改变后面步骤的采样倍数。
source: Reach rates from Figure 5 of the CDUP page (WebShop, Llama-3.2-3B) || 到达比例取自 CDUP 页面的图 5（WebShop，Llama-3.2-3B）
Each square is an equal part of the training budget. || 每个方格代表同样大小的一份训练预算。
:::

::: chart line
title: What the late steps receive || 后面的步骤分到多少训练
sub: Point at or tap the chart to read values, or switch to the table. || 把鼠标移到图上，或点一下图，就能看数值，也可以切换成表格。
source: Computed from the sampling rule || 按采样规则计算
x: Sampling rate of late steps || 后面步骤的采样倍数
y: Share of training (%) || 占训练的比例（%）
Each line starts from a different natural share of late steps. || 每条线的起点不同，代表后面步骤原本的占比。
---
Rate || 倍数,0.9% late || 原本 0.9%,3% late || 原本 3%,10% late || 原本 10%
1×,0.9,3.0,10.0
2×,1.8,5.8,18.2
3×,2.7,8.5,25.0
4×,3.5,11.0,30.8
5×,4.4,13.4,35.7
6×,5.2,15.7,40.0
7×,6.0,17.8,43.8
8×,6.8,19.8,47.1
:::

::: en
## Keep the good runs

Sampling more only helps if the samples are good. Another common step is to check every output and keep the ones that meet all the requirements.
:::

::: zh
## 留下好的结果

多抽样本只有在样本质量好的时候才有用。另一个常见步骤是逐个检查输出，只留下满足所有要求的。
:::

::: widget judge
title: Every check you add keeps fewer drawings || 每加一项检查，留下的图就更少
sub: Turn the checks on and off. Select a drawing to see its result. || 打开或关闭检查项，点一张图看它的结果。
source: Drawings generated for this demo || 为这个演示生成的图
A kept drawing passes every check that is on. || 留下的图通过了所有打开的检查。
:::

::: en
## Summary

| Sampling rate | Late steps | Early steps |
|---|--:|--:|
| 1× | 0.9% | 99.1% |
| 5× | 4.4% | 95.6% |
| **8×** | **6.8%** | **93.2%** |

Even at eight times the sampling rate, the late steps take a small part of the budget. That is why the change costs the early steps so little.
:::

::: zh
## 小结

| 采样倍数 | 后面的步骤 | 前面的步骤 |
|---|--:|--:|
| 1× | 0.9% | 99.1% |
| 5× | 4.4% | 95.6% |
| **8×** | **6.8%** | **93.2%** |

即使采样倍数提高到 8 倍，后面的步骤也只占预算的一小部分，所以前面的步骤几乎不受影响。
:::

::: refs
xu: Shuyao Xu et al. [Environment-Free Learning from Agent Trajectories with Bottleneck Upsampling](https://timxsy.com/cdup/). 2026.
ross: Ross, Gordon and Bagnell. [A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning](https://arxiv.org/abs/1011.0686). 2011.
sft: Shuyao Xu. [Frontier SFT Recipe](https://timxsy.com/blog/frontier-sft/), the source of the checking figure's idea. 2026.
:::
