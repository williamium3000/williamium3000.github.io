---
title: Variational Autoencoder
title_zh: 变分自编码器
date: 2023-12-30
affiliations: Johns Hopkins University | jhu_shield.png
tags: gen-model, vae, notes
summary: An introduction to the variational autoencoder, three derivations of its ELBO, and the loss that follows from it.
summary_zh: 变分自编码器简介，ELBO 的三种推导，以及由它得到的损失函数。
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
The Variational Autoencoder (VAE) is a generative model that defines an explicit density function for $p(x)$. The word variational refers to variational inference: the VAE introduces a second distribution to approximate the posterior, which gives an evidence lower bound on $\log p(x)$ that it can maximize.

## Intuition

The goal of generative models is to maximize the log likelihood $\log p_\theta(x)$.
:::

::: zh
变分自编码器（VAE）是一种生成模型，它为 $p(x)$ 定义了显式的密度函数。“变分”指的是变分推断：VAE 引入另一个分布来近似后验，由此得到 $\log p(x)$ 的证据下界，再去最大化这个下界。

## 直觉

生成模型的目标是最大化对数似然 $\log p_\theta(x)$。
:::

$$
\theta^* = \operatorname*{argmax}_\theta E_{x\sim p_{\theta^*}(x)}[\log p_\theta (x)]
$$

::: en
The problem becomes how to model $\log p_\theta(x)$. The VAE assumes that there is a latent variable $z$ following some prior distribution $p(z)$, so that the data likelihood is the conditional likelihood given $z$, averaged over $z$.
:::

::: zh
问题变成了怎么对 $\log p_\theta(x)$ 建模。VAE 假设存在一个隐变量 $z$，服从某个先验分布 $p(z)$。这样，数据的似然就是给定 $z$ 的条件似然对 $z$ 的平均。
:::

$$
p_\theta (x) = \int_z p_\theta (x|z) p(z) dz
$$

::: en
Following this assumption, the data generation process now becomes:

1. Sample $z$ from $p(z)$. The prior $p(z)$ is a simple distribution we choose for easy computation, e.g. a Gaussian.
2. Generate $x$ from $p_\theta(x|z)$, which is represented with a neural network.

Although we have both $p(z)$ (a pre-defined Gaussian) and $p_\theta(x|z)$ (a neural network), the integral over $z$ is intractable. $p_\theta(x|z)$ is a complex function of $z$, so the integral has no analytical solution, and we cannot evaluate it for every $z$ either. One way to approximate $p_\theta(x)$ is Monte Carlo estimation, where we sample $z$ from $p(z)$:
:::

::: zh
在这个假设下，数据的生成过程是：

1. 从 $p(z)$ 采样 $z$。先验 $p(z)$ 是我们为了方便计算而选的简单分布，比如高斯分布。
2. 从 $p_\theta(x|z)$ 生成 $x$，它由神经网络表示。

虽然 $p(z)$（预先定义的高斯）和 $p_\theta(x|z)$（神经网络）都有了，对 $z$ 的积分还是算不出来。$p_\theta(x|z)$ 是 $z$ 的复杂函数，积分没有解析解，我们也不可能对每个 $z$ 都算一遍。一种近似 $p_\theta(x)$ 的办法是蒙特卡洛估计，也就是从 $p(z)$ 里采样 $z$：
:::

$$
\begin{aligned}
p_\theta (x) &= \int_z p_\theta (x|z) p(z) dz = E_{z\sim p(z)}[p_\theta (x|z)]\approx \frac{1}{m} \sum_{i=1}^m p_\theta(x|z_i), \quad z_i \sim p(z) \\
\log p_\theta (x) &\approx \log (\frac{1}{m} \sum_{i=1}^m p_\theta(x|z_i))
\end{aligned}
$$

::: en
However, the space of $z$ is so large that most samples contribute almost nothing: they are unlikely to have produced this $x$. The estimate is inefficient and has a high variance. It would be better to sample only those $z$ that could have produced $x$, which is what the posterior describes. By Bayes' Rule:
:::

::: zh
但是 $z$ 的空间太大，大多数样本几乎没有贡献，因为它们不太可能生成这个 $x$。这样的估计效率低，方差也大。更好的办法是只采样那些可能生成 $x$ 的 $z$，而这正是后验所描述的。由贝叶斯公式：
:::

$$
p_\theta(z|x) = \frac{p_\theta(x|z) p(z)}{p_\theta(x)}
$$

::: en
If we knew $p_\theta(z|x)$, we could also read the likelihood off directly, with any $z$:
:::

::: zh
如果知道 $p_\theta(z|x)$，任取一个 $z$ 也能直接算出似然：
:::

$$
p_\theta(x) = \frac{p_\theta(x|z) p(z)}{p_\theta(z|x)}
$$

::: en
However, computing $p_\theta(z|x)$ needs the denominator $p_\theta(x)$, which is the intractable quantity we started from. To get around this, the VAE introduces a variational distribution $q_\phi(z|x)$ to approximate $p_\theta (z|x)$. $q_\phi(z|x)$ is also represented with a neural network, and $p_\theta(x|z)$ and $q_\phi(z|x)$ are optimized jointly.

## Optimization

Let $p_{\theta^\ast}(x)$ be the true distribution of the data. The goal of the VAE, as in any generative model, is to find the optimal $\theta^\ast$, which maximizes the log likelihood of $p_\theta (x)$ with $x$ sampled from $p_{\theta^\ast}(x)$:
:::

::: zh
但是计算 $p_\theta(z|x)$ 需要分母 $p_\theta(x)$，而它正是我们一开始就算不出来的量。为了绕开它，VAE 引入变分分布 $q_\phi(z|x)$ 来近似 $p_\theta (z|x)$。$q_\phi(z|x)$ 也由神经网络表示，和 $p_\theta(x|z)$ 一起优化。

## 优化

设 $p_{\theta^\ast}(x)$ 是数据的真实分布。和其他生成模型一样，VAE 的目标是找到最优的 $\theta^\ast$，让从 $p_{\theta^\ast}(x)$ 采样的 $x$ 在 $p_\theta (x)$ 下的对数似然最大：
:::

$$
\theta^* = \operatorname*{argmax}_\theta E_{x\sim p_{\theta^*}(x)}[\log p_\theta (x)]
$$

::: en
The VAE takes the form of an autoencoder, but instead of mapping the input to a fixed vector, it maps it to a distribution over the latent $z$. The true posterior is intractable, so the encoder is $q_\phi(z|x)$, an approximation of $p_\theta(z|x)$. Note that once we have $p_\theta(x|z)$ and $p(z)$, $p_\theta(z|x)$ is fixed by Bayes' Rule, while $q_\phi(z|x)$ has its own parameters $\phi$. What we want now is a $\theta$ and a $\phi$ that maximize the likelihood of $p_\theta(x)=\int_z p_\theta(x, z) dz = \int_z p_\theta(x|z) p(z) dz$.

We first derive the evidence lower bound (ELBO) for $\log p_\theta (x)$, which we optimize to push the log likelihood up. We show three popular derivations. Notice that the final objective is the expectation of $\log p_\theta (x)$ with respect to the true distribution $x \sim p_{\theta^\ast}(x)$. In practice, this is approximated by an average over all training samples in $X$, as shown in the section "Loss derived from ELBO".

### ELBO: Derivation 1

Derivation 1 derives the ELBO directly, using importance sampling and Jensen's inequality. We multiply and divide by $q_\phi(z|x)$, so that the integral becomes an expectation over $q_\phi(z|x)$.
:::

::: zh
VAE 的形式是自编码器，但它不是把输入映射成一个固定的向量，而是映射成隐变量 $z$ 上的一个分布。真实后验算不出来，所以编码器用的是 $q_\phi(z|x)$，它是 $p_\theta(z|x)$ 的近似。注意，一旦有了 $p_\theta(x|z)$ 和 $p(z)$，$p_\theta(z|x)$ 就由贝叶斯公式确定了，而 $q_\phi(z|x)$ 有自己的参数 $\phi$。现在要做的，是找到 $\theta$ 和 $\phi$，让 $p_\theta(x)=\int_z p_\theta(x, z) dz = \int_z p_\theta(x|z) p(z) dz$ 的似然最大。

我们先推导 $\log p_\theta (x)$ 的证据下界（ELBO），通过优化它来提高对数似然。下面给出三种常见的推导。注意，最终目标是 $\log p_\theta (x)$ 在真实分布 $x \sim p_{\theta^\ast}(x)$ 下的期望。实际中用 $X$ 里所有训练样本的平均来近似，见“由 ELBO 得到损失函数”一节。

### ELBO：推导一

推导一用重要性采样和 Jensen 不等式直接得到 ELBO。我们乘以再除以 $q_\phi(z|x)$，把积分变成对 $q_\phi(z|x)$ 的期望。
:::

$$
\begin{aligned}
p_\theta(x) &= \int_z p_\theta(x|z) p(z) dz\\
&=\int_z q_\phi(z|x) \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz \quad \textcolor{blue}{\text{(importance sampling)}} \\
&=E_{z\sim q_\phi(z|x)}[\frac{p_\theta(x|z) p(z)}{q_\phi(z|x)}] \quad \textcolor{blue}{\text{(re-write in expectation)}}
\end{aligned}
$$

::: en
The log likelihood of $p_\theta(x)$ now becomes:
:::

::: zh
于是 $p_\theta(x)$ 的对数似然变成：
:::

$$
\log p_\theta(x) = \log (E_{z\sim q_\phi(z|x)}[\frac{p_\theta(x|z) p(z)}{q_\phi(z|x)}])
$$

::: en
The expectation (or integral) under the log is hard to work with. By Jensen's inequality, we can move the log inside the expectation (or integral):
:::

::: zh
对数里面的期望（或积分）不好处理。由 Jensen 不等式，可以把对数移到期望（或积分）里面：
:::

$$
\begin{aligned}
\log p_\theta(x) &= \log (E_{z\sim q_\phi(z|x)}[\frac{p_\theta(x|z) p(z)}{q_\phi(z|x)}]) \\
&\ge E_{z\sim q_\phi(z|x)}[\log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)}] \quad \textcolor{blue}{\text{(Jensen's Inequality)}}\\
&= \int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz \quad \textcolor{blue}{\text{(re-write in integral)}}\\
&= ELBO
\end{aligned}
$$

::: en
### ELBO: Derivation 2

We refer to Stanford [CS231N](http://cs231n.stanford.edu/slides/2022/lecture_13_jiajun.pdf) for this derivation.

$\log p_\theta(x)$ can be rewritten as an expectation with respect to $q_\phi(z|x)$, because $p_\theta(x)$ does not contain $z$:
:::

::: zh
### ELBO：推导二

这个推导参考斯坦福的 [CS231N](http://cs231n.stanford.edu/slides/2022/lecture_13_jiajun.pdf)。

因为 $p_\theta(x)$ 里没有 $z$，$\log p_\theta(x)$ 可以写成对 $q_\phi(z|x)$ 的期望：
:::

$$
\begin{aligned}
\log p_\theta(x) &= \int_z q_\phi(z|x) \log p_\theta(x) dz \quad \textcolor{blue}{\text{($p_\theta(x)$ does not depend on $z$)}}\\
&= \int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{p_\theta(z|x)} dz \quad \textcolor{blue}{\text{(Bayes' Rule)}}\\
&=\int_z q_\phi(z|x) \log (\frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} \frac{q_\phi(z|x)}{p_\theta(z|x)}) dz \quad \textcolor{blue}{\text{(multiply \ by \ 1)}}\\
&=\int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz + \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)}{p_\theta(z|x)} dz
\end{aligned}
$$

::: en
The first term is the $ELBO$ from variational inference, and the second term is the KL divergence between $q_\phi(z|x)$ and $p_\theta(z|x)$.
:::

::: zh
第一项就是变分推断里的 $ELBO$，第二项是 $q_\phi(z|x)$ 和 $p_\theta(z|x)$ 的 KL 散度。
:::

$$
\log p_\theta(x) = ELBO + D_{KL}(q_\phi(z|x) \| p_\theta(z|x))
$$

::: en
Since the KL divergence is non-negative, we have the lower bound of $\log p_\theta(x)$:
:::

::: zh
因为 KL 散度非负，我们得到 $\log p_\theta(x)$ 的下界：
:::

$$
\log p_\theta(x) \ge ELBO = \int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz
$$

::: en
Another way to look at the objective is to rearrange the equation:
:::

::: zh
移项之后，可以换个角度看这个目标：
:::

$$
\log p_\theta(x) - D_{KL}(q_\phi(z|x) \| p_\theta(z|x)) = ELBO
$$

::: en
Maximizing the $ELBO$ on the right pushes $\log p_\theta(x)$ up and the discrepancy between $q_\phi(z|x)$ and $p_\theta(z|x)$ down at the same time.

### ELBO: Derivation 3

We refer to [Lil'Log](https://lilianweng.github.io/posts/2018-08-12-vae/) for the third derivation. It starts from the wish to minimize the discrepancy between $q_\phi(z|x)$ and $p_\theta(z|x)$, as in [variational inference](../variational-inference/).
:::

::: zh
最大化右边的 $ELBO$，会同时提高 $\log p_\theta(x)$，并缩小 $q_\phi(z|x)$ 和 $p_\theta(z|x)$ 的差距。

### ELBO：推导三

第三种推导参考 [Lil'Log](https://lilianweng.github.io/posts/2018-08-12-vae/)。它的出发点是缩小 $q_\phi(z|x)$ 和 $p_\theta(z|x)$ 的差距，和[变分推断](../variational-inference/)里一样。
:::

$$
\begin{aligned}
D_{KL}&(q_\phi(z|x) \| p_\theta(z|x)) = \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)}{p_\theta(z|x)} dz \\
&= \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)p_\theta(x)}{p_\theta(x|z)p(z)} dz \quad \textcolor{blue}{\text{(Bayes' Rule)}}\\
&= \int_z q_\phi(z|x) \log p_\theta(x) dz + \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)}{p_\theta(x|z)p(z)} dz\\
&= \log p_\theta(x) + \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)}{p_\theta(x|z)p(z)} dz\quad \textcolor{blue}{\text{($p_\theta(x)$ does not depend on $z$)}}\\
&= \log p_\theta(x) + \int_z q_\phi(z|x) \log \frac{q_\phi(z|x)}{p(z)} dz - \int_z q_\phi(z|x) \log p_\theta(x|z) dz \\
&=\log p_\theta(x) + D_{KL}(q_\phi(z|x)\|p(z)) - E_{z\sim q_\phi(z|x)}[\log p_\theta(x|z)]
\end{aligned}
$$

::: en
Once we rearrange the two sides of the equation, we have:
:::

::: zh
把等式两边整理一下：
:::

$$
\begin{aligned}
\log p_\theta(x) - D_{KL}(q_\phi(z|x) \| p_\theta(z|x)) &= \\
&\quad E_{z\sim q_\phi(z|x)}[\log p_\theta(x|z)] - D_{KL}(q_\phi(z|x)\|p(z))
\end{aligned}
$$

::: en
The left-hand side is exactly what we want to maximize when learning the true distribution: we want a high (log-)likelihood of generating real data, $\log p_\theta(x)$, and a small difference between the approximate and the true posterior (the $D_{KL}$ term works like a regularizer). The right-hand side is the $ELBO$. Since $D_{KL}(q_\phi(z|x) \| p_\theta(z|x))$ is non-negative:
:::

::: zh
左边正是我们学习真实分布时想最大化的：生成真实数据的（对数）似然 $\log p_\theta(x)$ 要高，近似后验和真实后验的差距要小（$D_{KL}$ 这一项起到正则的作用）。右边就是 $ELBO$。因为 $D_{KL}(q_\phi(z|x) \| p_\theta(z|x))$ 非负：
:::

$$
\log p_\theta(x) \ge E_{z\sim q_\phi(z|x)}[\log p_\theta(x|z)] - D_{KL}(q_\phi(z|x)\|p(z))
$$

::: en
### Loss derived from ELBO

Now, we take a deeper look at the $ELBO$ in the VAE:
:::

::: zh
### 由 ELBO 得到损失函数

现在仔细看看 VAE 里的 $ELBO$：
:::

$$
\begin{aligned}
&\quad \int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz \\
&= \int_z q_\phi(z|x) \log p_\theta(x|z) dz + \int_z q_\phi(z|x) \log \frac{p(z)}{q_\phi(z|x)} dz \\
&= E_{z\sim q_\phi(z|x)}[\log p_\theta(x|z)] - D_{KL}(q_\phi(z|x)\|p(z))
\end{aligned}
$$

::: en
The first term (reconstruction) asks for a high log probability of $x$ given $z\sim q_\phi(z|x)$. The second term (regularization) keeps $q_\phi(z|x)$ close to the prior $p(z)$.

For the first term, we usually assume that $p_\theta(x|z)$ is a Gaussian with mean $g(z)$ and a fixed variance $\sigma_x^2$, where $g$ is the decoder network. Then $\log p_\theta(x|z) = -\frac{1}{2\sigma_x^2}\| x - g(z)\|_2^2$ plus a constant, so maximizing it is the same as minimizing the squared error (the MSE loss).

For the second term, we usually assume a standard normal prior, i.e. $p(z) = N(0, 1)$, and let $q_\phi(z|x)$ be a normal distribution as well, whose mean and variance are predicted by the encoder network. Under this assumption, we can write down the density of both (for a one-dimensional $z$):
:::

::: zh
第一项（重建）要求给定 $z\sim q_\phi(z|x)$ 时，$x$ 的对数概率要高。第二项（正则）让 $q_\phi(z|x)$ 接近先验 $p(z)$。

对第一项，通常假设 $p_\theta(x|z)$ 是均值为 $g(z)$、方差固定为 $\sigma_x^2$ 的高斯分布，其中 $g$ 是解码器网络。这时 $\log p_\theta(x|z)$ 等于 $-\frac{1}{2\sigma_x^2}\| x - g(z)\|_2^2$ 加一个常数，所以最大化它就等于最小化平方误差（MSE 损失）。

对第二项，通常假设先验是标准正态分布，即 $p(z) = N(0, 1)$，并让 $q_\phi(z|x)$ 也是正态分布，均值和方差由编码器网络预测。在这个假设下，可以写出两者的密度（以一维的 $z$ 为例）：
:::

$$
\begin{aligned}
p(z) &= \frac{1}{\sqrt{2\pi\sigma_p^2}}\exp(-\frac{(z - \mu_p)^2}{2\sigma_p^2})=\frac{1}{\sqrt{2\pi}}e^{-\frac{z^2}{2}} \\
q_\phi(z|x) &= \frac{1}{\sqrt{2\pi\sigma_\phi^2}}\exp(-\frac{(z - \mu_\phi)^2}{2\sigma_\phi^2})
\end{aligned}
$$

::: en
Thus, the second term, which is the negative KL divergence, can be derived as:
:::

::: zh
于是第二项，也就是负的 KL 散度，可以这样推导：
:::

$$
\begin{aligned}
-D_{KL}(q_\phi(z|x) \| N(0, 1)) &= -D_{KL}(N(\mu_\phi, \sigma_\phi^2) \| N(0, 1)) \\
&=-\int_z \frac{1}{\sqrt{2\pi\sigma_\phi^2}}\exp(-\frac{(z - \mu_\phi)^2}{2\sigma_\phi^2}) \log \frac{\frac{1}{\sqrt{2\pi\sigma_\phi^2}}\exp(-\frac{(z - \mu_\phi)^2}{2\sigma_\phi^2})}{\frac{1}{\sqrt{2\pi}}e^{-\frac{z^2}{2}}} dz \\
&= - \int_z \frac{1}{\sqrt{2\pi\sigma_\phi^2}} \exp(-\frac{(z - \mu_\phi)^2}{2\sigma_\phi^2}) (-\log \sigma_\phi + \frac{z^2}{2} - \frac{(z - \mu_\phi)^2}{2\sigma_\phi^2})dz \\
&= - E_{q_\phi(z|x)}[-\log \sigma_\phi + \frac{z^2}{2} - \frac{(z - \mu_\phi)^2}{2\sigma_\phi^2}] \\
&= \log \sigma_\phi + \frac{1}{2\sigma_\phi^2}E_{q_\phi(z|x)}[(z - \mu_\phi)^2] - \frac{1}{2}E_{q_\phi(z|x)}[z^2] \\
&=\log \sigma_\phi + \frac{1}{2\sigma_\phi^2}\sigma_\phi^2 - \frac{1}{2}E_{q_\phi(z|x)}[z^2] \\
&=\log \sigma_\phi + \frac{1}{2} - \frac{1}{2}E_{q_\phi(z|x)}[(z - \mu_\phi + \mu_\phi)^2] \\
&=\log \sigma_\phi + \frac{1}{2} - \frac{1}{2}E_{q_\phi(z|x)}[(z - \mu_\phi)^2 + 2(z - \mu_\phi)\mu_\phi + \mu_\phi^2] \\
&=\log \sigma_\phi + \frac{1}{2} - \frac{1}{2}\sigma_\phi^2 - \frac{1}{2} E_{q_\phi(z|x)}[2(z - \mu_\phi)\mu_\phi + \mu_\phi^2] \\
&=\log \sigma_\phi + \frac{1}{2} - \frac{1}{2}\sigma_\phi^2 - \frac{1}{2}\mu_\phi^2 \\
&=\frac{1}{2}(1 + \log \sigma_\phi^2 - \sigma_\phi^2 - \mu_\phi^2)
\end{aligned}
$$

::: en
With several latent dimensions that are independent, this is summed over the dimensions. Now, we have the final form of the $ELBO$ for a single sample $x_i \in X=\{x_1, x_2, \cdots, x_m\}$, estimated with one sample $z_i$ and leaving out a constant:
:::

::: zh
如果隐变量有多个相互独立的维度，就对各维求和。现在得到单个样本 $x_i \in X=\{x_1, x_2, \cdots, x_m\}$ 的 $ELBO$ 的最终形式，这里用一个样本 $z_i$ 来估计，并省略了常数：
:::

$$
L_i = -\frac{1}{2\sigma_x^2}\|x_i - g(z_i)\|_2^2 + \frac{1}{2}(1 + \log \sigma_{i,\phi}^2 - \sigma_{i,\phi}^2 - \mu_{i,\phi}^2), \quad z_i \sim q_\phi(z|x_i)
$$

::: en
We put it back into the expectation and maximize the expected $ELBO$ over $x\sim p_{\theta^\ast}(x)$:
:::

::: zh
把它放回期望里，对 $x\sim p_{\theta^\ast}(x)$ 最大化期望 $ELBO$：
:::

$$
\begin{aligned}
E_{x\sim p_{\theta^*}(x)}[\log p_\theta (x)] &\ge E_{x\sim p_{\theta^*}(x)}[\int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz] \\
\theta^*, \phi^* &\approx \operatorname*{argmax}_{\theta, \phi} E_{x\sim p_{\theta^*}(x)}[\int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz]
\end{aligned}
$$

::: en
We use $\approx$ because maximizing a lower bound does not have to give the $\theta$ that maximizes the likelihood itself, unless the bound is tight. In exchange, we avoid the intractable integral.

In practice, we average over every training sample $x_i$ in $X$:
:::

::: zh
用 $\approx$，是因为最大化下界得到的 $\theta$ 不一定就是让似然本身最大的 $\theta$，除非下界是紧的。换来的好处是避开了算不出来的积分。

实际中，对 $X$ 里的每个训练样本 $x_i$ 取平均：
:::

$$
\begin{aligned}
E_{x\sim p_{\theta^*}(x)}[\int_z q_\phi(z|x) \log \frac{p_\theta(x|z) p(z)}{q_\phi(z|x)} dz] &\approx \frac{1}{m} \sum_{i=1}^m L_i + \text{const} \\
\theta^*, \phi^* &\approx \operatorname*{argmax}_{\theta, \phi} \frac{1}{m} \sum_{i=1}^m \Big\{-\frac{1}{2\sigma_x^2}\|x_i - g(z_i)\|_2^2 \\
&\qquad + \frac{1}{2}(1 + \log \sigma_{i,\phi}^2 - \sigma_{i,\phi}^2 - \mu_{i,\phi}^2)\Big\}
\end{aligned}
$$

::: en
Training minimizes the negative of this, which is the familiar VAE loss: the squared reconstruction error plus the KL divergence to the prior.
:::

::: zh
训练时最小化它的相反数，也就是熟悉的 VAE 损失：平方重建误差，加上与先验的 KL 散度。
:::

::: refs
vae: Diederik P. Kingma, Max Welling. [Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114). ICLR 2014.
cs231n: Fei-Fei Li, Jiajun Wu, Ruohan Gao. [CS231N Lecture 13: Generative Models](http://cs231n.stanford.edu/slides/2022/lecture_13_jiajun.pdf). Stanford, 2022.
lil: Lilian Weng. [From Autoencoder to Beta-VAE](https://lilianweng.github.io/posts/2018-08-12-vae/). Lil'Log, 2018.
:::
