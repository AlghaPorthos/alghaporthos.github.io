"use strict";
const app = document.querySelector("#app");
const version = "paired-review-v1";
const params = new URLSearchParams(location.hash.slice(1));
const batch = params.get("group");
const secret = params.get("key");
let packet, state, storageKey, canSave = true;
const values = [["0", "缺失或错误"], ["0.5", "部分解释"], ["1", "解释完整"], ["unsure", "无法判断"]];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "class") node.className = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}
function button(text, handler, classes = "") {
  const node = el("button", {type:"button", class:"btn " + classes}, text);
  node.addEventListener("click", handler);
  return node;
}
function randomOrder(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function fresh() {
  const items = randomOrder(packet.items);
  const firstSides = randomOrder(items.map((_, n) => n % 2));
  return {session:crypto.randomUUID(), alias:"", cursor:0, records:{}, notes:{},
    order:items.map(i => i.id), left:Object.fromEntries(items.map((i,n) => [i.id, firstSides[n]]))};
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { canSave = false; }
}
function itemAt(n) { return packet.items.find(i => i.id === state.order[n]); }
function row(point, response) {
  const scores = state.records[point.id] ??= {};
  return scores[response.id] ??= {score:"", evidence:""};
}
function shown(item) { return state.left[item.id] ? [...item.answers].reverse() : item.answers; }
function normalize(text) { return text.trim().replace(/\s+/g, ""); }
function issue(rating, text) {
  if (!rating?.score) return "请为两份解释各选一个分数。";
  if (rating.score === "0.5" || rating.score === "1") {
    const quote = normalize(rating.evidence);
    if (!quote || !normalize(text).includes(quote)) return "0.5 或 1 分需要填写该解释中的一段原文（最多 80 字）。";
  }
  return "";
}
function problem(item) {
  for (const [i, point] of item.points.entries()) {
    for (const [side, a] of shown(item).entries()) {
      const message = issue(state.records[point.id]?.[a.id], a.text);
      if (message) return {message, target: `score-${i}-${side}`};
    }
  }
  return null;
}
function doneCount() { return packet.items.filter(i => !problem(i)).length; }
function jump(n) { state.cursor = n; save(); render(); window.scrollTo(0,0); }
function guide() {
  return el("div", {class:"rule"},
    el("p", {}, "1 分 · 明确解释此要点的核心联系，语义等价即可。"),
    el("p", {}, "0.5 分 · 解释部分正确，但遗漏关键联系，或把正确解释混在多个并列猜测中。"),
    el("p", {}, "0 分 · 缺失、错误，或只说“反差”“双关”等泛泛标签。"),
    el("p", {}, "无法判断 · 素材缺失、背景不足，或你无法核验该要点。"));
}
function intro() {
  app.replaceChildren(el("section", {class:"panel welcome"},
    el("h1", {}, "配对盲评"),
    el("p", {}, "阅读一则笑话或梗图，按给出的要点分别为两份解释评分。两份解释可以同分。"),
    el("p", {class:"muted"}, `本组 ${packet.items.length} 题，${packet.items.reduce((n,i) => n+i.points.length,0)} 个评分点。请独立作答，按实际内容评分。`),
    guide()));
  const form = el("form");
  const field = el("input", {id:"alias", type:"text", required:"", maxlength:"24",
    placeholder:"例如 R01", autocomplete:"off", pattern:"[A-Za-z0-9_\\-]{2,24}"});
  form.append(el("label", {for:"alias", class:"field alias"}, "评审代号（使用组织者分配的代号）", field),
    el("button", {type:"submit", class:"btn primary"},"开始评审"),
    el("p", {class:"note muted"}, "进度保存在此浏览器。完成后请下载评分文件并私下回传给邀请人。"));
  form.addEventListener("submit", event => {
    event.preventDefault(); state.alias = field.value.trim(); save(); render(); window.scrollTo(0,0);
  });
  app.firstElementChild.append(form);
}
function answerCard(a, side) {
  return el("article", {class:"panel answer"},
    el("h2", {class:"answer-label"}, side),
    el("p", {class:"answer-text"}, a.text));
}
function scoreField(p, i, response, j, position) {
  const entry = row(p,response);
  const scoreName = `score-${i}-${j}`;
  const caption = el("legend", {}, position);
  const options = el("div", {class:"options", id:scoreName, tabindex:"-1"});
  const evidence = el("textarea", {maxlength:"80", rows:"2", placeholder:"粘贴能支持评分的原文"});
  evidence.value = entry.evidence;
  const evidenceLabel = el("label",{class:"field"},"原文依据（0.5 或 1 分必填）",evidence);
  const syncEvidence = () => {
    evidenceLabel.hidden = entry.score !== "0.5" && entry.score !== "1";
  };
  syncEvidence();
  for (const [score, explanation] of values) {
    const input = el("input", {type:"radio", name:scoreName, value:score, "aria-label":`${position}，${score === "unsure" ? explanation : score + " 分 · " + explanation}`});
    input.checked = entry.score === score;
    input.addEventListener("change", () => {
      entry.score = score; syncEvidence(); updateProgress(); save();
    });
    options.append(el("label", {class:"option", title:explanation}, input,
      el("span", {}, score === "unsure" ? explanation : score)));
  }
  evidence.addEventListener("input", () => { entry.evidence = evidence.value; updateProgress(); save(); });
  return el("fieldset", {}, caption, options, evidenceLabel);
}
function updateProgress() {
  const progress = document.querySelector("progress");
  if (!progress) return;
  const count = doneCount();
  progress.value = count;
  document.querySelector("#counter").textContent = `已完成 ${count} / ${packet.items.length} 题`;
  document.querySelectorAll(".jump").forEach((b,i) => b.classList.toggle("done",!problem(itemAt(i))));
}
function download() {
  const first = state.order.findIndex((_, i) => problem(itemAt(i)));
  if (first >= 0) {
    jump(first); activateProblem("请先完成全部题目。");
    return;
  }
  const judgments = state.order.flatMap((id,i) => {
    const item = itemAt(i);
    return item.points.flatMap(point => shown(item).map((a,index) => {
      const r = state.records[point.id][a.id];
      return {item_id:id, point_id:point.id, response_id:a.id, position:index ? "B":"A",
        score:r.score === "unsure" ? null : Number(r.score),
        evidence:["0.5","1"].includes(r.score) ? r.evidence.trim() : "",
        note:state.notes?.[point.id]?.trim() ?? ""};
    }));
  });
  const result = {schema_version:version, batch, reviewer:state.alias, session:state.session,
    exported_at:new Date().toISOString(), judgments};
  const href = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));
  const link = el("a",{href, download:`blind-review-${batch}-${state.alias}.json`});
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(href),1000);
  document.querySelector("#status").textContent = "已生成评分文件。请将 JSON 回传给邀请人。";
}
function activateProblem(prefix = "") {
  const p = problem(itemAt(state.cursor));
  if (!p) return false;
  document.querySelector("#status").textContent = [prefix,p.message].filter(Boolean).join(" ");
  document.getElementById(p.target)?.focus();
  return true;
}
function render() {
  if (!state.alias) { intro(); return; }
  const item = itemAt(state.cursor);
  const options = shown(item);
  const heading = el("h1", {tabindex:"-1"}, `第 ${state.cursor+1} 题 / 共 ${packet.items.length} 题`);
  const next = button(state.cursor === packet.items.length-1 ? "下载评分文件" : "下一题", () => {
    if (activateProblem()) return;
    if (state.cursor === packet.items.length-1) download(); else jump(state.cursor+1);
  }, "primary");
  const previous = button("上一题", () => jump(state.cursor-1));
  previous.disabled = state.cursor === 0;
  const scoreSections = item.points.map((p,i) => {
    const note = el("textarea",{rows:"2", maxlength:"300", placeholder:"如评分要点有歧义，或素材不足，请在此说明"});
    note.value = state.notes?.[p.id] ?? "";
    note.addEventListener("input", () => { (state.notes ??= {})[p.id] = note.value; save(); });
    return el("section", {class:"panel score-card"},
      el("h3", {}, `评分要点 ${i+1}`), el("p", {class:"criterion"}, p.criterion),
      el("div", {class:"score-grid"}, ...options.map((a,j) => scoreField(p,i,a,j,j ? "解释 B" : "解释 A"))),
      el("details",{class:"point-note"},el("summary",{},"添加备注（选填）"),note));
  });
  const material = el("section",{class:"panel"},el("h2",{},"原始材料"),el("p",{class:"material"},item.material));
  if (item.images.length) {
    const media = el("div",{class:"media"},...item.images.map((src,i) =>
      el("img",{src,alt:`原始材料附图 ${i+1}`,loading:"lazy"})));
    material.append(media);
    for (const img of media.children) {
      const btn = button("放大附图", () => {
        const dialog = el("dialog", {}, el("img",{src:img.src,alt:img.alt}));
        dialog.className = "image-dialog";
        dialog.prepend(button("关闭", () => dialog.close()));
        dialog.addEventListener("close",() => dialog.remove(),{once:true});
        document.body.append(dialog); dialog.showModal();
      });
      media.insertAdjacentElement("afterend",btn);
    }
  }
  const nav = el("details",{class:"help"},el("summary",{},"跳转题目"),
    el("div",{class:"jump-list"},...state.order.map((_,i) => {
      const b = button(String(i+1),()=>jump(i),"jump");
      b.setAttribute("aria-current",String(i === state.cursor));
      return b;
    })));
  app.replaceChildren(
    el("div",{class:"top"},el("div",{},heading,el("p",{class:"muted",id:"counter"})),
      button("下载评分文件",download)),
    el("div",{class:"progress-block"},el("progress",{max:packet.items.length,"aria-label":"评审进度"})),
    nav, material,
    el("div",{class:"item-grid"},answerCard(options[0],"解释 A"),answerCard(options[1],"解释 B")),
    el("details",{class:"help"},el("summary",{},"查看评分规则"),guide()),
    ...scoreSections,
    el("p",{id:"status",class:"status",role:"status"},canSave ? "" : "浏览器无法保存进度，请在关闭页面之前下载评分。"),
    el("div",{class:"actions"},previous,next));
  updateProgress(); heading.focus({preventScroll:true});
}
async function start() {
  if (!/^g[1-4]$/.test(batch ?? "") || !/^[A-Za-z0-9_-]{43}$/.test(secret ?? "")) {
    document.querySelector("#loading").textContent = "请通过组织者发给你的完整邀请链接打开本页。";
    return;
  }
  try {
    const keyBytes = Uint8Array.from(atob(secret.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw",keyBytes,"AES-GCM",false,["decrypt"]);
    const result = await fetch(`./${batch}.bin`);
    if (!result.ok) throw new Error("packet unavailable");
    const bytes = new Uint8Array(await result.arrayBuffer());
    const data = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),
      additionalData:new TextEncoder().encode(`${version}:${batch}`)},key,bytes.slice(12));
    packet = JSON.parse(new TextDecoder().decode(data));
    if (packet.version !== version || packet.batch !== batch) throw new Error("packet mismatch");
    const fingerprint = new Uint8Array(await crypto.subtle.digest("SHA-256",keyBytes));
    storageKey = `${version}:${batch}:${Array.from(fingerprint.slice(0,8),b=>b.toString(16).padStart(2,"0")).join("")}`;
    try { state = JSON.parse(localStorage.getItem(storageKey)); }
    catch { canSave = false; }
    state ??= fresh();
    render();
  } catch {
    document.querySelector("#loading").textContent = "无法打开这份评审材料。请检查网络，或向组织者索取完整邀请链接。";
  }
}
start();
