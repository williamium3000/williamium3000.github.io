---
title: A law for sizing image models
title_zh: 图像模型该做多大：一条缩放定律
date: 2026-12-30
summary: Demo of an opening video, an EN / 中文 switch, formulas and a chart you can drag.
source: How to Scale Text-to-image Models, by Wenhao Chai | https://wenhaochai.com/blogs/scaling-generative-models-101.html
links: Original | https://wenhaochai.com/blogs/scaling-generative-models-101.html
draft: true
---

::: video scaling
A surface of loss over model size and compute. The line along the valley is the best size at each budget. Drawn in code for this demo, with made-up constants. || 损失随模型大小和算力变化的曲面。谷底那条线是每个预算下的最佳大小。动画是为这个演示用代码画的，常数是虚构的。
:::

::: en
## The question

With a fixed amount of compute, you can train a large model briefly or a small one for longer. Both extremes waste the budget. Somewhere between them is a best size, and the useful question is how that size moves as the budget grows.

## One formula

Scaling-law work often writes the loss as a floor plus two penalties, one for a model that is too small and one for too little data:

$$L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}$$

$$C = 6ND$$

Here $N$ is the number of parameters, $D$ the number of tokens seen, and $C$ the compute. When $\alpha = \beta$, the best $N$ and the best $D$ both grow as $\sqrt{C}$, so the ratio $D/N$ stays constant.

## Try it
:::

::: zh
## 问题

算力固定时，可以把大模型训练得短一些，也可以把小模型训练得久一些。走到任何一个极端都会浪费预算。中间有一个最合适的大小，真正有用的问题是：预算增加时，这个大小怎么变。

## 一个公式

研究缩放定律时，常把损失写成一个下限加两项惩罚：一项来自模型太小，一项来自数据太少：

$$L(N, D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}$$

$$C = 6ND$$

$N$ 是参数量，$D$ 是训练时看过的 token 数，$C$ 是算力。当 $\alpha = \beta$ 时，最优的 $N$ 和 $D$ 都按 $\sqrt{C}$ 增长，所以 $D/N$ 保持不变。

## 动手试试
:::

::: widget scaling-law
Drag the budget. The curve is the formula above; its constants are illustrative, set so that the best ratio is 50 tokens per parameter, close to the value reported in the original post. || 拖动算力。曲线就是上面的公式，常数只作示意，让最优比例为每个参数 50 个 token，接近原文报告的数值。
:::
