// Button that copies text and briefly confirms ("Copied", or a custom done label).
import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/clipboard.js';

export default function CopyButton({ text, label = 'Copy', done = 'Copied', failed = 'Couldn’t copy', onFail, className = 'btn', ...rest }) {
  const [shown, setShown] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    const ok = await copyText(typeof text === 'function' ? text() : text);
    if (!ok) onFail?.();
    setShown(ok ? done : failed);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(null), 1600);
  };
  return <button type="button" className={className} onClick={copy} {...rest}>{shown ?? label}</button>;
}
