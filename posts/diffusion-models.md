---
title: Diffusion Models
title_zh: 扩散模型
date: 2023-12-30
affiliations: Johns Hopkins University | jhu_shield.png
tags: gen-model, diffusion, notes
summary: A full derivation of diffusion models: the forward process, the reverse process, and the noise-prediction loss of DDPM.
summary_zh: 扩散模型的完整推导：前向过程、反向过程，以及 DDPM 的噪声预测损失。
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
The idea behind diffusion models comes from non-equilibrium thermodynamics. A fixed Markov chain adds a little noise to the data at every step, until only noise is left. The model learns to run this chain backwards, from pure noise to a new sample. Compared with [the VAE](../vae/), the encoder $q(x_{1:T}\mid x_0)$ is fixed instead of learned, and each latent variable $x_t$ has the same dimensionality as the data. These notes derive the training loss of DDPM, following the DDPM paper and Lil'Log.

## Forward Process

The forward process adds noise to the data gradually and finally turns it into something close to a sample from an isotropic Gaussian distribution. Formally, given a data point $x_0 \sim q(x)$, the forward process produces a sequence of noisy samples $x_1, \cdots, x_T$ in the form of a Markov chain. $x_t$ is sampled from a Gaussian with mean $\sqrt{1-\beta_t} x_{t-1}$ and covariance $\beta_t I$. $\beta_t$ is the step size, which controls how fast the data turns into zero-mean Gaussian noise.
:::

::: zh
扩散模型的想法来自非平衡热力学。一条固定的马尔可夫链每一步给数据加一点噪声，直到只剩下噪声。模型要学的是把这条链倒过来走，从纯噪声得到新的样本。和 [VAE](../vae/) 相比，它的编码器 $q(x_{1:T}\mid x_0)$ 是固定的，不需要学习，而且每个隐变量 $x_t$ 都和数据同维。这篇笔记推导 DDPM 的训练损失，参考了 DDPM 论文和 Lil'Log。

## 前向过程

前向过程逐步给数据加噪声，最后得到的结果接近各向同性高斯分布的样本。具体来说，给定数据点 $x_0 \sim q(x)$，前向过程按马尔可夫链生成一串带噪声的样本 $x_1, \cdots, x_T$。$x_t$ 从均值为 $\sqrt{1-\beta_t} x_{t-1}$、协方差为 $\beta_t I$ 的高斯分布里采样。$\beta_t$ 是步长，控制数据多快变成零均值的高斯噪声。
:::

$$
q(x_t \mid x_{t-1}) = N(\sqrt{1-\beta_t} x_{t-1}, \beta_t I)
$$

::: en
The joint distribution of all the noisy samples given $x_0$ is $q(x_1, \cdots, x_T \mid x_0)$ (written $q(x_{1:T} \mid x_0)$):
:::

::: zh
给定 $x_0$，所有带噪声样本的联合分布是 $q(x_1, \cdots, x_T \mid x_0)$（记作 $q(x_{1:T} \mid x_0)$）：
:::

$$
q(x_{1:T} \mid x_0)=\prod_{t=1}^T q(x_t \mid x_{t-1})
$$

::: en
The direct way to obtain the noisy sample $x_t$ is to sample from $q(x_t\mid x_{t-1})$ step by step. A nice property of the Gaussian is that this process has a closed form: we can sample $x_t$ at an arbitrary time step $t$ in one go, using the reparameterization trick. Let $\alpha_t = 1 - \beta_t$, we have
:::

::: zh
要得到 $x_t$，最直接的办法是按 $q(x_t\mid x_{t-1})$ 一步一步采样。高斯分布有个很好的性质，让这个过程有闭式解：用重参数化技巧，可以一次得到任意时刻 $t$ 的 $x_t$。令 $\alpha_t = 1 - \beta_t$，有
:::

$$
x_t = \sqrt{\alpha_t} x_{t-1} + \sqrt{1 - \alpha_t}\epsilon_t
$$

::: en
Here, $\epsilon_t \sim N(0,I)$ is sampled from a standard Gaussian.
We can further rewrite $x_{t-1}$ in the same form:
:::

::: zh
这里 $\epsilon_t \sim N(0,I)$ 是从标准高斯分布采样的。
$x_{t-1}$ 也可以写成同样的形式：
:::

$$
\begin{aligned}
x_t &= \sqrt{\alpha_t} x_{t-1} + \sqrt{1 - \alpha_t}\epsilon_t\\
&= \sqrt{\alpha_t} (\sqrt{\alpha_{t-1}} x_{t-2} + \sqrt{1 - \alpha_{t-1}}\epsilon_{t-1}) + \sqrt{1 - \alpha_t}\epsilon_t\\
&= \sqrt{\alpha_t \alpha_{t-1}} x_{t-2} + \sqrt{\alpha_t(1 - \alpha_{t-1})}\epsilon_{t-1} + \sqrt{1 - \alpha_t}\epsilon_t
\end{aligned}
$$

::: en
The second and third terms are two independent Gaussian noises with zero mean and variances $\alpha_t(1 - \alpha_{t-1})$ and $1-\alpha_t$. The sum of two independent Gaussian variables from $N(\mu_1, \sigma^2_1)$ and $N(\mu_2, \sigma^2_2)$ also follows a Gaussian, $N(\mu_1+\mu_2, \sigma^2_1 + \sigma^2_2)$. Here the variances add up to:
:::

::: zh
第二项和第三项是两个相互独立的高斯噪声，均值为零，方差分别是 $\alpha_t(1 - \alpha_{t-1})$ 和 $1-\alpha_t$。两个相互独立、分别服从 $N(\mu_1, \sigma^2_1)$ 和 $N(\mu_2, \sigma^2_2)$ 的变量，它们的和也服从高斯分布 $N(\mu_1+\mu_2, \sigma^2_1 + \sigma^2_2)$。这里方差之和是：
:::

$$
(1-\alpha_t) + \alpha_t(1 - \alpha_{t-1})=1-\alpha_t \alpha_{t-1}
$$

::: en
Thus, the sum of the two terms can be viewed as one new noise sampled from $N(0, (1-\alpha_t \alpha_{t-1})I)$. Using the reparameterization trick, we write it as $\sqrt{1 - \alpha_t \alpha_{t-1}}\hat \epsilon_{t-2}$. We can expand $x_t$ in this way all the way down to $x_0$:
:::

::: zh
所以这两项的和可以看成一个新的噪声，服从 $N(0, (1-\alpha_t \alpha_{t-1})I)$。用重参数化技巧，把它写成 $\sqrt{1 - \alpha_t \alpha_{t-1}}\hat \epsilon_{t-2}$。照这样可以把 $x_t$ 一直展开到 $x_0$：
:::

$$
\begin{aligned}
x_t &= \sqrt{\alpha_t} x_{t-1} + \sqrt{1 - \alpha_t}\epsilon_t\\
&= \sqrt{\alpha_t \alpha_{t-1}} x_{t-2} + \sqrt{1 - \alpha_t \alpha_{t-1}}\hat \epsilon_{t-2}\\
&\cdots \\
&= \sqrt{\alpha_t \alpha_{t-1} \cdots \alpha_1} x_0 + \sqrt{1 - \alpha_t \alpha_{t-1} \cdots \alpha_1}\epsilon
\end{aligned}
$$

::: en
Here all $\epsilon_t$, $\hat\epsilon_{t-2}$ and $\epsilon$ are noise sampled from a standard Gaussian $N(0,I)$. Thus, we can sample $x_t$ at an arbitrary time step $t$ in closed form:
:::

::: zh
这里的 $\epsilon_t$、$\hat\epsilon_{t-2}$ 和 $\epsilon$ 都是从标准高斯分布 $N(0,I)$ 采样的噪声。于是任意时刻 $t$ 的 $x_t$ 都可以用闭式采样：
:::

$$
q(x_t\mid x_0) = N(\sqrt{\bar\alpha_t} x_0, (1-\bar\alpha_t)I)
$$

::: en
where $\alpha_t = 1-\beta_t$ and $\bar\alpha_t=\alpha_t \alpha_{t-1} \cdots \alpha_1=\prod_{i=1}^t \alpha_i$.

## Reverse Process

To generate data, we want to reverse each diffusion step, that is, to sample from $q(x_t\mid x_{t+1})$. Bayes' Rule gives it in terms of the forward step, but $q(x_t)$ is intractable, since computing it means integrating over the whole data distribution:
:::

::: zh
其中 $\alpha_t = 1-\beta_t$，$\bar\alpha_t=\alpha_t \alpha_{t-1} \cdots \alpha_1=\prod_{i=1}^t \alpha_i$。

## 反向过程

要生成数据，就要把每一步扩散倒过来，也就是从 $q(x_t\mid x_{t+1})$ 采样。贝叶斯公式可以用前向的一步来表示它，但 $q(x_t)$ 算不出来，因为要算它就得对整个数据分布积分：
:::

$$
q(x_t\mid x_{t+1}) = \frac{q(x_{t+1}\mid x_t) q(x_t)}{q(x_{t+1})}
$$

::: en
Diffusion models thus use a learned $p(x_t\mid x_{t+1})$ to approximate $q(x_t\mid x_{t+1})$. The chain starts from $p(x_T)$, a standard Gaussian, which $q(x_T)$ is very close to when $T$ is large. The joint distribution $p(x_0, x_1, \cdots, x_T) = p(x_{0:T})$ is the probability of the whole reverse trajectory:
:::

::: zh
所以扩散模型学习一个 $p(x_t\mid x_{t+1})$ 来近似 $q(x_t\mid x_{t+1})$。反向链从标准高斯分布 $p(x_T)$ 出发，$T$ 足够大时，$q(x_T)$ 和它非常接近。联合分布 $p(x_0, x_1, \cdots, x_T) = p(x_{0:T})$ 就是整条反向轨迹的概率：
:::

$$
\begin{aligned}
p(x_T) &= N(0,I) \\
p(x_{0:T}) &= p(x_T) \prod_{t=1}^Tp(x_{t-1}\mid x_t)
\end{aligned}
$$

::: en
The goal of optimization is to maximize the (log-)probability of $p(x_0)$:
:::

::: zh
优化的目标是最大化 $p(x_0)$ 的（对数）概率：
:::

$$
\begin{aligned}
p(x_0) &= \int p(x_{0:T}) dx_1\cdots dx_T\\
&= \int p(x_T) \prod_{t=1}^Tp(x_{t-1}\mid x_t) dx_1\cdots dx_T\\
&= \int p(x_T) \prod_{t=1}^Tp(x_{t-1}\mid x_t) \frac{q(x_{1:T}\mid x_0)}{q(x_{1:T}\mid x_0)}dx_1\cdots dx_T \quad \textcolor{blue}{\text{(importance sampling)}}\\
&= \int p(x_T) q(x_{1:T}\mid x_0) \frac{\prod_{t=1}^T p(x_{t-1}\mid x_t)}{q(x_{1:T}\mid x_0)}dx_1\cdots dx_T \quad \textcolor{blue}{\text{(importance sampling)}}\\
&= \int p(x_T) q(x_{1:T}\mid x_0) \frac{\prod_{t=1}^Tp(x_{t-1}\mid x_t)}{\prod_{t=1}^T q(x_t\mid x_{t-1})}dx_1\cdots dx_T\\
&= \int p(x_T) q(x_{1:T}\mid x_0) \prod_{t=1}^T\frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})}dx_1\cdots dx_T
\end{aligned}
$$

::: en
Training amounts to maximizing the expected log likelihood $E_{x_0 \sim q(x_0)}[\log p(x_0)]$. As shown above, $p(x_0)$ is an integral, so there is an integral under the logarithm, which is hard to optimize. We use Jensen's inequality to move the logarithm inside the integral. This gives a lower bound $K$:
:::

::: zh
训练就是最大化期望对数似然 $E_{x_0 \sim q(x_0)}[\log p(x_0)]$。从上面可以看到，$p(x_0)$ 是一个积分，所以对数里面有积分，不好优化。用 Jensen 不等式把对数移到积分里面，得到一个下界 $K$：
:::

$$
\begin{aligned}
E_{x_0 \sim q(x_0)}[\log p(x_0)] &= E_{x_0 \sim q(x_0)}[
  \\
\log(\int p(x_T) & q(x_{1:T}\mid x_0) \frac{\prod_{t=1}^Tp(x_{t-1}\mid x_t)}{\prod_{t=1}^T q(x_t\mid x_{t-1})}dx_1\cdots dx_T)]\\
&=\int q(x_0)dx_0 \\
\log(\int p(x_T) & q(x_{1:T}\mid x_0) \frac{\prod_{t=1}^Tp(x_{t-1}\mid x_t)}{\prod_{t=1}^T q(x_t\mid x_{t-1})}dx_1\cdots dx_T) \quad \textcolor{blue}{\text{(re-write in integral form)}}\\
&\ge \int q(x_0) q(x_{1:T}\mid x_0) dx_0 \\
\log(p(x_T) & \frac{\prod_{t=1}^Tp(x_{t-1}\mid x_t)}{\prod_{t=1}^T q(x_t\mid x_{t-1})})dx_1\cdots dx_T \quad \textcolor{blue}{\text{(Jensen’s inequality)}}\\
&=\int q(x_{0:T})dx_{0:T}
\log(p(x_T) \prod_{t=1}^T \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})}) = K
\end{aligned}
$$

::: en
We split the product under the logarithm into a sum of logarithms and separate the contribution from $p(x_T)$:
:::

::: zh
把对数里的连乘拆成对数的和，再把 $p(x_T)$ 的部分单独拿出来：
:::

$$
\begin{aligned}
K &= \int q(x_{0:T})dx_{0:T}
\log p(x_T) + \int q(x_{0:T})dx_{0:T}
\log \prod_{t=1}^T \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})} \\
&=\int q(x_T) \log p(x_T)dx_T + \sum_{t=1}^T \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})}
\end{aligned}
$$

::: en
The first term is approximately the negative entropy of $x_T$, since $q(x_T)\approx p(x_T) = N(0,I)$:
:::

::: zh
第一项近似等于 $x_T$ 的负熵，因为 $q(x_T)\approx p(x_T) = N(0,I)$：
:::

$$
K \approx -H(x_T) + \sum_{t=1}^T \int q(x_{0:T})dx_{0:T} \log \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})}
$$

::: en
Then we split off the term with $t=1$, which needs to be treated separately. We show later why this is necessary.
:::

::: zh
然后把 $t=1$ 的那一项拆出来单独处理，后面会说明为什么必须这样做。
:::

$$
\begin{aligned}
K \approx -H(x_T) + \sum_{t=2}^T & \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1})} + \\
&\int q(x_{0:T})dx_{0:T}
\log \frac{p(x_0\mid x_1)}{q(x_1\mid x_0)}\\
= -H(x_T) + \sum_{t=2}^T & \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_t\mid x_{t-1}, x_0)} + \\
&\int q(x_{0:T})dx_{0:T}
\log \frac{p(x_0\mid x_1)}{q(x_1\mid x_0)} \quad \textcolor{blue}{\text{(q is a Markov process)}}\\
= -H(x_T) + \sum_{t=2}^T & \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)q(x_{t-1}\mid x_0)}{q(x_{t-1}\mid x_t, x_0) q(x_t\mid x_0)} + \\
&\int q(x_{0:T})dx_{0:T}
\log \frac{p(x_0\mid x_1)}{q(x_1\mid x_0)} \quad \textcolor{blue}{\text{(Bayes' Rule)}}
\end{aligned}
$$

::: en
Here is why the term with $t=1$ has to be split off. If the summation started from $t=1$, we would have to apply Bayes' Rule to the first step as well, and would end up going in a circle ($q(x_1\mid x_0)$ appears on both sides):
:::

::: zh
这里说明为什么要拆出 $t=1$。如果求和从 $t=1$ 开始，第一步也要用贝叶斯公式，结果会绕回原地（等式两边都有 $q(x_1\mid x_0)$）：
:::

$$
q(x_1\mid x_0) = \frac{q(x_0\mid x_1, x_0) q(x_1\mid x_0)}{q(x_0\mid x_0)}
$$

::: en
We take the second term out and split the logarithm into a sum. The second and third sums below are conditional entropies up to sign, and most of them cancel each other out.
:::

::: zh
把第二项拿出来，将对数拆成和。下面的第二个和第三个求和都是条件熵（差一个符号），大部分会相互抵消。
:::

$$
\begin{aligned}
&\sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)q(x_{t-1}\mid x_0)}{q(x_{t-1}\mid x_t, x_0) q(x_t\mid x_0)}\\
&=\sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0) } + \sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log q(x_{t-1}\mid x_0) \\
&\qquad \qquad \qquad \qquad \qquad \qquad \qquad - \sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log q(x_t\mid x_0) \\
&=\sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0) } + \int q(x_{0:T})dx_{0:T} \log \frac{q(x_1\mid x_0)}{q(x_T\mid x_0)}
\end{aligned}
$$

::: en
Now, we show how the first term can be converted into a KL divergence:
:::

::: zh
现在说明第一项怎么变成 KL 散度：
:::

$$
\begin{aligned}
&\sum_{t=2}^T \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0)}\\
&=\sum_{t=2}^T \int q(x_0, x_t, x_{t-1})dx_0 dx_t dx_{t-1}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0)} \\
&=\sum_{t=2}^T \int q(x_{t-1}\mid x_0, x_t) q(x_0, x_t) dx_0 dx_t dx_{t-1}
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0)} \\
&=\sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t\int q(x_{t-1}\mid x_0, x_t)
\log \frac{p(x_{t-1}\mid x_t)}{q(x_{t-1}\mid x_t, x_0)} dx_{t-1}\\
&=-\sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t D_{KL}(q(x_{t-1}\mid x_0, x_t)\| p(x_{t-1}\mid x_t))
\end{aligned}
$$

::: en
Now we have all the parts of the objective. We put the first term back in its exact form, $\int q(x_{0:T})dx_{0:T} \log p(x_T)$, in place of $-H(x_T)$:
:::

::: zh
现在目标函数的各个部分都齐了。把第一项的 $-H(x_T)$ 换回精确的形式 $\int q(x_{0:T})dx_{0:T} \log p(x_T)$：
:::

$$
\begin{aligned}
K &= \int q(x_{0:T})dx_{0:T}
\log p(x_T) \\
&- \sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t D_{KL}(q(x_{t-1}\mid x_0, x_t)\| p(x_{t-1}\mid x_t)) \\
&+ \int q(x_{0:T})dx_{0:T} \log \frac{q(x_1\mid x_0)}{q(x_T\mid x_0)} + \int q(x_{0:T})dx_{0:T} \log \frac{p(x_0\mid x_1)}{q(x_1\mid x_0)}
\end{aligned}
$$

::: en
Then we merge the last two terms, which cancels $q(x_1\mid x_0)$, and move the denominator $q(x_T\mid x_0)$ into the first term:
:::

::: zh
先合并最后两项，消去 $q(x_1\mid x_0)$，再把分母 $q(x_T\mid x_0)$ 并入第一项：
:::

$$
\begin{aligned}
K &= \int q(x_{0:T})dx_{0:T}
\log \frac{p(x_T)}{q(x_T\mid x_0)} \\
&- \sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t D_{KL}(q(x_{t-1}\mid x_0, x_t)\| p(x_{t-1}\mid x_t)) \\
&+ \int q(x_{0:T})dx_{0:T} \log p(x_0\mid x_1)
\end{aligned}
$$

::: en
Then we rewrite the first term as a KL divergence:
:::

::: zh
再把第一项写成 KL 散度：
:::

$$
\begin{aligned}
K &= - \int q(x_0)dx_0 D_{KL}(q(x_T\mid x_0)\| p(x_T)) \\
&-\sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t D_{KL}(q(x_{t-1}\mid x_0, x_t)\| p(x_{t-1}\mid x_t)) \\
&+ \int q(x_{0:T})dx_{0:T} \log p(x_0\mid x_1)
\end{aligned}
$$

::: en
Now take a look at each term. The first term
:::

::: zh
现在逐项来看。第一项
:::

$$
\int q(x_0)dx_0 D_{KL}(q(x_T\mid x_0)\| p(x_T))
$$

::: en
has no parameters to learn, since $\beta_t$ is fixed. It is also close to zero, since $q(x_T\mid x_0)$ is close to the standard Gaussian $p(x_T)$.

The third term is tractable, since the last reverse step $p(x_0\mid x_1)$ is based on the Gaussian $N(\mu_\theta(x_1, 1), \beta_1 I)$. For images whose pixels are integers scaled to $[-1, 1]$, DDPM integrates this Gaussian over the width of one pixel value:
:::

::: zh
没有可学习的参数，因为 $\beta_t$ 是固定的。它也接近于零，因为 $q(x_T\mid x_0)$ 接近标准高斯分布 $p(x_T)$。

第三项可以计算，因为反向的最后一步 $p(x_0\mid x_1)$ 以高斯分布 $N(\mu_\theta(x_1, 1), \beta_1 I)$ 为基础。图像的像素是整数，缩放到 $[-1, 1]$ 之后，DDPM 在一个像素值的宽度上对这个高斯分布积分：
:::

$$
\begin{aligned}
p(x_0\mid x_1) &= \prod_{i=1}^D \int^{\delta^+(x_0^{i})}_{\delta^-(x_0^{i})} N(x; \mu_\theta^i(x_1, 1), \beta_1) dx \\
\delta^+(x) &= \begin{cases} x+\frac{1}{255} & \text{if } x < 1\\ \infty & \text{if } x = 1 \end{cases} \\
\delta^-(x) &= \begin{cases} x-\frac{1}{255} & \text{if } x > -1\\ -\infty & \text{if } x = -1 \end{cases}
\end{aligned}
$$

::: en
When sampling, DDPM simply outputs the mean $\mu_\theta(x_1, 1)$ in this last step, without adding noise.

The second term is the main part of the training loss:
:::

::: zh
采样时，DDPM 在这最后一步直接输出均值 $\mu_\theta(x_1, 1)$，不加噪声。

第二项是训练损失的主要部分：
:::

$$
-\sum_{t=2}^T \int q(x_0, x_t) dx_0 dx_t D_{KL}(q(x_{t-1}\mid x_0, x_t)\| p(x_{t-1}\mid x_t))
$$

::: en
Both $q(x_{t-1}\mid x_0, x_t)=N(\tilde \mu_t(x_t, x_0), \tilde \beta_t I)$ and $p(x_{t-1}\mid x_t)=N(\mu_\theta(x_t, t), \Sigma_\theta(x_t, t))$ are Gaussian. As we saw, $q(x_{t-1}\mid x_t)$ is intractable, but once it is conditioned on $x_0$, it becomes tractable and Bayes' Rule gives a closed form:
:::

::: zh
$q(x_{t-1}\mid x_0, x_t)=N(\tilde \mu_t(x_t, x_0), \tilde \beta_t I)$ 和 $p(x_{t-1}\mid x_t)=N(\mu_\theta(x_t, t), \Sigma_\theta(x_t, t))$ 都是高斯分布。前面说过 $q(x_{t-1}\mid x_t)$ 算不出来，但以 $x_0$ 为条件之后就可以了，贝叶斯公式给出闭式解：
:::

$$
q(x_{t-1}\mid x_{t}, x_0) = \frac{q(x_{t}\mid x_{t-1}, x_0) q(x_{t-1}\mid x_0)}{q(x_{t}\mid x_0)}
$$

::: en
All of $q(x_{t}\mid x_{t-1}, x_0)$, $q(x_{t-1}\mid x_0)$ and $q(x_{t}\mid x_0)$ are Gaussian densities we already know. The first one does not depend on $x_0$, i.e. $q(x_{t}\mid x_{t-1}, x_0) = q(x_{t}\mid x_{t-1})$, since $q$ is a Markov process. Every dimension is independent, so we write them for one dimension:
:::

::: zh
$q(x_{t}\mid x_{t-1}, x_0)$、$q(x_{t-1}\mid x_0)$ 和 $q(x_{t}\mid x_0)$ 都是已知的高斯密度。因为 $q$ 是马尔可夫过程，第一个其实不依赖 $x_0$，即 $q(x_{t}\mid x_{t-1}, x_0) = q(x_{t}\mid x_{t-1})$。各个维度相互独立，所以只写一维的形式：
:::

$$
\begin{aligned}
q(x_{t}\mid x_{t-1}, x_0) &= \frac{1}{\sqrt{2\pi \beta_t}} \exp \big(-\frac{(x_t - \sqrt{1-\beta_t}x_{t-1})^2}{2\beta_t} \big)\\
q(x_t\mid x_0)&=\frac{1}{\sqrt{2\pi (1-\bar \alpha_t)}}\exp \big(-\frac{(x_t - \sqrt{\bar \alpha_t}x_0)^2}{2(1-\bar \alpha_t)}\big)\\
q(x_{t-1}\mid x_0)&=\frac{1}{\sqrt{2\pi (1-\bar \alpha_{t-1})}}\exp \big(-\frac{(x_{t-1} - \sqrt{\bar \alpha_{t-1}}x_0)^2}{2(1-\bar \alpha_{t-1})} \big)
\end{aligned}
$$

::: en
We want $\tilde \mu_t(x_t, x_0)$ and $\tilde \beta_t$, the mean and the variance of the Gaussian $q(x_{t-1} \mid x_t, x_0)$. Its density has the same form as any Gaussian:
:::

::: zh
我们要求的是 $\tilde \mu_t(x_t, x_0)$ 和 $\tilde \beta_t$，也就是高斯分布 $q(x_{t-1} \mid x_t, x_0)$ 的均值和方差。它的密度和任何高斯分布的形式一样：
:::

$$
q(x_{t-1}\mid x_{t}, x_0) = \frac{1}{\sqrt{2\pi \tilde \beta_t}} \exp \big( -\frac{(x_{t-1} - \tilde \mu_t(x_t, x_0))^2}{2 \tilde \beta_t} \big)
$$

::: en
Putting the three densities into Bayes' Rule and collecting the terms in $x_{t-1}$, we get:
:::

::: zh
把三个密度代入贝叶斯公式，按 $x_{t-1}$ 整理各项，得到：
:::

$$
\begin{aligned}
q(x_{t-1} \vert x_t, x_0)
&= \frac{q(x_t \vert x_{t-1}, x_0) q(x_{t-1} \vert x_0) }{ q(x_t \vert x_0) } \\
&\propto \exp \Big(-\frac{1}{2} \big(\frac{(x_t - \sqrt{\alpha_t} x_{t-1})^2}{\beta_t} + \frac{(x_{t-1} - \sqrt{\bar{\alpha}_{t-1}} x_0)^2}{1-\bar{\alpha}_{t-1}} - \frac{(x_t - \sqrt{\bar{\alpha}_t} x_0)^2}{1-\bar{\alpha}_t} \big) \Big) \\
&= \exp \Big(-\frac{1}{2} \big(\frac{x_t^2 - 2\sqrt{\alpha_t} x_t \textcolor{blue}{x_{t-1}} + \alpha_t \textcolor{red}{x_{t-1}^2} }{\beta_t} + \frac{ \textcolor{red}{x_{t-1}^2} - 2 \sqrt{\bar{\alpha}_{t-1}} x_0 \textcolor{blue}{x_{t-1}} + \bar{\alpha}_{t-1} x_0^2 }{1-\bar{\alpha}_{t-1}} - \frac{(x_t - \sqrt{\bar{\alpha}_t} x_0)^2}{1-\bar{\alpha}_t} \big) \Big) \\
&= \exp\Big( -\frac{1}{2} \big( \textcolor{red}{(\frac{\alpha_t}{\beta_t} + \frac{1}{1 - \bar{\alpha}_{t-1}})} x_{t-1}^2 - \textcolor{blue}{(\frac{2\sqrt{\alpha_t}}{\beta_t} x_t + \frac{2\sqrt{\bar{\alpha}_{t-1}}}{1 - \bar{\alpha}_{t-1}} x_0)} x_{t-1}  + C(x_t, x_0) \big) \Big)
\end{aligned}
$$

::: en
Comparing this with the Gaussian form above, the coefficient of $x_{t-1}^2$ gives the variance and the coefficient of $x_{t-1}$ gives the mean:
:::

::: zh
和上面的高斯形式对照，$x_{t-1}^2$ 的系数给出方差，$x_{t-1}$ 的系数给出均值：
:::

$$
\begin{aligned}
\tilde{\beta}_t
&= 1/(\frac{\alpha_t}{\beta_t} + \frac{1}{1 - \bar{\alpha}_{t-1}})
= 1/(\frac{\alpha_t - \bar{\alpha}_t + \beta_t}{\beta_t(1 - \bar{\alpha}_{t-1})})
= \textcolor{green}{\frac{1 - \bar{\alpha}_{t-1}}{1 - \bar{\alpha}_t} \cdot \beta_t} \\
\tilde{\mu}_t (x_t, x_0)
&= (\frac{\sqrt{\alpha_t}}{\beta_t} x_t + \frac{\sqrt{\bar{\alpha}_{t-1} }}{1 - \bar{\alpha}_{t-1}} x_0)/(\frac{\alpha_t}{\beta_t} + \frac{1}{1 - \bar{\alpha}_{t-1}}) \\
&= (\frac{\sqrt{\alpha_t}}{\beta_t} x_t + \frac{\sqrt{\bar{\alpha}_{t-1} }}{1 - \bar{\alpha}_{t-1}} x_0) \textcolor{green}{\frac{1 - \bar{\alpha}_{t-1}}{1 - \bar{\alpha}_t} \cdot \beta_t} \\
&= \frac{\sqrt{\alpha_t}(1 - \bar{\alpha}_{t-1})}{1 - \bar{\alpha}_t} x_t + \frac{\sqrt{\bar{\alpha}_{t-1}}\beta_t}{1 - \bar{\alpha}_t} x_0
\end{aligned}
$$

::: en
From $x_t = \sqrt{\bar \alpha_t} x_0 + \sqrt{1 - \bar \alpha_t}\epsilon$, we can write $x_0$ in terms of $x_t$ and $\epsilon$, and replace it:
:::

::: zh
由 $x_t = \sqrt{\bar \alpha_t} x_0 + \sqrt{1 - \bar \alpha_t}\epsilon$，可以用 $x_t$ 和 $\epsilon$ 表示 $x_0$，代入得到：
:::

$$
\begin{aligned}
x_0 &= \frac{x_t - \sqrt{1 - \bar \alpha_t}\epsilon}{\sqrt{\bar \alpha_t}}\\
\tilde{\mu}_t (x_t, x_0)&=\frac{\sqrt{\alpha_t}(1 - \bar{\alpha}_{t-1})}{1 - \bar{\alpha}_t} x_t + \frac{\sqrt{\bar{\alpha}_{t-1}}\beta_t}{1 - \bar{\alpha}_t} \frac{x_t - \sqrt{1 - \bar \alpha_t}\epsilon}{\sqrt{\bar \alpha_t}}\\
&=\frac{1}{\sqrt{\alpha_t}}(x_t - \frac{1-\alpha_t}{\sqrt{1-\bar \alpha_t}}\epsilon)
\end{aligned}
$$

::: en
Now, we derive the final loss from the second term. DDPM does not learn the covariance but fixes it to $\Sigma_\theta(x_t, t) = \sigma_t^2 I$, with $\sigma_t^2 = \beta_t$ as one choice. The KL divergence between two Gaussians then comes down to the distance between their means. For one time step $t$, with a constant $C$ that does not depend on $\theta$:
:::

::: zh
现在从第二项推导最终的损失。DDPM 不学习协方差，而是把它固定为 $\Sigma_\theta(x_t, t) = \sigma_t^2 I$，$\sigma_t^2 = \beta_t$ 是其中一种取法。这时两个高斯分布的 KL 散度就归结为均值之间的距离。对某个时刻 $t$，常数 $C$ 与 $\theta$ 无关：
:::

$$
L = E_{x_0 \sim q(x_0), \epsilon \sim N(0, I)}\big[\frac{1}{2\sigma_t^2} \| \mu_\theta(x_t, t) - \tilde{\mu}_t (x_t, x_0) \| ^2\big] + C
$$

::: en
Since we have $x_t$ during training, we write $\mu_\theta(x_t, t)$ in the same form as $\tilde{\mu}_t (x_t, x_0)$, so that the network only has to predict the noise $\epsilon$:
:::

::: zh
训练时 $x_t$ 是已知的，所以把 $\mu_\theta(x_t, t)$ 写成和 $\tilde{\mu}_t (x_t, x_0)$ 一样的形式，网络只需要预测噪声 $\epsilon$：
:::

$$
\mu_\theta(x_t, t) = \frac{1}{\sqrt{\alpha_t}}(x_t - \frac{1-\alpha_t}{\sqrt{1-\bar \alpha_t}}\epsilon_\theta(x_t, t))
$$

::: en
The loss becomes:
:::

::: zh
损失变成：
:::

$$
\begin{aligned}
L &= E_{x_0 \sim q(x_0), \epsilon \sim N(0, I)} \big[ \frac{1}{2\sigma_t^2} \| \frac{1}{\sqrt{\alpha_t}}(x_t - \frac{1-\alpha_t}{\sqrt{1-\bar \alpha_t}}\epsilon_\theta(x_t, t)) - \frac{1}{\sqrt{\alpha_t}}(x_t - \frac{1-\alpha_t}{\sqrt{1-\bar \alpha_t}}\epsilon)\| ^2 \big] + C\\
&=E_{x_0 \sim q(x_0), \epsilon \sim N(0, I)} \big[ \frac{(1-\alpha_t)^2}{2\alpha_t(1-\bar\alpha_t)\sigma_t^2} \| \epsilon_\theta(x_t, t) - \epsilon\| ^2 \big] + C\\
&=E_{x_0 \sim q(x_0), \epsilon \sim N(0, I)} \big[ \frac{(1-\alpha_t)^2}{2\alpha_t(1-\bar\alpha_t)\sigma_t^2} \| \epsilon_\theta(\sqrt{\bar \alpha_t} x_0 + \sqrt{1 - \bar \alpha_t}\epsilon, t) - \epsilon\| ^2 \big] + C
\end{aligned}
$$

::: en
DDPM drops the weight in front, which depends on $t$, and samples $t$ uniformly from $1$ to $T$. They find that this simpler loss gives better sample quality:
:::

::: zh
DDPM 去掉了前面随 $t$ 变化的权重，并从 $1$ 到 $T$ 均匀采样 $t$。他们发现，这个更简单的损失得到的样本质量更好：
:::

$$
\begin{aligned}
L_{simple} &= E_{t, x_0, \epsilon} \big[ \| \epsilon_\theta(x_t, t) - \epsilon\| ^2 \big]\\
&=E_{t, x_0, \epsilon} \big[ \| \epsilon_\theta(\sqrt{\bar \alpha_t} x_0 + \sqrt{1 - \bar \alpha_t}\epsilon, t) - \epsilon\| ^2 \big]
\end{aligned}
$$

::: refs
sohl: Jascha Sohl-Dickstein, Eric A. Weiss, Niru Maheswaranathan, Surya Ganguli. [Deep Unsupervised Learning using Nonequilibrium Thermodynamics](https://arxiv.org/abs/1503.03585). ICML 2015.
ddpm: Jonathan Ho, Ajay Jain, Pieter Abbeel. [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239). NeurIPS 2020.
lil: Lilian Weng. [What are Diffusion Models?](https://lilianweng.github.io/posts/2021-07-11-diffusion-models/) Lil'Log, 2021.
:::
