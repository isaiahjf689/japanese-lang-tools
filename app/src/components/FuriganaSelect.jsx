import { useStored } from '../lib/storage.js';

export const useFurigana = () => useStored('rd-furi', 'unknown');

export default function FuriganaSelect() {
  const [furi, setFuri] = useFurigana();
  return (
    <select aria-label="Furigana" value={furi} onChange={(e) => setFuri(e.target.value)}>
      <option value="unknown">Furigana: new words</option>
      <option value="all">Furigana: all</option>
      <option value="off">Furigana: off</option>
    </select>
  );
}
