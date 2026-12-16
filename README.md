# Attachment Renamer for Gmail

Hover over an attachment in an open Gmail message to preview it, give it a new name, and download it under that name.

## Install (Chrome, Edge, Brave)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Reload Gmail.

## How it works

- **Rename** (or Enter) saves the name in this browser and shows it on the attachment card.
- **Download** saves the name and downloads the file. Gmail's own download button uses the saved name too.
- The file extension is kept. Esc or a click in Gmail closes the popup.
- Previews: PDF, images, text/CSV, and common audio/video, up to 25 MB. Other files can still be renamed.

## Drafts

Hover over an attachment in a draft, type a name and click **Rename**. Recipients get the file under the new name.
Gmail has no rename for drafts, so the extension attaches a renamed copy, waits for the upload, then removes the original.
If anything fails, the original stays. Wait for the popup to close before sending. Google Drive links can't be renamed this way.

## Limits

- Gmail doesn't allow changing a received email, so for received mail the new name exists only in this browser. Other devices, forwards and "Download all" zips keep the original name.
- Works on attachment cards in an open message, not the small chips in the inbox list.
- It depends on Gmail's page markup (`download_url` and `.aV3` in received mail, the selectors at the top of `draft.js` for drafts), which Google can change.
- Nothing is sent anywhere except Gmail itself.

## Publishing

`store/build.sh` creates the upload zip in `dist/`. Listing text and images are in `store/`. See the [privacy policy](PRIVACY.md).

## Tests

`node --test`

This project is not made or endorsed by Google. Gmail is a trademark of Google LLC.
