// Generator options, saved under the same keys as before (select values are stored as strings).
import { useStored } from '../../lib/storage.js';
import { storyReady } from '../../lib/level.js';

export function useReaderOptions(level) {
  const [savedType, setType] = useStored('rd-type', null);
  const [len, setLen] = useStored('rd-len', '300');
  const [pct, setPct] = useStored('rd-new', '0');
  const [topic, setTopic] = useStored('rd-topic', '');
  const [review, setReview] = useStored('rd-review', true);
  // Until a type is picked, default to whatever reads naturally at this grammar level.
  const type = savedType ?? (level && !storyReady(level) ? 'sentences' : 'story');
  return {
    values: { type, len: +len, pct: +pct, topic: topic.trim(), review },
    raw: { type, len, pct, topic, review },
    set: { type: setType, len: setLen, pct: setPct, topic: setTopic, review: setReview },
  };
}
