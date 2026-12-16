const params = new URLSearchParams(location.hash.slice(1));
const info = { mime: params.get('mime') || '', name: params.get('name') || '', url: params.get('url') || '' };
const isDraft = params.get('mode') === 'draft';
const key = attachmentKey(info.url);
const $ = id => document.getElementById(id);
const input = $('name');
const tellGmail = msg => parent.postMessage(msg, 'https://mail.google.com');

function setStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

// ---- Renaming ----
function showName(name) {
  const { base, ext } = splitName(name);
  input.value = base;
  $('ext').textContent = ext;
  $('reset').hidden = name === info.name;
}

// Saves the typed name and returns the resulting filename, or null if it isn't usable.
async function save() {
  const { base } = splitName(info.name);
  const name = input.value.trim() === base ? info.name : buildName(input.value, info.name);
  if (!name) {
    setStatus('Enter a file name.', true);
    input.focus();
    return null;
  }
  if (name === info.name) await chrome.storage.local.remove(key);
  else await chrome.storage.local.set({ [key]: name });
  showName(name);
  return name;
}

const guard = fn => async event => {
  event.preventDefault();
  try { await fn(); } catch (e) { setStatus(e.message, true); }
};

function setBusy(busy) {
  input.disabled = busy;
  $('rename').disabled = busy;
}

// Drafts: the content script swaps the attachment, then closes this popup or reports an error.
function renameInDraft() {
  const name = input.value.trim() === splitName(info.name).base ? info.name : buildName(input.value, info.name);
  if (!name) return setStatus('Enter a file name.', true);
  if (name === info.name) return setStatus('Type a new name first.', true);
  setBusy(true);
  tellGmail({ type: 'replace', name });
}

addEventListener('message', e => {
  if (!isDraft || e.source !== parent || e.origin !== 'https://mail.google.com') return;
  setStatus(e.data.error || e.data.text || '', Boolean(e.data.error));
  if (e.data.error) setBusy(false);
});

$('form').addEventListener('submit', guard(async () => {
  if (isDraft) return renameInDraft();
  const name = await save();
  if (name) setStatus(name === info.name ? 'Using the original name.' : `Renamed to ${name}`);
}));

$('reset').addEventListener('click', guard(async () => {
  await chrome.storage.local.remove(key);
  showName(info.name);
  setStatus('Original name restored.');
}));

$('download').addEventListener('click', guard(async () => {
  const name = await save();
  if (!name) return;
  setStatus('Starting download…');
  // An untouched original name may contain characters the downloads API rejects.
  const { error } = await chrome.runtime.sendMessage({
    type: 'download', url: info.url, name: buildName(name, info.name) || 'attachment',
  });
  setStatus(error ? `Download failed: ${error}` : 'Download started.', Boolean(error));
}));

input.addEventListener('focus', () => tellGmail('pin'));
input.addEventListener('blur', () => tellGmail('unpin'));
addEventListener('keydown', e => { if (e.key === 'Escape') tellGmail('close'); });

// ---- Preview ----
function note(text) {
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent = text;
  $('preview').replaceChildren(p);
}

async function loadPreview() {
  const { kind, type } = previewType(info.mime, info.name);
  if (kind === 'none') return note('No preview for this file type. You can still rename it.');
  const { data, error } = await chrome.runtime.sendMessage({ type: 'fetch', url: info.url });
  if (error) return note(`Couldn't load the preview: ${error}`);
  const blob = new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type });

  if (kind === 'text') {
    const pre = document.createElement('pre');
    pre.textContent = await blob.slice(0, 200_000).text();
    return $('preview').replaceChildren(pre);
  }
  const el = document.createElement({ image: 'img', pdf: 'iframe', video: 'video', audio: 'audio' }[kind]);
  if (kind === 'image') el.alt = info.name;
  if (kind === 'pdf') el.title = info.name;
  if (kind === 'video' || kind === 'audio') el.controls = true;
  if (kind !== 'pdf') el.addEventListener('error', () => note("This file couldn't be displayed."));
  el.src = URL.createObjectURL(blob) + (kind === 'pdf' ? '#toolbar=0&navpanes=0&view=FitH' : '');
  $('preview').replaceChildren(el);
}

async function init() {
  if (!key) return note('This attachment could not be identified.');
  if (isDraft) {
    $('download').hidden = true;
    $('rename').classList.add('primary');
    showName(info.name);
    setStatus('Recipients will see the new name.');
  } else {
    const saved = await chrome.storage.local.get(key);
    showName(saved[key] || info.name);
  }
  await loadPreview();
}
init().catch(e => note(`Couldn't load the preview: ${e.message}`));
