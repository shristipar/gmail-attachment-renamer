importScripts('lib.js');

const MAX_BYTES = 25 * 1024 * 1024;

async function fetchAttachment(url) {
  if (!attachmentKey(url)) throw new Error('Not a Gmail attachment');
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) throw new Error(`Gmail returned ${res.status}`);
  if (new URL(res.url).hostname === 'accounts.google.com') throw new Error('Signed out of Gmail');
  if (Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error('File is larger than 25 MB');
  const type = (res.headers.get('content-type') || '').split(';')[0].trim();
  // A web page without an attachment header is an error or sign-in page, not the file.
  if (type === 'text/html' && !res.headers.has('content-disposition')) throw new Error('Gmail did not return the file');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error('File is larger than 25 MB');
  // Extension messages are JSON, so binary data has to travel as base64.
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return { data: btoa(binary), type };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'fetch') {
    fetchAttachment(msg.url).then(reply, e => reply({ error: e.message }));
    return true;
  }
  if (msg.type === 'download' && attachmentKey(msg.url)) {
    chrome.downloads.download({ url: msg.url, filename: msg.name })
      .then(() => reply({}), e => reply({ error: e.message }));
    return true;
  }
});

// Applies saved names to every attachment download, including Gmail's own download button.
chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  const key = attachmentKey(item.url);
  if (!key) return;
  chrome.storage.local.get(key).then(
    saved => (saved[key] ? suggest({ filename: saved[key] }) : suggest()),
    () => suggest(),
  );
  return true;
});
