// Helpers shared by the content script, the popup and the service worker.
const STORAGE_PREFIX = 'name:';

// Gmail puts "mime:filename:https://..." in each attachment's download_url attribute.
function parseDownloadUrl(value) {
  const m = /^([^:]*):([\s\S]*):(https:\/\/mail\.google\.com\/[\s\S]*)$/.exec(value || '');
  if (!m) return null;
  let name = m[2];
  try { name = decodeURIComponent(name); } catch { /* a literal % in the name */ }
  return { mime: m[1], name, url: m[3] };
}

// Storage key identifying one attachment of one message, or null if the URL isn't an attachment.
function attachmentKey(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.origin !== 'https://mail.google.com') return null;
  const p = u.searchParams;
  const message = p.get('permmsgid') || p.get('th');
  const attachment = p.get('attid') || p.get('realattid');
  return message && attachment ? `${STORAGE_PREFIX}${message}/${attachment}` : null;
}

function splitName(name) {
  const m = /^(.+)(\.[A-Za-z0-9]{1,10})$/.exec(name);
  return m ? { base: m[1], ext: m[2] } : { base: name, ext: '' };
}

// Turns what the user typed into a safe filename that keeps the original extension.
// Returns '' when nothing usable is left.
function buildName(typed, originalName) {
  const { ext } = splitName(originalName);
  let base = typed.normalize('NFC')
    .replace(/[\u0000-\u001f\u007f‎‏‪-‮⁦-⁩]/g, '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .trim();
  if (ext && base.toLowerCase().endsWith(ext.toLowerCase())) base = base.slice(0, -ext.length);
  base = [...base.replace(/^[.\s]+|[.\s]+$/g, '')].slice(0, 80).join('').trim();
  return base ? base + ext : '';
}

// What the popup can display. Anything else (HTML included) is never rendered.
function previewType(mime, name) {
  const ext = splitName(name).ext.slice(1).toLowerCase();
  const byExt = {
    pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', avif: 'image/avif',
    mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4',
    txt: 'text/plain', csv: 'text/plain', tsv: 'text/plain', md: 'text/plain', log: 'text/plain',
    json: 'text/plain', xml: 'text/plain', ics: 'text/plain', yml: 'text/plain', yaml: 'text/plain',
  };
  const type = byExt[ext] || (mime || '').toLowerCase();
  if (type === 'application/pdf') return { kind: 'pdf', type };
  if (/^image\/(png|jpeg|gif|webp|bmp|svg\+xml|avif)$/.test(type)) return { kind: 'image', type };
  if (/^video\/(mp4|webm)$/.test(type)) return { kind: 'video', type };
  if (/^audio\/(mpeg|wav|mp4)$/.test(type)) return { kind: 'audio', type };
  if (type === 'text/plain' || type === 'text/csv') return { kind: 'text', type };
  return { kind: 'none', type };
}

if (typeof module !== 'undefined') {
  module.exports = { parseDownloadUrl, attachmentKey, splitName, buildName, previewType };
}
