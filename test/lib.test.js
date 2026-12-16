// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { parseDownloadUrl, attachmentKey, buildName, previewType } = require('../lib.js');

const URL_ = 'https://mail.google.com/mail/u/0/?ui=2&ik=x&attid=0.1&permmsgid=msg-f:123&view=att&disp=safe';

test('parses download_url, including colons and escapes in the name', () => {
  assert.deepEqual(parseDownloadUrl(`application/pdf:a%20b.pdf:${URL_}`), { mime: 'application/pdf', name: 'a b.pdf', url: URL_ });
  assert.equal(parseDownloadUrl(`text/plain:10:30 100%.txt:${URL_}`).name, '10:30 100%.txt');
  assert.equal(parseDownloadUrl('text/plain:a.txt:https://evil.example/x'), null);
});

test('keys identify message and attachment', () => {
  assert.equal(attachmentKey(URL_), 'name:msg-f:123/0.1');
  assert.equal(attachmentKey(URL_.replace('mail.google.com', 'evil.example')), null);
  assert.equal(attachmentKey('https://mail.google.com/mail/u/0/'), null);
});

test('builds safe names and keeps the extension', () => {
  assert.equal(buildName('Invoice March', 'x.pdf'), 'Invoice March.pdf');
  assert.equal(buildName('Invoice.PDF', 'x.pdf'), 'Invoice.pdf');
  assert.equal(buildName('../../etc/a:b', 'x.pdf'), '-..-etc-a-b.pdf');
  assert.equal(buildName('v1.2', 'x.pdf'), 'v1.2.pdf');
  assert.equal(buildName(' .. ', 'x.pdf'), '');
  assert.equal(buildName('notes', 'README'), 'notes');
});

test('never renders HTML', () => {
  assert.equal(previewType('text/html', 'a.html').kind, 'none');
  assert.equal(previewType('application/octet-stream', 'a.pdf').kind, 'pdf');
});
