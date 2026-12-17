// 본문은 줄의 나열이다: p(본문), h2(제목), h3(소제목), ul > li(목록).
// 브라우저의 줄 서식 명령은 태그를 겹쳐 쌓아서, 줄 모양은 직접 바꾼다.
export type LineType = "p" | "h2" | "h3" | "li";

const BLOCKS = ["P", "DIV", "H2", "H3", "UL"];

/** 줄에 담기지 않은 글자를 p로 감싼다. */
function wrapLooseText(root: HTMLElement) {
  let line: HTMLElement | null = null;
  for (const node of Array.from(root.childNodes)) {
    if (node instanceof Element && BLOCKS.includes(node.tagName)) {
      line = null;
      continue;
    }
    if (!line) {
      line = document.createElement("p");
      root.insertBefore(line, node);
    }
    line.append(node);
  }
  if (!root.firstChild) {
    root.innerHTML = "<p><br></p>";
  }
}

const allLines = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("p,div,h2,h3,li")).filter(
    (line) => !line.querySelector("p,div,h2,h3,ul"),
  );

/** 커서나 선택 영역이 걸친 줄 */
export function selectedLines(root: HTMLElement) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return [];
  const range = selection.getRangeAt(0);
  const lines = allLines(root);
  const holding = lines.filter((line) => line.contains(range.startContainer));
  if (range.collapsed && holding.length) return holding;
  return lines.filter((line) => range.intersectsNode(line));
}

export function lineType(line: HTMLElement | undefined): LineType {
  const tag = line?.tagName;
  return tag === "H2" ? "h2" : tag === "H3" ? "h3" : tag === "LI" ? "li" : "p";
}

function replaceLine(root: HTMLElement, line: HTMLElement, type: LineType) {
  const next = document.createElement(type);
  next.append(...Array.from(line.childNodes));
  // 브라우저가 붙인 임시 글자 모양은 걷어 낸다.
  next.querySelectorAll("span,font").forEach((el) => el.replaceWith(...Array.from(el.childNodes)));
  if (type === "h2" || type === "h3") {
    next.querySelectorAll("b,strong").forEach((el) => el.replaceWith(...Array.from(el.childNodes)));
  }
  if (!next.textContent && !next.querySelector("br")) next.append(document.createElement("br"));

  const list = line.tagName === "LI" ? line.parentElement! : null;
  if (list) {
    if (type === "li") {
      line.replaceWith(next);
      return next;
    }
    // 목록 가운데 줄을 빼면 목록을 둘로 나눈다.
    const rest = document.createElement("ul");
    while (line.nextSibling) rest.append(line.nextSibling);
    line.remove();
    list.after(next);
    if (rest.childNodes.length) next.after(rest);
    if (!list.childNodes.length) list.remove();
    return next;
  }

  if (type !== "li") {
    line.replaceWith(next);
    return next;
  }

  const ul = document.createElement("ul");
  ul.append(next);
  line.replaceWith(ul);
  const before = ul.previousElementSibling;
  const target = before?.tagName === "UL" ? before : ul;
  if (target !== ul) {
    target.append(next);
    ul.remove();
  }
  const after = target.nextElementSibling;
  if (after?.tagName === "UL") {
    target.append(...Array.from(after.childNodes));
    after.remove();
  }
  return next;
}

/** 커서 위치를 지키면서 선택한 줄의 모양을 바꾼다. */
export function setLineType(root: HTMLElement, type: LineType) {
  const selection = window.getSelection()!;
  // 감싸거나 옮기면 커서가 풀리므로 먼저 기억해 둔다.
  let { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
  wrapLooseText(root);
  if (anchorNode && anchorNode !== root && root.contains(anchorNode)) {
    selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode!, focusOffset);
  } else {
    const first = allLines(root)[0];
    anchorNode = focusNode = first;
    anchorOffset = focusOffset = 0;
    selection.collapse(first, 0);
  }

  const moved = new Map<Node, Node>();
  for (const line of selectedLines(root)) moved.set(line, replaceLine(root, line, type));

  const restore = (node: Node) => moved.get(node) ?? node;
  const anchor = restore(anchorNode!);
  const focus = restore(focusNode!);
  if (root.contains(anchor) && root.contains(focus)) {
    selection.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset);
  }
}
