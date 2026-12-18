import React from "react";
import { ArrowRight, Columns2, Layers } from "lucide-react";
import { RouteLink } from "./RouteLink";
import { articleDiagram } from "../services/search";

// Only the current channel's published catalog can advertise an article diagram.
// Links supplement the original metric or article destination.
export default function ArticleDiagramLink({ item, term, needle, onOpen }) {
  const link = articleDiagram(item, term, needle);
  if (!link) return null;
  const Icon = link.label === "原理图解" ? Layers : Columns2;
  const hash = `#${link.anchor}`;
  return (
    <RouteLink page="article" id={item.id} hash={hash} className="article-diagram-link"
      onNavigate={onOpen && (() => onOpen(item.id, hash))}>
      <Icon size={16} aria-hidden="true" />
      <span>{link.label} · {link.title}</span>
      <ArrowRight size={15} aria-hidden="true" />
    </RouteLink>
  );
}
