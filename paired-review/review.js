"use strict";
const app = document.querySelector("#app");
const version = "paired-review-v2";
const params = new URLSearchParams(location.hash.slice(1));
const batch = "full";
const secret = params.get("key");
let packet, state, storageKey, evidenceListeners, canSave = true;
const sentences = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh", {granularity:"sentence"}) : null;
const values = [["1", "完整 · 1"], ["0.5", "部分 · 0.5"], ["0", "缺失或错误 · 0"], ["unsure", "无法判断"]];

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
  return {session:crypto.randomUUID(), started:false, cursor:0, records:{}, notes:{},
    order:items.map(i => i.id), left:Object.fromEntries(items.map((i,n) => [i.id, firstSides[n]]))};
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { canSave = false; }
}
function itemAt(n) { return packet.items.find(i => i.id === state.order[n]); }
function row(point, response) {
  const scores = state.records[point.id] ??= {};
  return scores[response.id] ??= {score:""};
}
function shown(item) { return state.left[item.id] ? [...item.answers].reverse() : item.answers; }
function problem(item) {
  for (const [i, point] of item.points.entries()) {
    for (const [side, a] of shown(item).entries()) {
      if (!state.records[point.id]?.[a.id]?.score) {
        return {message:"请为两份解释各选一个分数。拿不准时可选「无法判断」。", target:`score-${i}-${side}`};
      }
    }
  }
  return null;
}
function doneCount() { return packet.items.filter(i => !problem(i)).length; }
function jump(n) { state.cursor = n; save(); render(); window.scrollTo(0,0); }
function guide() {
  return el("div", {class:"rule"},
    el("p", {}, "1 分 · 解释清楚了这个要点的核心联系。"),
    el("p", {}, "0.5 分 · 部分正确，关键联系没说完整，或正确解释混在并列猜测中。"),
    el("p", {}, "0 分 · 漏掉了这个要点、解释错误，或只给出笼统标签。"),
    el("p", {}, "无法判断 · 拿不准即可选择。"));
}
function intro() {
  app.replaceChildren(el("section", {class:"panel welcome"},
    el("h1", {}, "配对盲评"),
    el("p", {}, "阅读原始材料，按给出的要点为两份解释各选一个分数。两份解释可以同分。只选分数即可完成，原文标记和备注都选填。"),
    el("p", {class:"muted"}, `全部 ${packet.items.length} 题，${packet.items.reduce((n,i) => n+i.points.length,0)} 个评分点。请独立作答，按实际内容评分。`),
    guide()));
  const startButton = button("开始评审", () => {
    state.started = true; save(); render(); window.scrollTo(0,0);
  }, "primary");
  app.firstElementChild.append(startButton,
    el("p", {class:"note muted"}, "可分多次完成，进度保存在当前浏览器。评完全部题目后，请下载一份评分文件并私下回传。"));
}
function selectedRange(text) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!text.contains(range.startContainer) || !text.contains(range.endContainer)) return null;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(text);
  prefix.setEnd(range.startContainer, range.startOffset);
  const excerpt = range.toString();
  const trimmed = excerpt.trim();
  if (!trimmed) return null;
  const start = prefix.toString().length + excerpt.length - excerpt.trimStart().length;
  return {start, end:start + trimmed.length};
}
function answerCard(a, side, points) {
  const text = el("p", {class:"answer-text"});
  let point = points[0], pending = null;
  const status = el("p", {class:"evidence-status", role:"status"});
  const controls = el("div", {class:"controls"});
  const tools = el("details", {class:"evidence-tools"}, el("summary", {}, "标记原文（选填）"));
  const chunks = Array.from(a.text.matchAll(/[^\n]+|\n+/gu)).flatMap(line => {
    if (sentences) {
      return Array.from(sentences.segment(line[0]), s => ({text:s.segment, start:line.index+s.index}));
    }
    return Array.from(line[0].matchAll(/[^。！？!?…]+[。！？!?…]*|[。！？!?…]+/gu),
      s => ({text:s[0], start:line.index+s.index}));
  });

  function storedRange() {
    const entry = row(point,a);
    if (!entry.evidence) return null;
    const start = Number.isInteger(entry.evidenceStart) && a.text.startsWith(entry.evidence,entry.evidenceStart)
      ? entry.evidenceStart : a.text.indexOf(entry.evidence);
    return start < 0 ? null : {start, end:start + entry.evidence.length};
  }
  function store(range) {
    const entry = row(point,a);
    entry.evidence = range ? a.text.slice(range.start,range.end) : "";
    entry.evidenceStart = range?.start ?? null;
    pending = null;
    selectionButton.disabled = true;
    window.getSelection()?.removeAllRanges();
    save();
    paint();
  }
  const selectionButton = button("保存选中文字", () => {
    const range = selectedRange(text) ?? pending;
    if (range) store(range);
  },"quiet");
  selectionButton.disabled = true;
  selectionButton.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") e.preventDefault();
  });
  const clear = button("清除标记", () => store(null),"quiet");
  controls.append(selectionButton, clear);

  const targetCriterion = el("p", {class:"evidence-criterion"});
  if (points.length > 1) {
    const choice = el("select", {"aria-label":`${side}的标记对应要点`},
      ...points.map((p,i) => el("option",{value:p.id},`要点 ${i+1}`)));
    choice.addEventListener("change",() => {
      point = points.find(p => p.id === choice.value);
      pending = null;
      selectionButton.disabled = true;
      window.getSelection()?.removeAllRanges();
      paint();
    });
    tools.append(el("label", {class:"evidence-target"},"标记对应",choice),targetCriterion);
  }
  tools.append(el("p",{class:"evidence-help"},"点一句可标记整句，也可以选中词语后保存。每个要点可留一段。"),
    controls,status);

  function paint() {
    const range = storedRange();
    clear.disabled = !range;
    status.textContent = range ? "已标记一段原文。" : "";
    targetCriterion.textContent = point.criterion;
    for (const node of text.children) {
      const index = Number(node.dataset.index);
      const chunk = chunks[index];
      const low = range ? Math.max(0,range.start-chunk.start) : 0;
      const high = range ? Math.min(chunk.text.length,range.end-chunk.start) : 0;
      node.replaceChildren(...(low < high ? [
        chunk.text.slice(0,low),el("mark",{},chunk.text.slice(low,high)),chunk.text.slice(high)
      ] : [chunk.text]));
      if (tools.open) node.setAttribute("aria-pressed",String(low < high));
      else node.removeAttribute("aria-pressed");
    }
  }
  text.append(...chunks.map((chunk,i) => {
    if (!chunk.text.trim()) return document.createTextNode(chunk.text);
    const node = el("span", {"data-index":i, class:"sentence"});
    const choose = () => {
      if (!tools.open || selectedRange(text)) return;
      const start = chunk.start + chunk.text.length - chunk.text.trimStart().length;
      const end = start + chunk.text.trim().length;
      const current = storedRange();
      store(current?.start === start && current.end === end ? null : {start,end});
    };
    node.addEventListener("click",choose);
    node.addEventListener("keydown", e => {
      if (tools.open && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); choose();
      }
    });
    return node;
  }));
  tools.addEventListener("toggle",() => {
    for (const node of text.children) {
      if (tools.open) { node.setAttribute("role","button"); node.tabIndex = 0; }
      else { node.removeAttribute("role"); node.removeAttribute("tabindex"); }
    }
    text.classList.toggle("marking",tools.open);
    paint();
  });
  document.addEventListener("selectionchange", () => {
    if (!tools.open) return;
    const range = selectedRange(text);
    if (range) {
      pending = range;
      selectionButton.disabled = false;
    }
  }, {signal:evidenceListeners.signal});
  paint();
  return el("article", {class:"panel answer"},
    el("h2", {class:"answer-label"}, side), tools, text);
}
function scoreField(p, i, response, j, position) {
  const entry = row(p,response);
  const scoreName = `score-${i}-${j}`;
  const caption = el("legend", {}, position);
  const options = el("div", {class:"options", id:scoreName, tabindex:"-1"});
  for (const [score, explanation] of values) {
    const input = el("input", {type:"radio", name:scoreName, value:score, "aria-label":`${position}，${explanation}`});
    input.checked = entry.score === score;
    input.addEventListener("change", () => {
      entry.score = score; updateProgress(); save();
    });
    options.append(el("label", {class:"option", title:explanation}, input,
      el("span", {}, explanation)));
  }
  return el("fieldset", {}, caption, options);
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
        evidence:r.evidence ?? "",
        note:state.notes?.[point.id]?.trim() ?? ""};
    }));
  });
  const result = {schema_version:version, batch, reviewer:"E01", session:state.session,
    exported_at:new Date().toISOString(), judgments};
  const href = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));
  const link = el("a",{href, download:"blind-review-E01.json"});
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
  evidenceListeners?.abort();
  evidenceListeners = new AbortController();
  if (!state.started) { intro(); return; }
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
    el("div",{class:"item-grid"},answerCard(options[0],"解释 A",item.points),answerCard(options[1],"解释 B",item.points)),
    el("details",{class:"help"},el("summary",{},"查看评分规则"),guide()),
    ...scoreSections,
    el("p",{id:"status",class:"status",role:"status"},canSave ? "" : "浏览器无法保存进度，请在关闭页面之前下载评分。"),
    el("div",{class:"actions"},previous,next));
  updateProgress(); heading.focus({preventScroll:true});
}
async function start() {
  if (!/^[A-Za-z0-9_-]{43}$/.test(secret ?? "")) {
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
    const decompressed = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
    packet = await new Response(decompressed).json();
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
