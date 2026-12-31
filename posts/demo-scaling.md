---
title: A law for sizing image models
title_zh: 图像模型该做多大：一条缩放定律
date: 2026-12-30
updated: 2026-12-31
venue: Venue 2027
tags: Scaling, Image generation, Demo
summary: A fixed training budget has one best model size. This demo shows how that size moves as the budget grows.
summary_zh: 训练预算固定时，有一个最合适的模型大小。这个演示展示预算增加时它怎么变。
source: How to Scale Text-to-image Models, by Wenhao Chai | https://wenhaochai.com/blogs/scaling-generative-models-101.html
links: Original | https://wenhaochai.com/blogs/scaling-generative-models-101.html; Code | https://github.com/wenhaochai/nano-gpic
thumb: scaling
draft: true
---

::: video scaling
A surface of loss over model size and compute. The line along the valley is the best size at each budget. Drawn in code for this demo, with made-up constants. || 损失随模型大小和算力变化的曲面。谷底那条线是每个预算下的最佳大小。动画是为这个演示用代码画的，常数是虚构的。
:::

::: post
site: x
date: Dec 31, 2026
video: scaling
New post: a law for sizing image models

How big should the model be when the budget is fixed?

This is a sample. Blank lines, a video and the link at the bottom right all come from the Markdown file. || 新文章：图像模型该做多大

预算固定时，模型做多大最合适？

这是一条示例。分段、视频和右下角的链接都来自 Markdown 文件。
:::

::: post
site: xhs
title: A sample note || 笔记标题示例
A sample Xiaohongshu note, with a title above the text. || 小红书笔记的示例，正文上面可以有标题。
:::

::: post
site: zhihu
title: A sample article || 文章标题示例
A sample Zhihu article or answer. || 知乎文章或回答的示例。
:::

::: en
## The question

With a fixed amount of compute, you can train a large model briefly or a small one for longer. Both extremes waste the budget. Somewhere between them is a best size, and the useful question is how that size moves as the budget grows. Language models answered this with scaling laws [@kaplan] [@hoffmann], and the post this demo follows asks it for image models [@chai].

## One formula

### Two penalties

A common form writes the loss as a floor plus two penalties, one for a model that is too small and one for too little data:

$$L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}$$

$$C = 6ND$$

Here $N$ is the number of parameters, $D$ the number of tokens seen, and $C$ the compute.

### The best size

When $\alpha = \beta$, the best $N$ and the best $D$ both grow as $\sqrt{C}$, so the ratio $D/N$ stays constant. In code:

```python
def best_size(compute, tokens_per_param=50):
    return (compute / (6 * tokens_per_param)) ** 0.5
```

## Try it
:::

::: zh
## 问题

算力固定时，可以把大模型训练得短一些，也可以把小模型训练得久一些。走到任何一个极端都会浪费预算。中间有一个最合适的大小，真正有用的问题是：预算增加时，这个大小怎么变。语言模型已经用缩放定律回答过这个问题 [@kaplan] [@hoffmann]，这个演示参考的原文则把它用到了图像模型上 [@chai]。

## 一个公式

### 两项惩罚

常见的写法是一个下限加两项惩罚：一项来自模型太小，一项来自数据太少：

$$L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}$$

$$C = 6ND$$

$N$ 是参数量，$D$ 是训练时看过的 token 数，$C$ 是算力。

### 最佳大小

当 $\alpha = \beta$ 时，最优的 $N$ 和 $D$ 都按 $\sqrt{C}$ 增长，所以 $D/N$ 保持不变。写成代码：

```python
def best_size(compute, tokens_per_param=50):
    return (compute / (6 * tokens_per_param)) ** 0.5
```

## 动手试试
:::

::: widget scaling-law
title: One budget, one best size || 一份预算，一个最佳大小
sub: Drag the slider to change the compute. || 拖动滑块改变算力。
source: Formula above, illustrative constants || 上面的公式，常数仅作示意
The constants are set so that the best ratio is 50 tokens per parameter, close to the value reported in the original post. || 常数只作示意，让最优比例为每个参数 50 个 token，接近原文报告的数值。
:::

::: chart line
title: Three fixed sizes as compute grows || 三个固定大小随算力的变化
sub: Point at or tap the chart to read values, or switch to the table. || 把鼠标移到图上，或点一下图，就能看数值，也可以切换成表格。
source: Formula above, illustrative constants || 上面的公式，常数仅作示意
x: Compute (FLOPs) || 算力（FLOPs）
y: Loss || 损失
The smallest model is best at first and is overtaken as the budget grows. || 预算小时最小的模型最好，预算变大后被更大的模型超过。
---
FLOPs,100M,300M,1B
1e18,0.0835,0.0870,0.0955
3.2e18,0.0788,0.0802,0.0851
1e19,0.0757,0.0756,0.0782
3.2e19,0.0737,0.0726,0.0736
1e20,0.0723,0.0706,0.0705
3.2e20,0.0714,0.0692,0.0684
1e21,0.0708,0.0683,0.0670
:::

::: card
kicker: Linked page || 相关页面
title: NanoQuant experiment page || NanoQuant 实验页
url: https://wenhaochai.com/exps/nanoquant.html
This kind of card links a post to a longer record, such as full logs. Here it opens an example on Wenhao Chai's site. || 这种卡片把文章连到更完整的记录，比如完整日志。这里打开的是 Wenhao Chai 网站上的一个例子。
:::

::: refs
kaplan: Kaplan et al. [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361). 2020.
hoffmann: Hoffmann et al. [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556). 2022.
chai: Wenhao Chai. [How to Scale Text-to-image Models: a Handbook](https://wenhaochai.com/blogs/scaling-generative-models-101.html). 2026.
:::
