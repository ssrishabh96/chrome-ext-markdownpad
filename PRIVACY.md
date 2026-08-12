# Privacy Policy — MarkdownPad

**Last Updated:** August 9, 2026

## Overview

MarkdownPad is a Markdown editor Chrome extension that operates entirely on your device. Your privacy is our top priority — we collect no data, send nothing to any server, and have no accounts or analytics.

## Data Collection

**We collect NO data.** Specifically:

- ❌ No personal information
- ❌ No browsing history
- ❌ No usage analytics
- ❌ No crash reports
- ❌ No telemetry
- ❌ No cookies or tracking pixels

## Data Storage

All data is stored **locally on your device** using Chrome's `chrome.storage.local` API:

- **Documents:** Your Markdown documents and their metadata (title, word count, timestamps)
- **Settings:** Your editor preferences (theme, font size, etc.)
- **Engagement data:** Local-only usage metrics (session count, feature discovery) — never transmitted

This data:
- Never leaves your device
- Is not accessible to any server, website, or third party
- Is automatically removed when you uninstall the extension
- Can be cleared via Chrome's extension storage settings

## Permissions Explained

| Permission | Why We Need It |
|-----------|---------------|
| `sidePanel` | To display the editor in Chrome's side panel |
| `storage` | To save your documents and settings locally |
| `commands` | To register keyboard shortcuts |
| `contextMenus` | To add "Send to MarkdownPad" to the right-click menu |
| `activeTab` | To access selected text when using the context menu |

## Network Requests

MarkdownPad makes **zero network requests**. No data is ever sent to or received from any external server. The extension works completely offline.

## Third-Party Services

MarkdownPad uses **no third-party services** — no analytics providers, no cloud storage, no API services.

## Changes to This Policy

If we ever change this privacy policy, the changes will be reflected in the extension update notes and this document will be updated with a new date.

## Contact

For questions about this privacy policy, please open an issue on the extension's repository.
