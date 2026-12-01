import { useEffect, useState } from "react";

export function useSearchInput(initial = "") {
  const [query, setQuery] = useState(initial);
  const [effective, setEffective] = useState(initial);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    setQuery(initial);
    setEffective(initial);
  }, [initial]);

  useEffect(() => {
    if (composing) return;
    if (query === effective) return;
    const timer = setTimeout(() => setEffective(query), 250);
    return () => clearTimeout(timer);
  }, [query, effective, composing]);

  return {
    query,
    setQuery,
    effective,
    pending: composing || query !== effective,
    inputProps: {
      maxLength: 200,
      onCompositionStart: () => setComposing(true),
      onCompositionEnd: () => setComposing(false),
    },
  };
}
