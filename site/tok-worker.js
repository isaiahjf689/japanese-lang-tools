// Japanese tokenizer running off the main thread so the page never freezes
// while the 18 MB dictionary loads and unpacks.
importScripts('vendor/kuromoji.js');

let ready = null, tok = null;
function init() {
  ready = ready || new Promise((resolve, reject) =>
    kuromoji.builder({ dicPath: 'dict/' }).build((err, t) => err ? reject(err) : resolve(tok = t)));
  return ready;
}

onmessage = async e => {
  const { id, cmd, text } = e.data;
  try {
    await init();
    if (cmd === 'tokenize') {
      const out = tok.tokenize(String(text || '')).map(t => ({
        surface_form: t.surface_form, pos: t.pos, pos_detail_1: t.pos_detail_1,
        basic_form: t.basic_form, reading: t.reading,
      }));
      postMessage({ id, ok: true, out });
    } else {
      postMessage({ id, ok: true });
    }
  } catch (err) {
    ready = null; // allow a retry next time
    postMessage({ id, ok: false, err: String((err && err.message) || err) });
  }
};
