import React from "react";
import { Columns2, GitBranch, Layers, SlidersHorizontal } from "lucide-react";

const icons = {
  对照图解: Columns2,
  原理图解: Layers,
  互动图解: SlidersHorizontal,
  分步图解: Layers,
  看单流程图: GitBranch,
};

export default function DiagramLabel({ children }) {
  const Icon = icons[children];
  return <span className="diagram-label"><Icon size={16} aria-hidden="true" />{children}</span>;
}
