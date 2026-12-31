---
title: Generative Models
title_zh: 生成模型
date: 2023-12-30
affiliations: Johns Hopkins University | jhu_shield.png
tags: gen-model, notes
summary: What generative models optimize, why maximum likelihood is the same as minimizing a KL divergence, and a taxonomy of deep generative models.
summary_zh: 生成模型在优化什么，为什么最大似然等价于最小化 KL 散度，以及深度生成模型的分类。
draft: true
---

<!-- 社交平台的帖子卡片，显示在右栏目录下面。没有帖子就保持注释，页面上什么都不显示。
     有帖子时，把需要的那一块移到注释外面，填上真实的链接和文字。可以放多块，按顺序显示。
     url 必填，点卡片任何地方都会打开它。正文里空一行就是分段。用不到的行删掉。
     可选的行：title、image、video（都放在 blog/assets/ 里）、likes、date、handle。
     其他平台不写 site，只写 url。

::: post
site: x
url: https://x.com/Williamiumli/status/帖子编号
date: Jan 1, 2027
likes: 点赞数
image: 图片.jpg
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

::: en
Depending on whether annotation is available, machine learning methods can be categorized as supervised or unsupervised learning. Depending on which distribution they model, they can also be divided into generative and discriminative methods. In supervised learning, the most common choice is discriminative: it models the conditional probability $p_\theta(y|x)$ with parameters $\theta$, learned by back propagation over the samples, and predicts the most likely label $\operatorname{argmax}_y p_\theta(y|x)$. A generative model, on the other hand, models the joint probability $p(x, y)$ and predicts with $p(y|x)=\frac{p(x, y)}{p(x)}$. Here we focus on unsupervised generative models, which model $p(x)$ itself and are used to generate images that look as real as possible.

## Modeling over p(x)

Given a distribution $p_\theta(x)$ parameterized by $\theta$, we denote the true distribution as $p_{\theta^\ast}(x)$, assuming that the model family contains it. To generate samples as close as possible to $p_{\theta^\ast}(x)$, we want to find the optimal $\theta^\ast$. That is, we want to find a $\theta$ that maximizes the expected log probability of $x\sim p_{\theta^\ast}(x)$.
:::

::: zh
按有没有标注，机器学习方法可以分为监督学习和无监督学习。按建模的是哪个分布，又可以分为生成式和判别式。监督学习里最常见的是判别式：它对条件概率 $p_\theta(y|x)$ 建模，参数 $\theta$ 通过反向传播从样本中学到，预测时取最可能的标签 $\operatorname{argmax}_y p_\theta(y|x)$。生成式模型则对联合概率 $p(x, y)$ 建模，再用 $p(y|x)=\frac{p(x, y)}{p(x)}$ 做预测。这里我们关注无监督的生成模型，它直接对 $p(x)$ 建模，用来生成尽可能真实的图像。

## 对 p(x) 建模

给定由 $\theta$ 参数化的分布 $p_\theta(x)$，把真实分布记作 $p_{\theta^\ast}(x)$，并假设模型族包含它。要让生成的样本尽可能接近 $p_{\theta^\ast}(x)$，就要找到最优的 $\theta^\ast$，也就是让 $x\sim p_{\theta^\ast}(x)$ 的期望对数概率最大的 $\theta$。
:::

$$
\theta^* = \operatorname*{argmax}_\theta E_{x\sim p_{\theta^*}(x)}[\log p_\theta(x)]
$$

::: en
In practice we only have $m$ training samples drawn from $p_{\theta^\ast}(x)$, so we maximize their joint probability, assuming they are independent:
:::

::: zh
实际中我们只有从 $p_{\theta^\ast}(x)$ 采样得到的 $m$ 个训练样本。假设它们相互独立，我们就最大化它们的联合概率：
:::

$$
\theta^* \approx \operatorname*{argmax}_\theta \prod_{i=1}^{m} p_{\theta}(x_i), \quad x_i \sim p_{\theta^*}(x)
$$

::: en
The logarithm is monotonic, so this is the same as maximizing the log likelihood:
:::

::: zh
对数是单调的，所以这等价于最大化对数似然：
:::

$$
\begin{aligned}
\operatorname*{argmax}_\theta \prod_{i=1}^m p_\theta(x_i) &= \operatorname*{argmax}_\theta \log \Big(\prod_{i=1}^m p_\theta(x_i)\Big) \\
&=\operatorname*{argmax}_\theta \sum_{i=1}^m \log p_\theta(x_i)
\end{aligned}
$$

::: en
Divided by $m$, this sum is an estimate of the expected log likelihood under $p_{\theta^\ast}(x)$, which is where we started. Maximizing that expectation is the same as minimizing the cross entropy between the two distributions. It is also equivalent to minimizing the KL divergence between them, since the entropy of $p_{\theta^\ast}(x)$ is a constant:
:::

::: zh
这个和除以 $m$，就是对 $p_{\theta^\ast}(x)$ 下期望对数似然的估计，也就回到了最开始的目标。最大化这个期望，等价于最小化两个分布的交叉熵。又因为 $p_{\theta^\ast}(x)$ 的熵是常数，它也等价于最小化两个分布的 KL 散度：
:::

$$
\begin{aligned}
\theta^* &= \operatorname*{argmax}_\theta E_{x\sim p_{\theta^*}(x)}[\log p_\theta (x)] \\
&= \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{1}{p_\theta (x)} dx \\
&\Longleftrightarrow \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{1}{p_\theta (x)} dx - \int_x p_{\theta^*}(x) \log \frac{1}{p_{\theta^*}(x)} dx \\
&= \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{p_{\theta^*}(x)}{p_\theta (x)} dx \\
&= \operatorname*{argmin}_\theta D_{KL}(p_{\theta^*}(x)\|p_\theta (x))
\end{aligned}
$$

::: en
## A taxonomy of deep generative models

We follow [Ian Goodfellow's NIPS 2016 tutorial on GANs](https://arxiv.org/pdf/1701.00160.pdf) for the taxonomy of generative models.
:::

::: zh
## 深度生成模型的分类

分类方法参考 [Ian Goodfellow 的 NIPS 2016 GAN 教程](https://arxiv.org/pdf/1701.00160.pdf)。
:::

::: image
image: generative-taxonomy.svg
source: redrawn from the [NIPS 2016 GAN tutorial](https://arxiv.org/pdf/1701.00160.pdf) || 根据 [NIPS 2016 GAN 教程](https://arxiv.org/pdf/1701.00160.pdf)重画
A taxonomy of deep generative models trained by maximum likelihood. || 以最大似然训练的深度生成模型的分类。
:::

::: en
Now that we have the goal of maximizing the log likelihood, one of the biggest problems is how to define $p_\theta(x)$. Explicit density models write down a density function $p_\theta(x)$. If it is tractable, its likelihood can be optimized directly by backprop. If it is not, we need an approximation, such as the lower bound used by [the VAE](../vae/). The hard part, as the same tutorial points out, is that the density has to be expressive enough for the data and still cheap enough to compute. Implicit density models avoid this by never writing $p_\theta(x)$ down: they only learn to draw samples from it, as a GAN does.
:::

::: zh
目标已经明确，就是最大化对数似然。接下来最大的问题之一，是怎么定义 $p_\theta(x)$。显式密度模型会写出密度函数 $p_\theta(x)$。如果它可以直接计算，就能用反向传播直接优化似然。如果不能，就需要近似，比如 [VAE](../vae/) 用的下界。正如这篇教程指出的，难点在于密度函数既要有足够的表达能力来描述数据，又要算得动。隐式密度模型绕开了这个问题：它从不写出 $p_\theta(x)$，只学习怎么从中采样，GAN 就是这样。
:::

::: refs
gan: Ian Goodfellow. [NIPS 2016 Tutorial: Generative Adversarial Networks](https://arxiv.org/abs/1701.00160). 2016.
:::
