---
layout: profile
title: "Algha_Porthos 的学术简介"
lang: zh-CN
section: cv
permalink: /Intro_Chinese.html
---
<header class="cv-header">
  <div class="cv-header-copy">
    <h1>{{ page.title | escape }}</h1>
    <div class="actions">
      <a class="button primary" href="mailto:fujl26@mails.tsinghua.edu.cn">电子邮件</a>
      <a href="/research_statement">研究陈述（建设中）</a>
    </div>
  </div>
  {% include cv-photo.html %}
</header>

<nav class="section-nav" aria-label="简历目录">
  <a href="#education">教育背景</a>
  <a href="#research">科研与实习</a>
  <a href="#service">学生工作与公共事务</a>
  <a href="#skills">竞赛与技能</a>
</nav>

## 教育背景
{: #education }

- **清华大学深圳国际研究生院**，电子信息硕士（2026–2028，预计）。
- **中南大学**，交通设备与控制工程本科（2022–2026）。专业排名 2/29，均分 92.15/100。曾获国家奖学金、校一等奖学金、企业奖学金、校优秀学生和优秀毕业生。
- **杭州学军中学（西溪校区）**（2019–2022）。2017–2021 年参加信友队信息学竞赛训练，多次获 NOIP 和 CSP 一、二等奖。

## 科研与实习
{: #research }

<article class="research-entry" aria-labelledby="project-1">
<h3 id="project-1">深圳清华大学研究院超滑技术研究所 · 有刷电机部</h3>

<div markdown="1">

科研实习（2025 年 6–12 月），研究生阶段科研（2026 年 5 月至今）。

- 优化单晶石墨图像拼接算法以降低拼接误差，研究位移台的自动化与标准化控制。提出用 3D 打印环形灯具照亮石墨片晶界，方案被采用。
- 开发基于计算机视觉和 RS-485 控制的电机后端盖自动拨刷装置，用于调整有刷电机刷针压力。
- 参与连杆与直驱方案的灵巧手开发，负责 3D 建模、手势跟随算法和电机减速箱设计（进行中）。

</div>
</article>

<article class="research-entry" aria-labelledby="project-2">
<h3 id="project-2">微分智飞 · 大脑组算法实习生（2026 年 2–5 月）</h3>

<div markdown="1">

搭建室内漫游视频的数据收集、清洗、分段、标注和质量评估流水线，为视频生成模型训练和三维高斯生成准备数据。相关研究见 [NavGen 预印本](https://arxiv.org/abs/2609.30770)。

</div>

<figure class="research-figure">
  <a href="/assets/images/research/navgen.webp">
    <img src="/assets/images/research/navgen.webp" width="1800" height="887" alt="NavGen 的数据生成与扩增流程" loading="lazy" decoding="async">
  </a>
  <figcaption>NavGen 的导航数据生成流程。 <a href="https://arxiv.org/html/2609.30770v1#S0.F1">Huang 等，NavGen，图 1</a></figcaption>
</figure>
</article>

<article class="research-entry" aria-labelledby="project-3">
<h3 id="project-3">北京大学信息技术高等研究院 · 彭一杰组（2025 年 11 月至 2026 年 1 月）</h3>

<div markdown="1">

搭建 MuJoCo 仿真环境，适配 14 自由度 ALOHA 固定式双臂机器人的数据，使其可用于不同环境和训练方法下的基础任务。期间学习模仿学习、随机梯度估计和鲁棒优化，并参与了 ICML 2026 论文 [OVLR: Efficient, Scalable, and Robust Training via Output-Level Variance-Reduced Likelihood Ratio](https://proceedings.mlr.press/v306/zou26l.html)。

</div>

<figure class="research-figure">
  <a href="/assets/images/research/ovlr.webp">
    <img src="/assets/images/research/ovlr.webp" width="1538" height="496" alt="反向传播、传统似然比估计和 OVLR 的对照示意" loading="lazy" decoding="async">
  </a>
  <figcaption>三种梯度估计方法的对照。 <a href="https://raw.githubusercontent.com/mlresearch/v306/main/assets/zou26l/zou26l.pdf#page=3">Zou 等，ICML 2026，图 1</a></figcaption>
</figure>
</article>

<article class="research-entry" aria-labelledby="project-4">
<h3 id="project-4">中南大学 · 本科科研训练</h3>

<div markdown="1">

参与 [*Object Retrieval for Visual Question Answering with Outside Knowledge*](https://arxiv.org/abs/2403.10798)（学生二作）。项目利用外部知识和大语言模型辅助视觉问答中的对象检索。我负责部分模型训练，并独立设计评测基准。

</div>

<figure class="research-figure">
  <a href="/assets/images/research/or-ok-vqa.webp">
    <img src="/assets/images/research/or-ok-vqa.webp" width="1800" height="1009" alt="通过检索相同球衣标志的照片，辅助判断图中足球运动员的位置" loading="lazy" decoding="async">
  </a>
  <figcaption>利用对象检索补充视觉问答所需的外部信息。 <a href="https://arxiv.org/html/2403.10798v2#S1.F1">Kan 等，OR-OK-VQA，图 1</a></figcaption>
</figure>
</article>

<article class="research-entry" aria-labelledby="project-5">
<h3 id="project-5">中国航发（株洲）· 涡轮盘轮缘保护装置</h3>

<div markdown="1">

设计适应不同工序尺寸差异的弹性硅胶护具，用于保护涡轮盘在转运和发货时的轮缘。负责模具设计、材料选择、说明文档和样品加工，样品获企业认可。

</div>
</article>

## 学生工作与公共事务
{: #service }

曾任院学生会宣传部副部长。2025 年 9 月，查阅湖南省相关收费文件后，就研究生推免报名费的适用范围向省发改委和省教育考试院提出建议。

## 竞赛与技能
{: #skills }

- **程序设计**。中南大学第 16、17、18 届程序设计竞赛一等奖，2024 年团体程序设计天梯赛个人三等奖。
- **工程与商业竞赛**。2025 年交通科技赛校级一等奖，任基于振动原理的铁路断轨检测项目队长。2025 年商业精英挑战赛创业模拟赛道一等奖。
- **编程与实验**。累计超过 2,000 小时的 C++、Python 编程和算法实践，熟悉 PyTorch、Hugging Face、Conda 和 Google Colab。使用 Codex 辅助调研、原型验证和实验，并复核工具产出。
- **英语**。CET-4 600 分，CET-6 523 分，具备学术英语读写和口语交流能力。
