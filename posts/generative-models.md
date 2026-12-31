---
title: Generative Models
title_zh: 生成模型
date: 2023-12-30
tags: gen-model, notes
summary: What generative models optimize, why maximum likelihood is the same as minimizing a KL divergence, and a taxonomy of deep generative models.
summary_zh: 生成模型在优化什么，为什么最大似然等价于最小化 KL 散度，以及深度生成模型的分类。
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

Depending on whether annotation is available, machine learning methods can be categorized as supervised or unsupervised learning. The different modeling over the distribution $x$ can roughly divide these methods into two categories: generative and discriminative. In supervised learning, the most common one is discriminative which models the conditional probability $p_\theta(y|x)$ parameterized by $\theta$. With $\theta$ learned by back propagation over the samples, models directly predict $y = p_\theta(y|x)$. A generative model, on the other hand, models the joint probability of $p(x, y)$ and predict $y=p(y|x)=\frac{p(x, y)}{p(x)}$. Knowing what generative model cares about, we focus on the unsupervised generative model that's used to generate images as real as possible.

## Modeling over p(x)

Given a distribution $p_\theta(x)$ parameterized by $\theta$, we denote the true distribution as $p_{\theta^\ast}(x)$. To generate sample $x$ without annotation as close as possible to $p_{\theta^\ast}(x)$, we want to find the optimal $\theta^\ast$. That is, we want to find a $\theta$ that maximizes the log probability of $p_\theta(x)$ with $x\sim p_{\theta^\ast}(x)$.

$$
\theta^* = \operatorname*{argmax}_\theta p_{x\sim p_{\theta^*}(x), \theta}(x)
$$

Empirically, this is equivalent to maximizing the likelihood of joint probability of all training samples:

$$
\theta^* = \operatorname*{argmax}_\theta \prod_{i=1}^{m} p_{\theta}(x_i)
$$

This can be rewritten as maximization of log likelihood and be approximated by the samples drawn from $p(x)$:

$$
\begin{aligned}
\theta^* &= \operatorname*{argmax}_\theta \log (p_{x\sim p_{\theta^*}(x), \theta}(x)) \\
&=\operatorname*{argmax}_\theta \log (\prod_{i=1}^m p_\theta(x_i)) \\
&=\operatorname*{argmax}_\theta \sum_{i=1}^m \log p_\theta(x_i)
\end{aligned}
$$

This can also be seen as maximizing the expectation of log likelihood with respect to $p_{\theta^\ast}(x)$, which can be rewritten as minimization of cross entropy between the two distributions. This is equivalent to minimization of KL Divergence between the two distributions since the entropy of $p_{\theta^\ast}(x)$ is fixed as a constant:

$$
\begin{aligned}
\theta^* &= \operatorname*{argmax}_\theta E_{x\sim p_{\theta^*}(x)}[\log p_\theta (x)] \\
&= \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{1}{p_\theta (x)} dx \\
&\Longleftrightarrow \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{1}{p_\theta (x)} dx - \int_x p_{\theta^*}(x) \frac{1}{\log p_{\theta^*}(x)} dx \\
&= \operatorname*{argmin}_\theta \int_x p_{\theta^*}(x) \log \frac{p_{\theta^*}(x)}{p_\theta (x)} dx \\
&= \operatorname*{argmin}_\theta D_{KL}(p_{\theta^*}(x)||p_\theta (x))
\end{aligned}
$$

## A taxonomy of deep generative models

We refer to [Ian Goodfellow's NIPS 2016 tutorial on GANs](https://arxiv.org/pdf/1701.00160.pdf) for taxonomy of generative models.

::: image
image: generative-taxonomy.svg
source: redrawn from the [NIPS 2016 GAN tutorial](https://arxiv.org/pdf/1701.00160.pdf)
A taxonomy of deep generative models trained by maximum likelihood.
:::

Now that we have the goal: maximizing the log likelihood of $p_{x\sim p_{\theta^\ast}(x), \theta}(x)$. One of the biggest problems is how to define $p_\theta(x)$. Explicit density models define an explicit density function $p_\theta(x)$, which can be directly optimized through backprop. The main difficulty present in explicit density models is designing a model that can capture all of the complexity of the data to be generated while still maintaining computational tractability.
