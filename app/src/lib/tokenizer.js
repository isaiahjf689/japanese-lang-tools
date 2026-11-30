// Client for the kuromoji tokenizer in tok-worker.js (runs off the main thread: the dictionary is 18 MB).

export function createTokenizer(makeWorker = () => new Worker('tok-worker.js')) {
  let worker = null, seq = 0;
  const waiting = new Map();
  const failAll = (msg) => { for (const p of waiting.values()) p.reject(new Error(msg)); waiting.clear(); };

  function call(cmd, text) {
    if (!worker) {
      if (typeof Worker === 'undefined') return Promise.reject(new Error('This browser cannot run the word checker.'));
      worker = makeWorker();
      worker.onmessage = (e) => {
        const p = waiting.get(e.data.id);
        if (!p) return;
        waiting.delete(e.data.id);
        e.data.ok ? p.resolve(e.data.out) : p.reject(new Error('Word checker failed to load: ' + e.data.err));
      };
      worker.onerror = () => failAll('Word checker failed to load. Check your connection and reload.');
    }
    const id = ++seq;
    return new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); worker.postMessage({ id, cmd, text }); });
  }

  let ready = null;
  return {
    /** Loads the dictionary once. Safe to call repeatedly. */
    ready: () => (ready = ready || call('init').catch((e) => { ready = null; throw e; })),
    tokenize: (text) => call('tokenize', text),
  };
}

export const tokenizer = createTokenizer();
