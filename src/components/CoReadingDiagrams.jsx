import React from "react";

// The SVG tree, all labels, and the explanatory legend come from the validated
// publication snapshot. No executable markup or bundled medical text is used.
function DiagramNode({ node }) {
  if (typeof node === "string") return node;
  if (node.tag === "title") {
    return <title {...node.attrs}>{node.children.filter(child => typeof child === "string").join("")}</title>;
  }
  return React.createElement(
    node.tag,
    node.attrs,
    node.children.map((child, index) => <DiagramNode key={index} node={child} />),
  );
}

export default function CoReadingDiagram({ diagram, compact = false }) {
  if (!diagram) return null;
  return (
    <figure className="coread-diagram">
      {diagram.panels ? <div className="coread-diagram-panels">
        {diagram.panels.map((panel, index) => <div className="coread-diagram-panel" key={index}>
          <b>{panel.title}</b>
          {panel.svg && <div className="coread-diagram-stage"><DiagramNode node={panel.svg} /></div>}
          {panel.notes.map((note, i) => <p key={i}>{note}</p>)}
        </div>)}
      </div> : <div className="coread-diagram-stage"><DiagramNode node={diagram.svg} /></div>}
      {!compact && <>
      <figcaption className="coread-diagram-caption">{diagram.caption}</figcaption>
      <ul className="coread-diagram-legend">
        {diagram.legend.map((item, index) => <li key={index}><b>{item.label}：</b><span>{item.text}</span></li>)}
      </ul>
      <p className="coread-diagram-note"><b>图示边界：</b>{diagram.simplification}</p>
      </>}
      {compact && <details className="coread-more"><summary>图示说明与简化边界</summary>
        <p>{diagram.caption}</p><p>{diagram.simplification}</p>
      </details>}
    </figure>
  );
}
