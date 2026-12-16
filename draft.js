// Renaming attachments in a draft. Gmail has no rename, so this attaches a renamed copy and
// removes the old one only after the copy has finished uploading.
const DRAFT_CHIP = '.dL';          // attachment row in a compose window
const DRAFT_NAME = '.vI';
const DRAFT_REMOVE = '.vq';
// Only the message itself: the "Describe your message" AI box is also an editable textbox.
const MESSAGE_BODY = '[contenteditable="true"][g_editable="true"]';
const UPLOAD_TIMEOUT = 120_000;

// { mime, name, url } for a finished draft attachment, or null (e.g. while it is uploading).
function readDraftChip(chip) {
  const link = chip.querySelector('a[href*="attid="]');
  const name = chip.querySelector(DRAFT_NAME)?.textContent.trim();
  if (!link || !name || !chip.querySelector(DRAFT_REMOVE) || chip.querySelector('[role="progressbar"]')) return null;
  const url = new URL(link.href);
  url.searchParams.set('view', 'att');
  url.searchParams.set('disp', 'safe');
  return attachmentKey(url.href) ? { mime: '', name, url: url.href } : null;
}

// Gmail rebuilds attachment rows whenever the draft changes, so elements go stale.
// realattid stays the same and is unique to each attachment.
function draftChipId(chip) {
  const link = chip.querySelector('a[href*="attid="]');
  return link ? new URL(link.href).searchParams.get('realattid') : null;
}

function findDraftChip(root, id) {
  return (id && [...root.querySelectorAll(DRAFT_CHIP)].find(c => draftChipId(c) === id)) || null;
}

// The smallest element holding both this attachment and its message body.
function composeRoot(chip) {
  for (let el = chip.parentElement; el; el = el.parentElement) {
    const bodies = el.querySelectorAll(MESSAGE_BODY).length;
    if (bodies === 1) return el;
    if (bodies > 1) break; // spans several drafts: never guess which one
  }
  throw new Error("Couldn't identify this draft. Nothing was changed.");
}

function findFileInput(root) {
  for (let el = root; el && el.querySelectorAll(MESSAGE_BODY).length === 1; el = el.parentElement) {
    const input = el.querySelector('input[type="file"][name="Filedata"]');
    if (input) return input;
  }
  return null;
}

async function waitFor(check, timeout) {
  const end = Date.now() + timeout;
  for (;;) {
    const result = check();
    if (result) return result;
    if (Date.now() > end) return null;
    await new Promise(r => setTimeout(r, 150));
  }
}

async function attachFile(root, file) {
  const data = new DataTransfer();
  data.items.add(file);

  const input = findFileInput(root);
  if (input) {
    input.files = data.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }

  // No file input in this draft: drop the file on Gmail's "attach" drop zone instead.
  const body = root.querySelector(MESSAGE_BODY);
  const drag = (target, type) => target.dispatchEvent(
    new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
  drag(body, 'dragenter');
  drag(body, 'dragover');
  const area = body.getBoundingClientRect();
  const zone = await waitFor(() => [...document.querySelectorAll('body > .aC7:not(.aWP)')].find(z => {
    const r = z.getBoundingClientRect();
    return r.width && r.height && r.left < area.right && r.right > area.left;
  }), 2000);
  if (!zone) {
    drag(body, 'dragleave');
    throw new Error("Couldn't attach the renamed file. Nothing was changed.");
  }
  drag(zone, 'dragenter');
  drag(zone, 'dragover');
  drag(zone, 'drop');
}

async function renameDraftAttachment(chip, newName, onStatus) {
  const info = readDraftChip(chip);
  if (!info) throw new Error('This attachment is still uploading. Try again in a moment.');
  const id = draftChipId(chip);
  if (!id) throw new Error("Couldn't identify this attachment. Nothing was changed.");
  const root = composeRoot(chip);
  const uploaded = () => [...root.querySelectorAll(DRAFT_CHIP)]
    .filter(c => readDraftChip(c)?.name === newName).length;
  if (uploaded()) throw new Error('This draft already has an attachment with that name.');

  onStatus('Reading the file…');
  const { data, type, error } = await chrome.runtime.sendMessage({ type: 'fetch', url: info.url });
  if (error) throw new Error(`Couldn't read the file: ${error}. Nothing was changed.`);
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  if (!bytes.length) throw new Error('Gmail returned an empty file. Nothing was changed.');
  if (!root.isConnected || !findDraftChip(root, id)) throw new Error('The draft changed. Nothing was renamed.');

  onStatus('Uploading the renamed copy…');
  await attachFile(root, new File([bytes], newName, { type }));
  if (!await waitFor(uploaded, UPLOAD_TIMEOUT)) {
    throw new Error("Couldn't confirm the upload, so the original was kept. Check the draft.");
  }

  const remove = findDraftChip(root, id)?.querySelector(DRAFT_REMOVE);
  if (remove) {
    for (const event of ['mousedown', 'mouseup', 'click']) {
      remove.dispatchEvent(new MouseEvent(event, { bubbles: true, cancelable: true, view: window }));
    }
  }
  if (!remove || !await waitFor(() => !findDraftChip(root, id)?.getClientRects().length, 5000)) {
    throw new Error('Renamed copy attached. Please remove the original yourself.');
  }
}
