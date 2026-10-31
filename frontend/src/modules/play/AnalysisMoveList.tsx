import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonBase, IconButton, Tooltip } from "@mui/material";
import { Icon } from "../../shared/Icon";
import { analysisMoveRows } from "./analysis-model";
import { mainPath, moveLabel, nodePath, type VariationTree, type VariationNode } from "./variation-tree";

const marks: Record<string, string> = { "$1": "!", "$2": "?", "$3": "!!", "$4": "??", "$5": "!?", "$6": "?!" };

export function AnalysisMoveList({ tree, disabled, onSelect, onImport, onMenu, onNote }: {
  tree: VariationTree; disabled: boolean; onSelect: (id: string) => void; onImport: () => void;
  onMenu: (id: string, anchor: HTMLElement) => void; onNote: (id: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null), active = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const ancestors = new Set(nodePath(tree));
  const main = mainPath(tree).slice(1);
  const rows = analysisMoveRows(tree.nodes.root.fen, main.map((id) => tree.nodes[id].san));
  useEffect(() => {
    const root = list.current, button = active.current;
    if (!root) return;
    if (!button) { if (tree.cursor === "root") root.scrollTop = 0; return; }
    const reveal = () => {
      const bounds = root.getBoundingClientRect(), target = button.getBoundingClientRect();
      if (target.top < bounds.top) root.scrollTop -= bounds.top - target.top + 8;
      else if (target.bottom > bounds.bottom) root.scrollTop += target.bottom - bounds.bottom + 8;
    };
    reveal();
    const observer = new ResizeObserver(reveal); observer.observe(root);
    return () => observer.disconnect();
  }, [tree.cursor, collapsed]);

  const note = (node: VariationNode) => node.comments.length > 0 && <Tooltip title={node.comments.join(" · ")}>
    <IconButton size="small" className="analysis-tree-comment" aria-label={`${node.san || "Boshlang‘ich pozitsiya"} izohini tahrirlash`} disabled={disabled} onClick={() => onNote(node.id)}><Icon name="MessageSquare" size={13} /></IconButton>
  </Tooltip>;
  const token = (node: VariationNode, prefix = false) => <span className="analysis-tree-token" key={node.id}>
    {prefix && <span className="analysis-tree-number">{moveLabel(tree, node.id, true)}</span>}
    <ButtonBase ref={tree.cursor === node.id ? active : undefined} className={"analysis-tree-move" + (tree.cursor === node.id ? " is-current" : "")}
      aria-current={tree.cursor === node.id ? "step" : undefined} aria-label={`${moveLabel(tree, node.id, true)} ${node.san}`}
      disabled={disabled} onClick={() => onSelect(node.id)} onContextMenu={(event) => { event.preventDefault(); onMenu(node.id, event.currentTarget); }}>
      {node.san}<small>{node.nags.map((nag) => marks[nag] || "").join("")}</small>
    </ButtonBase>{note(node)}
  </span>;

  const line = (first: string): ReactNode[] => {
    const content: ReactNode[] = [];
    let id: string | undefined = first, initial = true;
    while (id) {
      const node: VariationNode = tree.nodes[id];
      content.push(token(node, initial || tree.nodes[node.parent!].fen.split(" ")[1] === "w"));
      if (!initial) content.push(forks(node));
      initial = false; id = node.children[0];
    }
    return content;
  };
  const forks = (node: VariationNode) => {
    const siblings = tree.nodes[node.parent!].children.slice(1);
    if (!siblings.length) return null;
    return <div className="analysis-tree-forks" key={`fork-${node.id}`}>{siblings.map((id) => {
      const first = tree.nodes[id], closed = collapsed.has(id) && !ancestors.has(id);
      const toggle = () => {
        if (!closed && ancestors.has(id)) onSelect(first.parent!);
        setCollapsed((value) => { const next = new Set(value); if (closed) next.delete(id); else next.add(id); return next; });
      };
      return <div key={id} className={"analysis-tree-variation" + (ancestors.has(id) ? " is-selected" : "")}>
        <Tooltip title={closed ? "Variantni ochish" : "Variantni yig‘ish"}><IconButton size="small" className="analysis-tree-fold" disabled={disabled} aria-label={`${moveLabel(tree, id, true)} ${first.san} variantini ${closed ? "ochish" : "yig‘ish"}`} aria-expanded={!closed} onClick={toggle}><Icon name={closed ? "ChevronRight" : "ChevronDown"} size={13} /></IconButton></Tooltip>
        <div className="analysis-tree-line">{closed ? <ButtonBase className="analysis-tree-collapsed" disabled={disabled} onClick={() => { toggle(); onSelect(id); }}>{moveLabel(tree, id, true)} {first.san} …</ButtonBase> : line(id)}</div>
      </div>;
    })}</div>;
  };
  return <div className="analysis-notation analysis-tree" ref={list} role="region" aria-label="Partiya yurishlari va variantlar" tabIndex={0}>
    {tree.nodes.root.comments.length > 0 && <div className="analysis-root-note">{note(tree.nodes.root)}<span>{tree.nodes.root.comments.join(" · ")}</span></div>}
    {main.length ? <div className="analysis-main-turns">{rows.map((row) => {
      const nodes = [row.white, row.black].map((cell) => cell ? tree.nodes[main[cell.index - 1]] : null);
      return <div key={row.number} className="analysis-turn">
        <div className="analysis-turn-cells"><span className="analysis-turn-number">{row.number}.</span>{nodes.map((node, side) => node ? <div key={node.id} className="analysis-turn-cell">{token(node)}</div> : <span key={side} />)}</div>
        {nodes.map((node) => node && forks(node))}
      </div>;
    })}</div> : <div className="analysis-empty-moves"><Icon name="GitBranch" size={24} /><strong>Doskada yuring yoki partiya oching</strong><p>Yangi davomlar avvalgi variantlarni saqlab qoladi.</p><Button size="small" onClick={onImport}><Icon name="Upload" size={15} /> PGN yoki FEN ochish</Button></div>}
  </div>;
}
