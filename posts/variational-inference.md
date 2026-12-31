---
title: Variational Inference
title_zh: 变分推断
date: 2023-12-30
affiliations: Johns Hopkins University | jhu_shield.png
tags: stats, vae, notes
summary: The evidence lower bound (ELBO) and mean-field variational inference, derived step by step.
summary_zh: 一步步推导证据下界（ELBO）和平均场变分推断。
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
## ELBO

Assume that each data point in $X = \{x_1, \cdots, x_n \}$ is generated from an unobserved latent variable $z$, which follows a known prior $p(z)$. We want to know the posterior $p (z|x)$, that is, which $z$ could have produced a given $x$. From Bayes' theorem, we have
:::

::: zh
## ELBO

假设数据 $X = \{x_1, \cdots, x_n \}$ 里的每个点都由一个观测不到的隐变量 $z$ 生成，$z$ 服从已知的先验 $p(z)$。我们想知道后验 $p (z|x)$，也就是给定的 $x$ 可能是由哪些 $z$ 生成的。由贝叶斯定理：
:::

$$
\begin{aligned}
p(z|x) &= \frac{p(x|z) p(z)}{p(x)} \\
&=\frac{p(x|z) p(z)}{\int_z p(x|z)p(z)dz}
\end{aligned}
$$

::: en
However, the integral over $z$ is usually intractable, especially when $z$ is high dimensional. So we take a distribution $q_\theta(z)$ with parameters $\theta$ and use it to approximate the true posterior $p (z|x)$, measuring the gap by the KL divergence between them.
:::

::: zh
但是对 $z$ 的积分通常算不出来，$z$ 维度高时更是如此。所以我们取一个参数为 $\theta$ 的分布 $q_\theta(z)$，用它去近似真实后验 $p (z|x)$，并用两者的 KL 散度衡量差距。
:::

$$
\theta^* = \operatorname*{argmin}_\theta D_{KL}(q_\theta(z) \| p (z|x))
$$

::: en
We rewrite the KL divergence as an expectation:
:::

::: zh
把 KL 散度写成期望：
:::

$$
\begin{aligned}
D_{KL}(q_\theta(z) \| p (z|x)) &= \int q_\theta(z) \log \frac{q_\theta(z)}{p (z|x)} dz \\
&= E_q[\log \frac{q_\theta(z)}{p (z|x)}] \\
&= E_q[\log q_\theta(z)] - E_q[\log p (z|x)] \\
&= E_q[\log q_\theta(z)] - E_q[\log (p (z,x))] + E_q[\log p(x)] \\
&=-E_q[\log \frac{p (z,x)}{q_\theta(z)}]+ E_q[\log p(x)]
\end{aligned}
$$

::: en
The second term does not depend on $z$, so its expectation over $q$ is just $\log p(x)$. Rearranging gives:
:::

::: zh
第二项不依赖 $z$，所以它对 $q$ 的期望就是 $\log p(x)$。移项得到：
:::

$$
\begin{aligned}
\log p(x) &= E_q[\log \frac{p (z,x)}{q_\theta(z)}] + D_{KL}(q \| p) \\
&= \int_z q_\theta(z) \log \frac{p (z,x)}{q_\theta(z)} dz + D_{KL}(q \| p)
\end{aligned}
$$

::: en
For a given $x$, $\log p(x)$ is fixed, and the KL divergence is non-negative (i.e. $D_{KL}(q \| p)\ge 0$). So the first term is a lower bound of $\log p(x)$, which we call the **evidence lower bound (ELBO)**, and by maximizing it we minimize the discrepancy between $q$ and $p$, i.e. $D_{KL}(q \| p)$.
:::

::: zh
给定 $x$ 时 $\log p(x)$ 是固定的，而 KL 散度非负（即 $D_{KL}(q \| p)\ge 0$）。所以第一项是 $\log p(x)$ 的下界，称为**证据下界（ELBO）**。最大化它，就等于缩小 $q$ 和 $p$ 的差距 $D_{KL}(q \| p)$。
:::

$$
ELBO = \int_z q_\theta(z) \log \frac{p (z,x)}{q_\theta(z)} dz
$$

::: en
## Mean field variational inference

To optimize the $ELBO$ we introduce one assumption (mean field). Let $z$ have $m$ components, and let the variational family factorize over them:
:::

::: zh
## 平均场变分推断

为了优化 $ELBO$，我们引入一个假设（平均场）。设 $z$ 有 $m$ 个分量，变分分布可以按分量分解：
:::

$$
q_\theta(z) = q_\theta(z_1, z_2, \cdots, z_m) = \prod \limits_{i=1}^m q(z_i)
$$

::: en
Because $q$ factorizes, we can solve for one component $z_j$ at a time while keeping the others fixed. The components are independent under $q$. This is an approximation, since under the true posterior they usually are not. We write the $ELBO$ as the difference of two terms, (1) and (2):
:::

::: zh
因为 $q$ 可以分解，我们就能固定其他分量，每次只求解一个 $z_j$。在 $q$ 之下各分量相互独立。这是一种近似，因为在真实后验下它们通常并不独立。把 $ELBO$ 写成两项之差，分别记作 (1) 和 (2)：
:::

$$
ELBO = \int_z q_\theta(z) \log p (z,x)dz - \int_z q_\theta(z) \log q_\theta(z) dz
$$

::: en
Substituting $q(z)=\prod \limits_{i=1}^m q(z_i)$ into the first term and isolating $z_j$, we have:
:::

::: zh
把 $q(z)=\prod \limits_{i=1}^m q(z_i)$ 代入第一项，把 $z_j$ 单独拿出来：
:::

$$
\begin{aligned}
(1)&=\int_z \prod \limits_{i=1}^m q(z_i) \log p (z,x) dz_1 dz_2\cdots dz_m \\
&=\int_{z_j} q(z_j) (\int_{z\neq z_j} \log p (z,x) (\prod \limits_{i=1, i\neq j}^m q(z_i)) dz_1 \cdots dz_{j-1} dz_{j+1}\cdots dz_m) dz_j \\
&=\int_{z_j} q(z_j) (\int_{z\neq z_j} \log p (z,x) (\prod \limits_{i=1, i\neq j}^m q(z_i)dz_i)) dz_j \\
&=\int_{z_j} q(z_j) E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)] dz_j
\end{aligned}
$$

::: en
We do the same with the second term:
:::

::: zh
第二项同理：
:::

$$
\begin{aligned}
(2)&=\int_z \prod \limits_{i=1}^m q(z_i) \log (\prod \limits_{i=1}^m q(z_i)) dz \\
&=\int_z \prod \limits_{i=1}^m q(z_i) (\sum_{i=1}^m\log q(z_i)) dz
\end{aligned}
$$

::: en
Take the term for one $z_j$ out of the sum over $m$. Every other factor integrates to 1:
:::

::: zh
从对 $m$ 的求和里取出某个 $z_j$ 对应的项，其余因子的积分都是 1：
:::

$$
\begin{aligned}
&\quad \int_z \prod \limits_{i=1}^m q(z_i) \log q(z_j)dz \\
&= \int_{z_1, \cdots, z_m} \prod \limits_{i=1}^m q(z_i) \log q(z_j)dz_1 \cdots dz_m \\
&= \int_{z_j} q(z_j)\log q(z_j) dz_j \int_{z_1}q(z_1)dz_1 \cdots \int_{z_{j-1}}q(z_{j-1})dz_{j-1} \int_{z_{j+1}}q(z_{j+1})dz_{j+1}\cdots \int_{z_m}q(z_m)dz_m \\
&=\int_{z_j} q(z_j)\log q(z_j) dz_j
\end{aligned}
$$

::: en
Thus, (2) becomes:
:::

::: zh
于是 (2) 变成：
:::

$$
(2)=\sum_{i=1}^m \int_{z_i} q(z_i)\log q(z_i) dz_i
$$

::: en
Since we keep the factors of $z_1, \cdots, z_{j-1}, z_{j+1}, \cdots, z_m$ fixed, their terms are a constant $C$:
:::

::: zh
因为 $z_1, \cdots, z_{j-1}, z_{j+1}, \cdots, z_m$ 对应的因子是固定的，它们的项合成常数 $C$：
:::

$$
(2)= \int_{z_j} q(z_j)\log q(z_j) dz_j + C
$$

::: en
As a function of $q(z_j)$, the $ELBO$ is (1) minus (2):
:::

::: zh
作为 $q(z_j)$ 的函数，$ELBO$ 等于 (1) 减去 (2)：
:::

$$
\begin{aligned}
ELBO(z_j) &= (1) - (2) \\
&= \int_{z_j} q(z_j) E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)] dz_j - \int_{z_j} q(z_j)\log q(z_j) dz_j - C \\
&= \int_{z_j}q(z_j)\log \frac{\exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)])}{q(z_j)} dz_j - C
\end{aligned}
$$

::: en
This looks like a negative KL divergence, but the exponential is not a distribution, because it does not integrate to 1. We divide it by its integral $Z_j$, which does not depend on $z_j$ or $q(z_j)$, and call the result $\hat p_j(z_j)$:
:::

::: zh
这看起来像负的 KL 散度，但指数项的积分不等于 1，它不是一个概率分布。把它除以自己的积分 $Z_j$（$Z_j$ 不依赖 $z_j$，也不依赖 $q(z_j)$），结果记作 $\hat p_j(z_j)$：
:::

$$
\begin{aligned}
\hat p_j(z_j) &= \frac{1}{Z_j} \exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)]) \\
ELBO(z_j) &= -D_{KL}(q(z_j)\|\hat p_j(z_j)) + \log Z_j - C
\end{aligned}
$$

::: en
The KL divergence is smallest, at 0, when $q(z_j)=\hat p_j(z_j)$. That is where the $ELBO$ is maximized over $q(z_j)$. Thus,
:::

::: zh
当 $q(z_j)=\hat p_j(z_j)$ 时，KL 散度取到最小值 0，这时 $ELBO$ 关于 $q(z_j)$ 最大。因此：
:::

$$
q^*(z_j) = \hat p_j(z_j) \propto \exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)])
$$

::: en
Each $q^*(z_j)$ depends on all the other $q(z_i)$, so the components are updated in turn until the $ELBO$ stops improving. This is called coordinate ascent variational inference.
:::

::: zh
每个 $q^*(z_j)$ 都依赖其他所有的 $q(z_i)$，所以要轮流更新各个分量，直到 $ELBO$ 不再提高。这种做法叫坐标上升变分推断。
:::
