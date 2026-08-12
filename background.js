/* ============================================================
   MarkdownPad — Background Service Worker
   Manages side panel, context menus, commands, and messaging.
   ============================================================ */

'use strict';

// ── Installation & Onboarding ────────────────────────────────
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('onboarding.html') });
    chrome.storage.local.set({
      markdownpad_installed: Date.now(),
      markdownpad_settings: {
        theme: 'system',
        fontSize: 14,
        lineNumbers: true,
        wordWrap: true,
        autoSave: true,
        autoSaveInterval: 3000,
        previewMode: 'split',
        tabSize: 2,
        spellCheck: true,
        fontFamily: 'monospace'
      }
    });
  }
});

// ── Side Panel Behavior ──────────────────────────────────────
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
  .catch(err => console.error('Side panel behavior error:', err));

// ── Context Menus ────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'send-to-markdownpad',
    title: 'Send to MarkdownPad',
    contexts: ['selection']
  });
  chrome.contextMenus.create({
    id: 'send-link-to-markdownpad',
    title: 'Send link as Markdown',
    contexts: ['link']
  });
  chrome.contextMenus.create({
    id: 'send-image-to-markdownpad',
    title: 'Send image as Markdown',
    contexts: ['image']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'send-to-markdownpad') {
    const text = info.selectionText || '';
    sendToSidePanel({ type: 'INSERT_TEXT', text });
  } else if (info.menuItemId === 'send-link-to-markdownpad') {
    const md = `[${info.linkUrl}](${info.linkUrl})`;
    sendToSidePanel({ type: 'INSERT_TEXT', text: md });
  } else if (info.menuItemId === 'send-image-to-markdownpad') {
    const md = `![Image](${info.srcUrl})`;
    sendToSidePanel({ type: 'INSERT_TEXT', text: md });
  }
});

// ── Command Handling ─────────────────────────────────────────
chrome.commands.onCommand.addListener((command) => {
  if (command === 'new-document') {
    sendToSidePanel({ type: 'NEW_DOCUMENT' });
  } else if (command === 'toggle-preview') {
    sendToSidePanel({ type: 'TOGGLE_PREVIEW' });
  }
});

// ── Message Routing ──────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get('markdownpad_settings', (result) => {
      sendResponse(result.markdownpad_settings || {});
    });
    return true;
  }
  if (message.type === 'SAVE_SETTINGS') {
    chrome.storage.local.set({ markdownpad_settings: message.settings }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  if (message.type === 'GET_DOCUMENTS') {
    chrome.storage.local.get('markdownpad_documents', (result) => {
      sendResponse(result.markdownpad_documents || []);
    });
    return true;
  }
  if (message.type === 'SAVE_DOCUMENTS') {
    chrome.storage.local.set({ markdownpad_documents: message.documents }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  if (message.type === 'EXPORT_HTML') {
    handleExportHTML(message.html, message.title);
    sendResponse({ success: true });
    return true;
  }
});

function sendToSidePanel(message) {
  chrome.runtime.sendMessage(message).catch(() => {
    // Side panel might not be open
  });
}

async function handleExportHTML(html, title) {
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title || 'Markdown Export'}</title>
<style>
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1a1a1a; line-height: 1.6; }
h1, h2, h3, h4, h5, h6 { margin-top: 1.5em; margin-bottom: 0.5em; font-weight: 600; }
h1 { font-size: 2em; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.3em; }
h2 { font-size: 1.5em; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3em; }
code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
pre { background: #1e1e2e; color: #cdd6f4; padding: 16px; border-radius: 8px; overflow-x: auto; }
pre code { background: transparent; padding: 0; color: inherit; }
blockquote { border-left: 4px solid #6366f1; padding: 0.5em 1em; margin-left: 0; background: #f0f0ff; color: #374151; }
table { border-collapse: collapse; width: 100%; margin: 1em 0; }
th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; }
th { background: #f9fafb; font-weight: 600; }
img { max-width: 100%; height: auto; border-radius: 8px; }
a { color: #6366f1; text-decoration: none; }
a:hover { text-decoration: underline; }
hr { border: none; border-top: 2px solid #e5e7eb; margin: 2em 0; }
.task-list-item { list-style: none; margin-left: -1.5em; }
.task-list-item input[type="checkbox"] { margin-right: 0.5em; }
</style>
</head>
<body>${html}</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  chrome.downloads.download({
    url: url,
    filename: `${(title || 'markdown-export').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.html`,
    saveAs: true
  });
}
