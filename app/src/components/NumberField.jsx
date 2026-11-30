// Number input that saves a clamped value but lets you clear the box while typing.
import { useEffect, useState } from 'react';

export const clamp = (v, min, max, fallback) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fallback : Math.max(min, Math.min(max, n));
};

export default function NumberField({ value, onChange, min = 0, max, fallback = min, ...rest }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { if (clamp(text, min, max, fallback) !== value) setText(String(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      type="number" inputMode="numeric" min={min} max={max} value={text} {...rest}
      onChange={(e) => { setText(e.target.value); onChange(clamp(e.target.value, min, max, fallback)); }}
    />
  );
}
