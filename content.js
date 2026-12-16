(() => {
  const SHOW_DELAY = 350, HIDE_DELAY = 300, WIDTH = 440, HEIGHT = 480, GAP = 8;
  const NAME_SELECTOR = '.aV3'; // filename label inside an attachment card
  let names = {};               // storage key -> new filename
  let popup = null;             // { frame, chip }
  let pinned = false;           // true while the user is typing a name
  let busy = false;             // true while a draft attachment is being replaced
  let showTimer, hideTimer, refreshTimer;

  // ---- Popup ----
  function open(chip) {
    const isDraft = chip.matches(DRAFT_CHIP);
    const info = isDraft ? readDraftChip(chip) : parseDownloadUrl(chip.getAttribute('download_url'));
    if (!info || !attachmentKey(info.url)) return;
    const root = isDraft ? composeRoot(chip) : null;
    close();
    const r = chip.getBoundingClientRect();
    const height = Math.min(HEIGHT, innerHeight - 2 * GAP);
    let top = r.top - height - GAP;                                   // prefer above
    if (top < GAP) top = r.bottom + GAP;                              // then below
    if (top + height > innerHeight - GAP) top = innerHeight - height - GAP;
    let left = r.left;
    // If it would cover the card vertically, sit beside it instead.
    if (top < r.bottom && top + height > r.top) {
      left = r.right + GAP + WIDTH <= innerWidth ? r.right + GAP : r.left - WIDTH - GAP;
    }
    left = Math.max(GAP, Math.min(left, innerWidth - WIDTH - GAP));

    const frame = document.createElement('iframe');
    frame.src = `${chrome.runtime.getURL('popup.html')}#${new URLSearchParams({ ...info, mode: isDraft ? 'draft' : 'received' })}`;
    frame.title = 'Attachment preview and rename';
    Object.assign(frame.style, {
      position: 'fixed', top: `${top}px`, left: `${left}px`, width: `${WIDTH}px`, height: `${height}px`,
      border: '0', borderRadius: '12px', boxShadow: '0 4px 24px rgba(0,0,0,.35)',
      zIndex: '2147483647', background: '#fff', colorScheme: 'light',
    });
    frame.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    frame.addEventListener('mouseleave', scheduleHide);
    document.body.append(frame);
    popup = { frame, chip, root, id: isDraft ? draftChipId(chip) : null };
  }

  function close() {
    clearTimeout(hideTimer);
    popup?.frame.remove();
    popup = null;
    pinned = false;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!pinned && !busy) close(); }, HIDE_DELAY);
  }

  // Closes the popup unless a replacement is running, so its result stays visible.
  function dismiss() {
    clearTimeout(showTimer);
    if (!busy) close();
  }

  async function replaceDraft(name) {
    if (busy) return;
    const { frame, chip } = popup;
    const report = status => frame.contentWindow?.postMessage(status, chrome.runtime.getURL('').slice(0, -1));
    busy = true;
    try {
      await renameDraftAttachment(chip, name, text => report({ text }));
      busy = false;
      if (popup?.frame === frame) close();
    } catch (e) {
      busy = false;
      report({ error: e.message });
    }
  }

  const chipFrom = node => node?.closest?.(DRAFT_CHIP) || node?.closest?.('[download_url]');

  document.addEventListener('mouseover', e => {
    const chip = chipFrom(e.target);
    if (!chip) return;
    if (popup?.chip === chip) return clearTimeout(hideTimer);
    if (pinned || busy) return;
    clearTimeout(showTimer);
    showTimer = setTimeout(() => open(chip), SHOW_DELAY);
  }, true);

  document.addEventListener('mouseout', e => {
    const chip = chipFrom(e.target);
    if (!chip || chip.contains(e.relatedTarget)) return;
    clearTimeout(showTimer);
    if (popup) scheduleHide();
  }, true);

  // Clicking or scrolling in Gmail dismisses the popup; events inside the iframe don't reach here.
  document.addEventListener('mousedown', e => { if (e.isTrusted) dismiss(); }, true);
  document.addEventListener('wheel', () => { if (!pinned) dismiss(); }, { capture: true, passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); }, true);
  addEventListener('hashchange', dismiss);

  addEventListener('message', e => {
    if (!popup || e.source !== popup.frame.contentWindow) return;
    if (e.data === 'close') dismiss();
    if (e.data === 'pin') pinned = true;
    if (e.data === 'unpin') pinned = false;
    if (e.data?.type === 'replace' && popup.chip.matches(DRAFT_CHIP)) replaceDraft(e.data.name);
  });

  // ---- Show saved names on the attachment cards ----
  function refreshLabels() {
    for (const chip of document.querySelectorAll('[download_url]')) {
      const info = parseDownloadUrl(chip.getAttribute('download_url'));
      const key = info && attachmentKey(info.url);
      const label = chip.querySelector(NAME_SELECTOR);
      if (!key || !label) continue;
      const renamed = names[key];
      if (!renamed && label.dataset.renamed === undefined) continue; // never touched by us
      const text = renamed || info.name;
      if (label.textContent !== text) label.textContent = text;
      if (renamed) {
        label.dataset.renamed = '';
        label.title = `Original name: ${info.name}`;
      } else {
        delete label.dataset.renamed;
        label.removeAttribute('title');
      }
    }
  }

  new MutationObserver(() => {
    if (popup && !popup.chip.isConnected) {
      const rebuilt = popup.root?.isConnected && findDraftChip(popup.root, popup.id);
      if (rebuilt) popup.chip = rebuilt; else dismiss();
    }
    if (!refreshTimer) {
      refreshTimer = setTimeout(() => { refreshTimer = null; refreshLabels(); }, 200);
    }
  }).observe(document.body, { childList: true, subtree: true });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (newValue) names[key] = newValue; else delete names[key];
    }
    refreshLabels();
  });

  chrome.storage.local.get(null).then(saved => { names = { ...saved, ...names }; refreshLabels(); });
})();
