---
title: Variational Inference
title_zh: 变分推断
date: 2023-12-30
tags: stats, vae, notes
summary: The evidence lower bound (ELBO) and mean-field variational inference, derived step by step.
summary_zh: 一步步推导证据下界（ELBO）和平均场变分推断。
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

## ELBO

Assume a set of data $X = \{x_1, \cdots, x_m \}$ generated from some known prior $p(z)$ with latent variable (unknown) $Z=\{z_1, \cdots, z_m \}$, we want to know the posterior $p (z|x)$, that is, how to generate z with x.
From Bayes theorem, we have

$$
\begin{aligned}
p(z|x) &= \frac{p(x|z) p(z)}{p(x)} \\
&=\frac{p(x|z) p(z)}{\int_z p(x|z)p(z)dz}
\end{aligned}
$$

However, the problem is that integral on z is usually impossible, especially when z is high dimensional. So, to approximate the posterior $p (z|x)$, we assume a distribution $q_\theta(z)$ parameterized by $\theta$ and want to approximate the true posterior $p (z|x)$ with $q_\theta(z)$ by measuring the KL Divergence between $p (z|x)$ and $q_\theta(z)$.

$$
q(z, \theta*) = \operatorname*{argmin}_q D_{KL}(q_\theta(z) | p (z|x))
$$

We rewrite KL in expectation form:

$$
\begin{aligned}
D_{KL}(q_\theta(z) | p (z|x)) &= \int q_\theta(z) \log \frac{q_\theta(z)}{p (z|x)} dz \\
&= E_q[\log \frac{q_\theta(z)}{p (z|x)}] \\
&= E_q[\log q_\theta(z)] - E_q[\log p (z|x)] \\
&= E_q[\log q_\theta(z)] - E_q[\log (p (z,x))] + E_q[\log p(x)] \\
&=-E_q[\log \frac{p (z,x)}{q_\theta(z)}]+ E_q[\log p(x)]
\end{aligned}
$$

We first remove the expectation over $q$ on the second term since it does not contain $q$ and rewrite the equation as follows:

$$
\begin{aligned}
\log p(x) &= E_q[\log \frac{p (z,x)}{q_\theta(z)}] + D_{KL}(q | p) \\
&= \int_z q_\theta(z) \log \frac{p (z,x)}{q_\theta(z)} dz + D_{KL}(q | p)
\end{aligned}
$$

Given a fixed $p(x)$, the $\log p(x)$ is fixed and KL Divergence is non-negative (i.e. $D_{KL}(q | p)\ge 0$), thus by maximizing the first term, which we call **evidence lower bound (ELBO)**, we minimize the discrepancy between $q$ and $p$, i.e. $D_{KL}(q | p)$

$$
ELBO = \int_z q_\theta(z) \log \frac{p (z,x)}{q_\theta(z)} dz
$$

## Mean field variational inference

We introduce one assumption (mean field) to optimize the $ELBO$: the variational family factorizes:

$$
q_\theta(z) = q_\theta(z_1, z_2, \cdots, z_m) = \prod \limits_{i=1}^m q(z_i)
$$

By factorizing the $q$, we manage to solve for each $z_i$ with the rest as constant (since each component of $z$ is independent of each other). We take $z_j$ as an example and show how each component of $z$ can be solved. We first tackle each of the two terms of $ELBO$ by denoting them as (1) and (2):

$$
ELBO = \int_z q_\theta(z) \log p (z,x)dz - \int_z q_\theta(z) \log q_\theta(z) dz
$$

By taking the $q(z)=\prod \limits_{i=1}^m q(z_i)$ into the first term and only caring about $z_j$, we have:

$$
\begin{aligned}
(1)&=\int_z \prod \limits_{i=1}^m q(z_i) \log p (z,x) dz_1 dz_2\cdots dz_m \\
&=\int_{z_j} q(z_j) (\int_{z\neq z_j} \log p (z,x) (\prod \limits_{i=1, i\neq j}^m q(z_i)) dz_1 \cdots dz_{j-1} dz_{j+1}\cdots dz_m) dz_j \\
&=\int_{z_j} q(z_j) (\int_{z\neq z_j} \log p (z,x) (\prod \limits_{i=1, i\neq j}^m q(z_i)dz_i)) dz_j \\
&=\int_{z_j} q(z_j) E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)] dz_j
\end{aligned}
$$

We do the same with the second term:

$$
\begin{aligned}
(2)&=\int_z \prod \limits_{i=1}^m q(z_i) \log (\prod \limits_{i=1}^m q(z_i)) dz \\
&=\int_z \prod \limits_{i=1}^m q(z_i) (\sum_{i=1}^m\log q(z_i)) dz
\end{aligned}
$$

We take the $z_j$ out among the sum over m:

$$
\begin{aligned}
&\quad \int_z \prod \limits_{i=1}^m q(z_i) \log q(z_j)dz \\
&= \int_{z_1, \cdots, z_m} \prod \limits_{i=1}^m q(z_i) \log q(z_j)dz_1 \cdots dz_m \\
&= \int_{z_j} q(z_j)\log q(z_j) dz_j \int_{z_i}q(z_1)dz_1 \cdots \int_{z_{j-1}}q(z_{j-1})dz_{j-1} \int_{z_{j+1}}q(z_{j+1})dz_{j+1}\cdots \int_{z_m}q(z_m)dz_m \\
&=\int_{z_j} q(z_j)\log q(z_j) dz_j
\end{aligned}
$$

Thus, (2) can be deduced to:

$$
(2)=\sum_{i=1}^m \int_{z_i} q(z_i)\log q(z_i) dz_i
$$

Since we take the rest of $z_1, \cdots, z_{j-1}, z_{j+1}, \cdots, z_m$ as constant:

$$
(2)= \int_{z_j} q(z_j)\log q(z_j) dz_j + C
$$

$ELBO(z_j)$ subtracts (2) from (1):

$$
\begin{aligned}
ELBO(z_j) &= (1) - (2) \\
&= \int_{z_j} q(z_j) E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)] dz_j - \int_{z_j} q(z_j)\log q(z_j) dz_j - C \\
&= \int_{z_j}q(z_j)\log \frac{\exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)])}{q(z_j)} \\
&= -D_{KL}(q(z_j)||\exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)]))
\end{aligned}
$$

We denote the exponential term as $\hat p (x, z_j)$ and rewrite the ELBO as:

$$
ELBO(z_j) = -D_{KL}(q(z_j)||\hat p (x, z_j))\le 0
$$

When $q(z_j)=\hat p (x, z_j)$, $ELBO(z_j)$ is maximized. Thus,

$$
q(z_j) = \exp(E_{\prod \limits_{i=1, i\neq j}^m q(z_i)}[\log p (z,x)])
$$
