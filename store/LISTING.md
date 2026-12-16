# Chrome Web Store listing

Copy each section into the matching field of the developer dashboard.

## Store listing tab

**Name** (comes from the manifest): Attachment Renamer for Gmail

**Summary** (comes from the manifest): Hover over a Gmail attachment to preview and rename it, in received mail and in drafts.

**Category:** Workflow & Planning (or the closest productivity category)

**Language:** English

**Description:**

Give your Gmail attachments sensible names without downloading them first.

Hover over an attachment to see a preview, type a new name, and you're done. No more "scan_001.pdf".

IN RECEIVED MAIL
• Preview the file, then download it under the name you choose
• Gmail's own download button uses your new name too
• Your names are remembered in this browser, and you can restore the original at any time

IN DRAFTS
• Rename an attachment before you send it, so recipients see the new name
• The original is removed only after the renamed copy has uploaded

PREVIEWS
PDFs, images, text and CSV files, and common audio and video formats, up to 25 MB. Other file types can be renamed without a preview.

PRIVATE BY DESIGN
No account, ads or tracking. The extension talks only to Google, to fetch your own attachments. The names you choose stay in your browser.

GOOD TO KNOW
• Gmail doesn't allow changes to email you've received, so those names appear only in this browser. Forwards and "Download all" keep the original names.
• Draft renaming works on attached files up to 25 MB, not Google Drive links.
• Works on attachments in an open message or draft, not in the inbox list.

This extension is not made or endorsed by Google. Gmail is a trademark of Google LLC.

**Images:** store icon is `icons/128.png`; screenshots are `store/screenshot-1.png` and `store/screenshot-2.png`; small promo tile is `store/promo-440x280.png`.

## Privacy tab

**Single purpose:** Preview and rename Gmail attachments.

**storage justification:** Saves the new names the user gives to received attachments, locally, so they can be shown again and used for downloads.

**downloads justification:** Downloads an attachment under the user's chosen name, and applies that name when the user clicks Gmail's own download button.

**Host permission justification:** mail.google.com is needed to show the popup on Gmail's attachments and to fetch an attachment for preview or renaming. Gmail can redirect attachment requests to googleusercontent.com, so access to that host is needed to read the file.

**Remote code:** No, I am not using remote code.

**Data usage:** Tick "Personal communications" (the extension handles email attachments) and "Website content". Leave the rest unticked. Tick all three certification statements after checking you agree with them.

**Privacy policy URL:** https://github.com/shristipar/gmail-attachment-renamer/blob/main/PRIVACY.md

## Test instructions for reviewers

1. Sign in to Gmail and open an email with a PDF or image attached.
2. Hover over the attachment card for about half a second. A popup shows a preview and a name field.
3. Type a new name and click Download. The file is saved under that name.
4. Compose a new message and attach a small file. Hover over it, type a new name and click Rename. The attachment is replaced by a copy with the new name.
