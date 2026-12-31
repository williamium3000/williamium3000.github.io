---
title: Train more where few runs reach
date: 2026-12-29
tags: Agents, Post-training, Demo
summary: Past agent runs rarely contain the last steps of a task. Sampling those steps more often helps, at almost no cost to the rest.
source: CDUP and Frontier SFT Recipe, by Shuyao Xu | https://timxsy.com/blog/
links: Original | https://timxsy.com/cdup/; Code | https://github.com/Tim-Siu/cdup
thumb: upsampling
draft: true
---

::: post
image: thumb-upsampling.svg
This card holds one of your own posts on X, with its picture and a link to the original.
:::

::: widget film
The browser draws every frame live, so there is no video file. The dots are a sketch, not data.
:::

## The idea

### Runs are uneven

An agent's past runs are free training data, but they are uneven. Every run contains the first steps of a task, and very few contain the last ones [@xu]. A model trained on them practises the opening again and again and hardly ever sees the ending. The drift between what a model trains on and what it meets later is an old problem in imitation learning [@ross].

::: trace
title: A run that stops early
sub: Invented for this demo.
goal: Buy running shoes in size 9
> search("running shoes")
12 results
> open(result=3)
Trail shoe, sizes 8 to 11
> back()
12 results
! Out of steps. The size was never chosen.
:::

### Find the bottleneck

The fix in the original work is to find the first stage that few runs reach, then sample the steps from there onward more often while the total amount of training stays the same.

## Try it

::: widget upsampling
title: Few runs reach the end, so sample it more
sub: Drag the slider to change how often the late steps are sampled.
source: Reach rates from Figure 5 of the CDUP page (WebShop, Llama-3.2-3B)
Each square is an equal part of the training budget.
:::

::: chart line
title: What the late steps receive
sub: Point at the chart to read values, or switch to the table.
source: Computed from the sampling rule
x: Sampling rate of late steps
y: Share of training (%)
Each line starts from a different natural share of late steps.
---
rate,0.9% late,3% late,10% late
1×,0.9,3.0,10.0
2×,1.8,5.8,18.2
3×,2.7,8.5,25.0
4×,3.5,11.0,30.8
5×,4.4,13.4,35.7
6×,5.2,15.7,40.0
7×,6.0,17.8,43.8
8×,6.8,19.8,47.1
:::

## Keep the good runs

Sampling more only helps if the samples are good. Another common step is to check every output and keep the ones that meet all the requirements.

::: widget judge
title: Every check you add keeps fewer drawings
sub: Turn the checks on and off. Select a drawing to see its result.
source: Drawings generated for this demo
A kept drawing passes every check that is on.
:::

## Summary

| Sampling rate | Late steps | Early steps |
|---|--:|--:|
| 1× | 0.9% | 99.1% |
| 5× | 4.4% | 95.6% |
| **8×** | **6.8%** | **93.2%** |

Even at eight times the sampling rate, the late steps take a small part of the budget. That is why the change costs the early steps so little.

::: refs
xu: Shuyao Xu et al. [Environment-Free Learning from Agent Trajectories with Bottleneck Upsampling](https://timxsy.com/cdup/). 2026.
ross: Ross, Gordon and Bagnell. [A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning](https://arxiv.org/abs/1011.0686). 2011.
sft: Shuyao Xu. [Frontier SFT Recipe](https://timxsy.com/blog/frontier-sft/), the source of the checking figure's idea. 2026.
:::
