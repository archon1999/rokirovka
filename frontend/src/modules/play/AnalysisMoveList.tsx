import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonBase, IconButton, Tooltip } from "@mui/material";
import { Icon } from "../../shared/Icon";
import { moveLabel, nodePath, type VariationTree, type VariationNode } from "./variation-tree";

export function AnalysisMoveList({ tree, disabled, onSelect, onImport }: {
  tree: VariationTree; disabled: boolean;
  onSelect: (id: string) => void; onImport: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const ancestors = new Set(nodePath(tree));
  useEffect(() => {
    const root = list.current;
    const button = active.current;
    if (!root) return;
    if (!button) { if (tree.cursor === "root") root.scrollTop = 0; return; }
    const reveal = () => {
      const bounds = root.getBoundingClientRect(), target = button.getBoundingClientRect();
      if (target.top < bounds.top) root.scrollTop -= bounds.top - target.top + 8;
      else if (target.bottom > bounds.bottom) root.scrollTop += target.bottom - bounds.bottom + 8;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(root);
    return () => observer.disconnect();
  }, [tree.cursor, collapsed]);

  const line = (first: string, siblingsAtFirst: boolean): ReactNode[] => {
    const content: ReactNode[] = [];
    let id: string | undefined = first;
    let initial = true;
    while (id) {
      const node: VariationNode = tree.nodes[id];
      const current = tree.cursor === id;
      const prefix = moveLabel(tree, id, initial);
      content.push(<span className="analysis-tree-token" key={id}>
        {prefix && <span className="analysis-tree-number">{prefix}</span>}
        <ButtonBase ref={current ? active : undefined} className={"analysis-tree-move" + (current ? " is-current" : "")}
          aria-current={current ? "step" : undefined} aria-label={`${moveLabel(tree, id, true)} ${node.san}`}
          disabled={disabled} onClick={() => onSelect(node.id)}>{node.san}<small>{node.nags.map((nag) => ({ "$1": "!", "$2": "?", "$3": "!!", "$4": "??", "$5": "!?", "$6": "?!" } as Record<string, string>)[nag]).join("")}</small></ButtonBase>
        {node.comments.length > 0 && <Tooltip title={node.comments.join(" · ")}><span className="analysis-tree-comment" tabIndex={0} aria-label={node.comments.join(" · ")}><Icon name="MessageSquare" size={12} /></span></Tooltip>}
      </span>);
      if (!initial || siblingsAtFirst) {
        const alternatives = tree.nodes[node.parent!].children.slice(1);
        if (alternatives.length) content.push(<div className="analysis-tree-forks" key={`fork-${id}`}>
          {alternatives.map((sibling) => {
            const closed = collapsed.has(sibling) && !ancestors.has(sibling);
            const firstNode = tree.nodes[sibling];
            return <div className={"analysis-tree-variation" + (ancestors.has(sibling) ? " is-selected" : "")} key={sibling}>
              <Tooltip title={closed ? "Variantni ochish" : "Variantni yig‘ish"}><IconButton size="small" className="analysis-tree-fold" aria-label={`${moveLabel(tree, sibling, true)} ${firstNode.san} variantini ${closed ? "ochish" : "yig‘ish"}`} aria-expanded={!closed}
                onClick={() => { if (!closed && ancestors.has(sibling)) onSelect(firstNode.parent!); setCollapsed((value) => { const next = new Set(value); if (closed) next.delete(sibling); else next.add(sibling); return next; }); }}>
                <Icon name={closed ? "ChevronRight" : "ChevronDown"} size={13} />
              </IconButton></Tooltip>
              <div className="analysis-tree-line">{closed ? <ButtonBase className="analysis-tree-collapsed" onClick={() => { setCollapsed((value) => { const next = new Set(value); next.delete(sibling); return next; }); onSelect(sibling); }}>{moveLabel(tree, sibling, true)} {firstNode.san} …</ButtonBase> : line(sibling, false)}</div>
            </div>;
          })}
        </div>);
      }
      initial = false;
      id = node.children[0];
    }
    return content;
  };

  return <div className="analysis-notation analysis-tree" ref={list} role="region" aria-label="Partiya yurishlari va variantlar" tabIndex={0}>
    {tree.nodes.root.children.length ? <div className="analysis-tree-line is-mainline">{line(tree.nodes.root.children[0], true)}</div> : <div className="analysis-empty-moves">
      <Icon name="GitBranch" size={28} /><strong>Doskada birinchi yurishni qiling</strong>
      <p>Boshqa davomni sinash uchun istalgan yurishga qayting. Avvalgi variantlar saqlanadi.</p>
      <Button size="small" onClick={onImport}><Icon name="Upload" size={15} /> PGN yoki FEN ochish</Button>
    </div>}
  </div>;
}
