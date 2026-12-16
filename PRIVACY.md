# Privacy Policy: Attachment Renamer for Gmail

Last updated: December 16, 2026

Attachment Renamer for Gmail lets you preview and rename email attachments in Gmail. It has no server, accounts, analytics, ads or tracking. The developer does not receive any of your data.

## What the extension handles

- **Attachment names and links**, read from the Gmail page you have open so the extension can show its popup.
- **Attachment contents**, downloaded from Google using your existing Gmail sign-in when you hover over a file that can be previewed, or when you rename an attachment in a draft. Contents are held in memory only and are not saved by the extension.
- **New names you give to received attachments**, saved in your browser's local extension storage with Gmail's identifiers for the message and attachment, so the new name can be shown again and used for downloads.

The extension does not collect your email address, password, contacts or message text.

## Where data goes

- Network requests go only to Google (`mail.google.com` and `googleusercontent.com`), to fetch your own attachments.
- When you rename an attachment in a draft, the renamed copy is uploaded to your draft through Gmail, as if you had attached it yourself. The original is then removed from the draft.
- When you choose Download, the file is saved to your computer by your browser.

Nothing is sold, shared with third parties, used for advertising or credit decisions, or read by the developer.

## Permissions

- **storage:** remembers new names on your device.
- **downloads:** saves attachments under their new names. While doing this, the browser tells the extension about each download as it starts. The extension checks whether it is a Gmail attachment, ignores it if not, and keeps no record.
- **Access to mail.google.com and googleusercontent.com:** shows the popup in Gmail and fetches attachments.

## Deleting your data

Choose **Restore original** to delete one saved name. Uninstalling the extension deletes all of them.

## Limited Use

The use of information received from Google APIs will adhere to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

## Changes and contact

Changes to this policy will be posted on this page. For questions, open an issue at https://github.com/shristipar/gmail-attachment-renamer/issues. Please don't include private information, because issues are public.

This extension is not made or endorsed by Google. Gmail is a trademark of Google LLC.
