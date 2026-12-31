---
title: Train more where few runs reach
date: 2026-12-29
summary: Demo of an animated explainer with chapters and a figure with a slider.
source: CDUP, by Shuyao Xu and co-authors | https://timxsy.com/cdup/
links: Original | https://timxsy.com/cdup/
draft: true
---

::: widget film
Press a chapter to jump to it, or drag the bar. The browser draws every frame live, so there is no video file. The dots are a sketch, not data.
:::

## The idea

An agent's past runs are free training data, but they are uneven. Every run contains the first steps of a task, and very few contain the last ones. A model trained on them practises the opening again and again and hardly ever sees the ending.

The fix in the original work is to find the first stage that few runs reach, then sample the steps from there onward more often while the total amount of training stays the same.

## Try it

::: widget upsampling
Drag the slider to change how often the late steps are sampled. Each square is an equal part of the training budget. Reach rates are from Figure 5 of the original page (WebShop, Llama-3.2-3B).
:::

## What the slider shows

Even at eight times the sampling rate, the late steps take only a small part of the budget. That is why the change costs the early steps so little.
