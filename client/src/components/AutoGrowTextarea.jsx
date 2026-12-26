import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Textarea that smoothly grows with content up to `maxHeight`,
 * then stops growing and shows a vertical scrollbar.
 */
export default function AutoGrowTextarea({
  value,
  onChange,
  minHeight = 52,
  maxHeight = 160,
  className = "",
  style = {},
  ...props
}) {
  const textareaRef = useRef(null);
  const currentHeightRef = useRef(minHeight);

  const resize = (animate = true) => {
    const el = textareaRef.current;
    if (!el) return;

    const prevHeight = currentHeightRef.current || el.getBoundingClientRect().height || minHeight;

    // Measure desired height without transition
    el.style.transition = "none";
    el.style.height = "auto";
    const measured = el.scrollHeight;
    const targetHeight = Math.min(Math.max(measured, minHeight), maxHeight);
    const shouldScroll = measured > maxHeight;

    el.style.overflowY = shouldScroll ? "auto" : "hidden";

    if (animate && Math.abs(targetHeight - prevHeight) > 0.5) {
      el.style.height = `${prevHeight}px`;
      // Force reflow so the browser animates from prevHeight -> targetHeight
      void el.offsetHeight;
      el.style.transition = "height 150ms ease";
    }

    el.style.height = `${targetHeight}px`;
    currentHeightRef.current = targetHeight;
  };

  useLayoutEffect(() => {
    resize(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    resize(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, minHeight, maxHeight]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={onChange}
      style={{
        minHeight: `${minHeight}px`,
        maxHeight: `${maxHeight}px`,
        ...style,
      }}
      className={`resize-none ${className}`}
      {...props}
    />
  );
}
