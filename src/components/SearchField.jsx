import React, { useRef } from "react";
import { Search, X } from "lucide-react";

export default function SearchField({ className = "library-search", value, onChange, ...props }) {
  const input = useRef(null);
  return (
    <div className={className}>
      <Search size={18} aria-hidden="true" />
      <input
        maxLength={200}
        {...props}
        ref={input}
        type="text"
        inputMode="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          className="search-clear-input"
          aria-label="清空搜索"
          onClick={() => {
            onChange("");
            input.current.focus();
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
