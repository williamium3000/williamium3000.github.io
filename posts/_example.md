---
title: English title
title_zh: 中文标题
date: 2027-01-31
venue: iclr27
tags: agents, notes
authors: William Yijiang Li | https://williamium3000.github.io/; Second Author
affiliations: University of California San Diego | ucsd_seal.png; Second University
links: Paper | https://arxiv.org/abs/2006.11239; Code | https://github.com/williamium3000
summary: One sentence in English, shown under the title and in the list.
summary_zh: 一句中文简介，显示在标题下面和列表里。
thumb: generative-taxonomy.svg
draft: true
---

<!--
怎样加一篇新文章。只看这个文件就够了。
这个文件的名字以 _ 开头，所以不会出现在网站上。下面的正文把每种内容都用了一遍，可以直接照抄。

一、步骤
1. 新建 posts/<英文短名>.md，网址就是 /blog/<英文短名>/。照这个文件写，用不到的部分删掉。
2. 第一次使用先装依赖：cd tools/blog && npm ci
3. 预览：node tools/blog/build.mjs --preview /tmp/preview，然后打开 /tmp/preview/index.html#<英文短名>。
   所有文章都在这一个文件里，草稿也会显示。
   检查中英文、深浅色、手机宽度，公式有没有红色的报错。
4. 定稿后删掉 draft 那一行，运行 node tools/blog/build.mjs，它会更新 blog/ 里的网页。
   blog/assets/ 是手写的样式、脚本和素材，其余的 .html 都是生成的，不要手改。
5. 把 posts/ 和 blog/ 一起提交。推到 main 就会上线，所以推之前先问 William。
删文章时，同时删掉 posts/<短名>.md 和 blog/<短名>/，再运行一次第 4 步的命令。

二、开头的字段（每行一个"名字: 值"，不加引号）
必填：title、date（YYYY-MM-DD）、summary。其余用不到就整行删掉。
venue    中稿的会议或期刊，小写加两位年份，如 iclr27。没中稿就删掉。
tags     主题，小写，多用缩写，逗号分开。先看其他文章用过哪些，尽量沿用，都不合适再加新的。学习笔记加 notes。
authors  "名字 | 网址"，用分号分开，网址可省。不写就是 William 一个人。BibTeX 会自动生成。
affiliations  "单位 | 图标"，图标是 images/ 里的方形图，可省。不写就是 UCSD。
links    标题下的按钮，"名字 | 网址"。Paper、Code、Models、Data、Original 有专门的图标和中文名。
thumb    列表右边的小图，放在 blog/assets/ 里。
updated  更新日期，格式和 date 一样。
draft: true  表示草稿，正式生成时会跳过。

三、正文
中英文都要写：英文放在 "::: en" 里，中文放在 "::: zh" 里，标题也写在里面，两边的结构要一致。
公式、图、表这类两种语言共用的内容放在外面，只写一遍，所以一篇文章通常是 en、zh、公式、en、zh、公式这样交替。
每个块以单独一行 ::: 结束，块里不能再套块。
图和卡片里的短文字写成 "English || 中文"，|| 两边要有空格。
目录由 ## 和 ### 自动生成并编号。图也自动编号。
行内公式用 $...$，单独一行的公式用 $$...$$，多行时在里面用 \begin{aligned}。公式里的说明用 \textcolor{blue}{\text{...}}。
引用写 [@名字]，在文末的 "::: refs" 里给出对应条目。也可以只在文末列出参考文献，不必逐句引用。
链接到另一篇文章写 [标题](../短名/)。
素材都放在 blog/assets/。SVG 会直接嵌进页面，颜色用 currentColor 或 var(--pv-ink)、var(--pv-muted)、var(--pv-soft)、var(--pv-accent)，才能跟着深浅色变化。

四、视频（示例没有放文件，所以写在这里）
::: video
video: 文件名.mp4
image: 封面.jpg
English caption. || 中文说明。
:::
如果视频要分深浅色，就写 "video: 名字"（不带 .mp4），并准备 名字-light.mp4、名字-light.jpg、名字-dark.mp4、名字-dark.jpg。

五、自己写的互动图
在 blog/assets/figures.js 的 widgets 里加一个函数，名字就是 "::: widget 名字" 里的名字。
$$（查元素）、B（双语文字）、css（取主题颜色）、isZh（是不是中文）可以直接用。
函数往 el 里放内容，返回一个重画函数。换语言、换主题、改变宽度时会自动调用它。例如：
    square(el) {
      el.innerHTML = '<div class="bl-row"><input type="range" min="1" max="9" value="3" aria-label="n"><output></output></div>';
      const n = el.querySelector('input'), out = el.querySelector('output');
      const draw = () => { out.textContent = (isZh(el) ? '平方：' : 'Square: ') + n.value ** 2; };
      n.oninput = draw;
      return draw;
    },
文字较长时放在滑块下面另起一行，不然手机上滑块会被挤得很短。
然后在文章里写：
::: widget square
title: Square of a number || 一个数的平方
Drag to change n. || 拖动来改变 n。
:::
-->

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
Open with one short paragraph that says what the post is about. A citation looks like this [@ddpm].

## First section

### A formula

Text before a formula. Inline math is written as $x_0 \sim q(x)$.
:::

::: zh
开头用一小段说明这篇文章讲什么。引用是这样写的 [@ddpm]。

## 第一节

### 公式

公式前面的文字。行内公式写成 $x_0 \sim q(x)$。
:::

$$
\begin{aligned}
x_t &= \sqrt{\alpha_t}\, x_{t-1} + \sqrt{1-\alpha_t}\, \epsilon_t \\
&= \sqrt{\bar\alpha_t}\, x_0 + \sqrt{1-\bar\alpha_t}\, \epsilon \quad \textcolor{blue}{\text{(sum of Gaussians)}}
\end{aligned}
$$

::: en
### Code and tables

A row with bold text is highlighted.
:::

::: zh
### 代码和表格

有粗体的行会突出显示。
:::

```python
def add_noise(x0, a_bar, eps):
    return a_bar**0.5 * x0 + (1 - a_bar) ** 0.5 * eps
```

| Model | Steps | FID |
|---|--:|--:|
| A | 1000 | 5.1 |
| **B** | **50** | **4.7** |

::: en
## Figures

A chart needs only its numbers. The first column is the x axis, and every other column is a line, up to three. The x values are labels, placed at equal distances.
:::

::: zh
## 图

折线图只需要数据。第一列是横轴，其余每列是一条线，最多三条。横轴的值只当作标签，等距排列。
:::

::: chart line
title: Loss during training || 训练中的损失
sub: Made-up numbers || 虚构的数字
source: this example || 本示例
x: Steps || 步数
y: Loss || 损失
Both models improve. || 两个模型都在变好。
---
Steps || 步数,Small || 小模型,Large || 大模型
1k,0.92,0.95
2k,0.71,0.66
4k,0.60,0.48
8k,0.55,0.37
:::

::: image
image: generative-taxonomy.svg
source: [NIPS 2016 GAN tutorial](https://arxiv.org/abs/1701.00160) || [NIPS 2016 GAN 教程](https://arxiv.org/abs/1701.00160)
A picture with a caption. PNG and JPG files work too. || 带说明的图片，也可以用 PNG 和 JPG。
:::

::: en
## Other blocks

A trace shows the steps of an agent. Lines that start with ">" are actions, and "!" marks a failure.
:::

::: zh
## 其他内容

运行记录用来展示智能体的步骤。“>” 开头的行是动作，“!” 开头的行表示失败。
:::

::: trace
title: One run || 一次运行
goal: Buy running shoes in size 9 || 买一双 9 码的跑鞋
> search("running shoes")
12 results || 12 个结果
! Out of steps. || 步数用完了。
:::

::: card
kicker: Linked page || 相关页面
title: Project page || 项目主页
url: https://williamium3000.github.io/
A card that links to a longer record. || 链接到更完整内容的卡片。
:::

::: refs
ddpm: Jonathan Ho, Ajay Jain, Pieter Abbeel. [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239). NeurIPS 2020.
:::
