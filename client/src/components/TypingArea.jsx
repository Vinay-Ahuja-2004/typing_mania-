import React, { useRef, useEffect } from "react";

export default function TypingArea({ paragraph, typed, onChange, disabled }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled]);

  const chars = paragraph.split("");

  return (
    <div className="typing-area">
      <div className="paragraph-display">
        {chars.map((char, i) => {
          let cls = "char";
          if (i < typed.length) {
            cls += typed[i] === char ? " correct" : " wrong";
          } else if (i === typed.length) {
            cls += " cursor";
          }
          return (
            <span key={i} className={cls}>
              {char}
            </span>
          );
        })}
      </div>
      <textarea
        ref={inputRef}
        className="type-input"
        value={typed}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={disabled ? "" : "Start typing here..."}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />
    </div>
  );
}
