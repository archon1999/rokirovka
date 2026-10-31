import { Chess } from "chess.js";

export interface VariationNode {
  id: string;
  parent: string | null;
  move: string;
  san: string;
  fen: string;
  ply: number;
  children: string[];
  comments: string[];
  nags: string[];
}
export interface VariationTree {
  nodes: Record<string, VariationNode>;
  cursor: string;
  choices: Record<string, string>;
  nextId: number;
}
const MAX_NODES = 3000;
const MAX_PLY = 600;

export function createTree(start = new Chess().fen()): VariationTree {
  const fen = new Chess(start).fen();
  return { nodes: { root: { id: "root", parent: null, move: "", san: "", fen, ply: 0, children: [], comments: [], nags: [] } }, cursor: "root", choices: {}, nextId: 1 };
}

export function nodePath(tree: VariationTree, id = tree.cursor): string[] {
  const path: string[] = [];
  for (let node: VariationNode | undefined = tree.nodes[id]; node; node = node.parent ? tree.nodes[node.parent] : undefined) path.unshift(node.id);
  return path;
}

export function selectNode(tree: VariationTree, id: string): VariationTree {
  if (!tree.nodes[id]) return tree;
  const choices = { ...tree.choices };
  const path = nodePath(tree, id);
  for (let i = 1; i < path.length; i++) choices[path[i - 1]] = path[i];
  return { ...tree, cursor: id, choices };
}

export function selectedPath(tree: VariationTree): string[] {
  const path = nodePath(tree);
  let node = tree.nodes[tree.cursor];
  while (node.children.length) {
    const next = node.children.includes(tree.choices[node.id]) ? tree.choices[node.id] : node.children[0];
    path.push(next);
    node = tree.nodes[next];
  }
  return path;
}

export function mainPath(tree: VariationTree): string[] {
  const path = ["root"];
  let node = tree.nodes.root;
  while (node.children[0]) { path.push(node.children[0]); node = tree.nodes[node.children[0]]; }
  return path;
}

function append(tree: VariationTree, parentId: string, move: string): string {
  const parent = tree.nodes[parentId];
  const board = new Chess(parent.fen);
  const played = board.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
  const existing = parent.children.find((id) => tree.nodes[id].move === played.lan);
  if (existing) return existing;
  if (tree.nextId > MAX_NODES || parent.ply >= MAX_PLY) throw new Error("Tahlil hajmi chegaraga yetdi. Variantlarni PGN sifatida saqlang va yangi doska oching.");
  const id = `n${tree.nextId++}`;
  tree.nodes[id] = { id, parent: parentId, move: played.lan, san: played.san, fen: board.fen(), ply: parent.ply + 1, children: [], comments: [], nags: [] };
  tree.nodes[parentId] = { ...parent, children: [...parent.children, id] };
  return id;
}

/** Add a continuation without replacing any existing sibling or descendant. */
export function addContinuation(tree: VariationTree, moves: string[], firstMove = false): VariationTree {
  const copy = { ...tree, nodes: { ...tree.nodes }, choices: { ...tree.choices } };
  let parent = copy.cursor;
  let first = parent;
  for (const [i, move] of moves.entries()) {
    const id = append(copy, parent, move);
    copy.choices[parent] = id;
    if (!i) first = id;
    parent = id;
  }
  copy.cursor = firstMove ? first : parent;
  return copy;
}

export function treeFromMoves(start: string, moves: string[], index = 0): VariationTree {
  const tree = addContinuation(createTree(start), moves);
  return selectNode(tree, mainPath(tree)[Math.max(0, Math.min(moves.length, index))]);
}

export function branchCount(tree: VariationTree) {
  return Object.values(tree.nodes).reduce((count, node) => count + Math.max(0, node.children.length - 1), 0);
}

/** Promote the chosen path without dropping the previous main line or its notes. */
export function promoteVariation(tree: VariationTree, id: string): VariationTree {
  if (!tree.nodes[id]) return tree;
  const nodes = { ...tree.nodes };
  const path = nodePath(tree, id);
  for (let i = 1; i < path.length; i++) {
    const parent = nodes[path[i - 1]], child = path[i];
    if (parent.children[0] !== child) nodes[parent.id] = { ...parent, children: [child, ...parent.children.filter((item) => item !== child)] };
  }
  return { ...tree, nodes };
}

export function removeContinuation(tree: VariationTree, id: string): VariationTree {
  const node = tree.nodes[id];
  if (!node?.parent) return tree;
  const removed = new Set<string>();
  const visit = (key: string) => { removed.add(key); tree.nodes[key].children.forEach(visit); };
  visit(id);
  const nodes = { ...tree.nodes }, choices = { ...tree.choices };
  removed.forEach((key) => delete nodes[key]);
  const parent = nodes[node.parent];
  nodes[parent.id] = { ...parent, children: parent.children.filter((key) => key !== id) };
  for (const [from, to] of Object.entries(choices)) if (removed.has(from) || removed.has(to)) delete choices[from];
  return selectNode({ ...tree, nodes, choices }, removed.has(tree.cursor) ? parent.id : tree.cursor);
}

export function annotateNode(tree: VariationTree, id: string, comment: string, nag: string): VariationTree {
  const node = tree.nodes[id];
  if (!node) return tree;
  const note = comment.replace(/[{}]/g, "").trim().slice(0, 1000);
  const nags = [...node.nags.filter((item) => !/^\$[1-6]$/.test(item)), ...(/^\$[1-6]$/.test(nag) && id !== "root" ? [nag] : [])];
  return { ...tree, nodes: { ...tree.nodes, [id]: { ...node, comments: note ? [note] : [], nags } } };
}

export function moveLabel(tree: VariationTree, id: string, forceNumber = false) {
  const node = tree.nodes[id];
  const fields = tree.nodes[node.parent!].fen.split(" ");
  return fields[1] === "w" ? `${fields[5]}.` : forceNumber ? `${fields[5]}...` : "";
}

const annotationNags: Record<string, string> = { "!": "$1", "?": "$2", "!!": "$3", "??": "$4", "!?": "$5", "?!": "$6" };

/** The server validates the PGN; retain its RAVs and annotations on the client. */
export function treeFromPgn(text: string, start: string, expectedMoves: string[]): VariationTree {
  if (text.length > 100000) throw new Error("PGN matni juda katta.");
  const tree = createTree(start);
  const stack: string[] = [];
  let cursor = "root";
  const tokens = text.replace(/^\uFEFF/, "").match(/\[(?:[^"\]\\]|\\.|"(?:\\.|[^"\\])*")*\]|\{[^}]*\}|;[^\r\n]*|[()]|[^\s(){}\[;]+|[{}\[]/g) || [];
  for (let token of tokens) {
    if (token.startsWith("[")) { if (!token.endsWith("]")) throw new Error("PGN sarlavhasi yopilmagan."); continue; }
    if (token.startsWith("{") || token.startsWith(";")) {
      if (token === "{") throw new Error("PGN izohi yopilmagan.");
      tree.nodes[cursor].comments.push(token.startsWith("{") ? token.slice(1, -1).trim() : token.slice(1).trim());
      continue;
    }
    if (token === "(") {
      if (cursor === "root" || stack.length >= 32) throw new Error("PGN varianti noto‘g‘ri yoki juda chuqur.");
      stack.push(cursor); cursor = tree.nodes[cursor].parent!; continue;
    }
    if (token === ")") { if (!stack.length) throw new Error("PGN qavslari mos emas."); cursor = stack.pop()!; continue; }
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) { if (!stack.length) break; continue; }
    token = token.replace(/^\d+\.(?:\.\.)?/, "");
    if (!token || /^\.+$/.test(token) || /^e\.?p\.?$/i.test(token)) continue;
    if (/^\$\d+$/.test(token)) { tree.nodes[cursor].nags.push(token); continue; }
    const annotation = token.match(/[!?]+$/)?.[0];
    token = token.replace(/[!?]+$/, "");
    const board = new Chess(tree.nodes[cursor].fen);
    const played = board.move(token, { strict: false });
    cursor = append(tree, cursor, played.lan);
    if (annotationNags[annotation || ""]) tree.nodes[cursor].nags.push(annotationNags[annotation!]);
  }
  if (stack.length) throw new Error("PGN qavslari yopilmagan.");
  const main = mainPath(tree).slice(1).map((id) => tree.nodes[id].move);
  if (main.join(" ") !== expectedMoves.join(" ")) throw new Error("PGN variantlarini to‘liq o‘qib bo‘lmadi. Yozuvni tekshiring.");
  return tree;
}

export function treePgn(tree: VariationTree, headers: Record<string, string> = {}) {
  const start = tree.nodes.root.fen;
  const main = mainPath(tree);
  const board = new Chess(start);
  for (const id of main.slice(1)) board.move(tree.nodes[id].move);
  const result = board.isCheckmate() ? board.turn() === "w" ? "0-1" : "1-0" : board.isDraw() ? "1/2-1/2" : /^(1-0|0-1|1\/2-1\/2|\*)$/.test(headers.Result || "") ? headers.Result : "*";
  const tags = { Event: "Rokirovka tahlili", White: "Oq", Black: "Qora", ...headers, Result: result };
  delete (tags as Record<string, string>).FEN;
  delete (tags as Record<string, string>).SetUp;
  if (start !== new Chess().fen()) Object.assign(tags, { SetUp: "1", FEN: start });
  const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]/g, " ");
  const comment = (value: string) => `{${value.replace(/[{}]/g, "")}}`;
  const line = (first: string, siblingsAtFirst: boolean): string => {
    const words: string[] = [];
    let id: string | undefined = first;
    let initial = true;
    while (id) {
      const node: VariationNode = tree.nodes[id];
      const prefix = moveLabel(tree, id, initial);
      words.push(`${prefix}${prefix ? " " : ""}${node.san}`, ...node.nags, ...node.comments.map(comment));
      if (!initial || siblingsAtFirst) {
        for (const sibling of tree.nodes[node.parent!].children.slice(1)) words.push(`(${line(sibling, false)})`);
      }
      initial = false; id = node.children[0];
    }
    return words.join(" ");
  };
  return Object.entries(tags).filter(([key]) => /^[A-Za-z0-9_]+$/.test(key)).map(([key, value]) => `[${key} "${escape(value)}"]`).join("\n") + "\n\n" + [...tree.nodes.root.comments.map(comment), main[1] ? line(main[1], true) : "", result].filter(Boolean).join(" ") + "\n";
}
