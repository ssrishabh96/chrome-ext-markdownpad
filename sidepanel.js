/* ============================================================
   MarkdownPad — Side Panel Application
   Full Markdown editor with live preview, document management,
   and export capabilities. Pure JavaScript, no dependencies.
   ============================================================ */

'use strict';

/* ── Markdown Parser ───────────────────────────────────────── */
const MarkdownParser = {
  /**
   * Parse Markdown string to HTML
   * Supports: headings, bold, italic, strikethrough, inline code,
   * code blocks, links, images, lists (ul/ol/task), blockquotes,
   * tables, horizontal rules, line breaks, paragraphs.
   */
  parse(md) {
    if (!md) return '';

    // Normalize line endings
    let text = md.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Extract and protect code blocks first
    const codeBlocks = [];
    text = text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
      const idx = codeBlocks.length;
      const escapedCode = this.escapeHtml(code.replace(/\n$/, ''));
      const langLabel = lang ? `<span class="code-lang">${this.escapeHtml(lang)}</span>` : '';
      codeBlocks.push(`<pre>${langLabel}<code>${escapedCode}</code></pre>`);
      return `\x00CODEBLOCK${idx}\x00`;
    });

    // Extract and protect inline code
    const inlineCodes = [];
    text = text.replace(/`([^`\n]+?)`/g, (match, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code>${this.escapeHtml(code)}</code>`);
      return `\x00INLINECODE${idx}\x00`;
    });

    // Process blocks
    const lines = text.split('\n');
    let html = '';
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Code block placeholder
      const codeMatch = line.match(/^\x00CODEBLOCK(\d+)\x00$/);
      if (codeMatch) {
        html += codeBlocks[parseInt(codeMatch[1])];
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
        html += '<hr>';
        i++;
        continue;
      }

      // Heading
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const content = this.parseInline(headingMatch[2]);
        html += `<h${level}>${content}</h${level}>`;
        i++;
        continue;
      }

      // Table
      if (i + 1 < lines.length && /^\|.*\|$/.test(line.trim()) && /^\|[\s\-:|]+\|$/.test(lines[i + 1].trim())) {
        const tableResult = this.parseTable(lines, i);
        html += tableResult.html;
        i = tableResult.nextIndex;
        continue;
      }

      // Blockquote
      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        let j = i;
        while (j < lines.length && /^>\s?/.test(lines[j])) {
          quoteLines.push(lines[j].replace(/^>\s?/, ''));
          j++;
        }
        const quoteContent = this.parse(quoteLines.join('\n'));
        html += `<blockquote>${quoteContent}</blockquote>`;
        i = j;
        continue;
      }

      // Unordered list
      if (/^(\s*)([-*+])\s/.test(line)) {
        const listResult = this.parseList(lines, i, 'ul');
        html += listResult.html;
        i = listResult.nextIndex;
        continue;
      }

      // Ordered list
      if (/^(\s*)\d+\.\s/.test(line)) {
        const listResult = this.parseList(lines, i, 'ol');
        html += listResult.html;
        i = listResult.nextIndex;
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        i++;
        continue;
      }

      // Paragraph — collect consecutive non-empty, non-block lines
      const paraLines = [];
      let j = i;
      while (j < lines.length) {
        const pLine = lines[j];
        if (pLine.trim() === '') break;
        if (/^#{1,6}\s/.test(pLine)) break;
        if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(pLine.trim())) break;
        if (/^>\s?/.test(pLine)) break;
        if (/^(\s*)([-*+])\s/.test(pLine)) break;
        if (/^(\s*)\d+\.\s/.test(pLine)) break;
        if (/^\|.*\|$/.test(pLine.trim()) && j + 1 < lines.length && /^\|[\s\-:|]+\|$/.test(lines[j + 1].trim())) break;
        if (/^\x00CODEBLOCK\d+\x00$/.test(pLine)) break;
        paraLines.push(pLine);
        j++;
      }
      if (paraLines.length > 0) {
        const paraContent = paraLines.map(l => this.parseInline(l)).join('<br>');
        html += `<p>${paraContent}</p>`;
      }
      i = j;
    }

    // Restore inline code
    html = html.replace(/\x00INLINECODE(\d+)\x00/g, (_, idx) => inlineCodes[parseInt(idx)]);

    return html;
  },

  /**
   * Parse inline Markdown elements
   */
  parseInline(text) {
    if (!text) return '';

    // Escape HTML first (but not our placeholders)
    let result = this.escapeHtml(text);

    // Restore inline code placeholders (they were already escaped)
    // They'll be restored later in the main parse function

    // Images: ![alt](url)
    result = result.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');

    // Links: [text](url)
    result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Autolinks: <url>
    result = result.replace(/&lt;(https?:\/\/[^&]+)&gt;/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');

    // Bold + Italic: ***text*** or ___text___
    result = result.replace(/\*{3}(.+?)\*{3}/g, '<strong><em>$1</em></strong>');
    result = result.replace(/_{3}(.+?)_{3}/g, '<strong><em>$1</em></strong>');

    // Bold: **text** or __text__
    result = result.replace(/\*{2}(.+?)\*{2}/g, '<strong>$1</strong>');
    result = result.replace(/_{2}(.+?)_{2}/g, '<strong>$1</strong>');

    // Italic: *text* or _text_
    result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');
    result = result.replace(/(^|\s)_([^_]+?)_(\s|$)/g, '$1<em>$2</em>$3');

    // Strikethrough: ~~text~~
    result = result.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // Highlight: ==text==
    result = result.replace(/==(.+?)==/g, '<mark>$1</mark>');

    // Superscript: ^text^
    result = result.replace(/\^([^\^]+)\^/g, '<sup>$1</sup>');

    // Line break: two trailing spaces
    result = result.replace(/  $/gm, '<br>');

    return result;
  },

  /**
   * Parse a Markdown table
   */
  parseTable(lines, startIdx) {
    const headers = this.parseTableRow(lines[startIdx]);
    const alignments = this.parseTableAlignments(lines[startIdx + 1]);

    let html = '<table><thead><tr>';
    headers.forEach((header, i) => {
      const align = alignments[i] ? ` style="text-align:${alignments[i]}"` : '';
      html += `<th${align}>${this.parseInline(header.trim())}</th>`;
    });
    html += '</tr></thead><tbody>';

    let j = startIdx + 2;
    while (j < lines.length && /^\|.*\|$/.test(lines[j].trim())) {
      const cells = this.parseTableRow(lines[j]);
      html += '<tr>';
      cells.forEach((cell, i) => {
        const align = alignments[i] ? ` style="text-align:${alignments[i]}"` : '';
        html += `<td${align}>${this.parseInline(cell.trim())}</td>`;
      });
      html += '</tr>';
      j++;
    }

    html += '</tbody></table>';
    return { html, nextIndex: j };
  },

  parseTableRow(line) {
    return line.trim().replace(/^\||\|$/g, '').split('|');
  },

  parseTableAlignments(line) {
    return this.parseTableRow(line).map(cell => {
      const trimmed = cell.trim();
      if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
      if (trimmed.endsWith(':')) return 'right';
      if (trimmed.startsWith(':')) return 'left';
      return null;
    });
  },

  /**
   * Parse ordered/unordered/task lists
   */
  parseList(lines, startIdx, type) {
    const tag = type;
    let html = `<${tag}>`;
    let i = startIdx;

    const getIndent = (line) => {
      const m = line.match(/^(\s*)/);
      return m ? m[1].length : 0;
    };

    const baseIndent = getIndent(lines[i]);
    const listPattern = type === 'ul' ? /^(\s*)([-*+])\s(.*)$/ : /^(\s*)\d+\.\s(.*)$/;

    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === '') {
        // Allow one blank line within a list
        if (i + 1 < lines.length && (listPattern.test(lines[i + 1]) || getIndent(lines[i + 1]) > baseIndent)) {
          i++;
          continue;
        }
        break;
      }

      const currentIndent = getIndent(line);
      if (currentIndent < baseIndent && !listPattern.test(line.trimStart())) break;

      if (currentIndent > baseIndent) {
        // Nested list
        const nestedType = /^\s*([-*+])\s/.test(line) ? 'ul' : 'ol';
        const nestedResult = this.parseList(lines, i, nestedType);
        html += nestedResult.html;
        i = nestedResult.nextIndex;
        continue;
      }

      let content;
      if (type === 'ul') {
        const m = line.match(/^(\s*)([-*+])\s(.*)$/);
        if (!m) break;
        content = m[3];
      } else {
        const m = line.match(/^(\s*)\d+\.\s(.*)$/);
        if (!m) break;
        content = m[2];
      }

      // Task list item
      const taskMatch = content.match(/^\[([ xX])\]\s(.*)$/);
      if (taskMatch) {
        const checked = taskMatch[1] !== ' ' ? ' checked' : '';
        html += `<li class="task-list-item"><input type="checkbox"${checked} disabled> ${this.parseInline(taskMatch[2])}</li>`;
      } else {
        html += `<li>${this.parseInline(content)}</li>`;
      }
      i++;
    }

    html += `</${tag}>`;
    return { html, nextIndex: i };
  },

  /**
   * Escape HTML special characters
   */
  escapeHtml(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/g, c => map[c]);
  }
};


/* ── Document Manager ──────────────────────────────────────── */
class DocumentManager {
  constructor() {
    this.documents = [];
    this.currentDocId = null;
    this.loaded = false;
  }

  async load() {
    return new Promise((resolve) => {
      chrome.storage.local.get('markdownpad_documents', (result) => {
        this.documents = result.markdownpad_documents || [];
        if (this.documents.length === 0) {
          this.createDefault();
        }
        this.loaded = true;
        resolve(this.documents);
      });
    });
  }

  createDefault() {
    const doc = this.createDocument('Welcome to MarkdownPad', WELCOME_CONTENT);
    this.currentDocId = doc.id;
  }

  createDocument(title = 'Untitled', content = '') {
    const doc = {
      id: 'doc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      title: title,
      content: content,
      created: Date.now(),
      updated: Date.now(),
      wordCount: this.countWords(content)
    };
    this.documents.unshift(doc);
    this.save();
    return doc;
  }

  getDocument(id) {
    return this.documents.find(d => d.id === id);
  }

  getCurrent() {
    if (!this.currentDocId && this.documents.length > 0) {
      this.currentDocId = this.documents[0].id;
    }
    return this.getDocument(this.currentDocId);
  }

  updateDocument(id, updates) {
    const doc = this.getDocument(id);
    if (!doc) return;
    Object.assign(doc, updates, { updated: Date.now() });
    if (updates.content !== undefined) {
      doc.wordCount = this.countWords(updates.content);
    }
    this.save();
  }

  deleteDocument(id) {
    const idx = this.documents.findIndex(d => d.id === id);
    if (idx === -1) return;
    this.documents.splice(idx, 1);
    if (this.currentDocId === id) {
      this.currentDocId = this.documents.length > 0 ? this.documents[0].id : null;
      if (!this.currentDocId) {
        this.createDefault();
      }
    }
    this.save();
  }

  switchTo(id) {
    this.currentDocId = id;
  }

  search(query) {
    if (!query) return this.documents;
    const q = query.toLowerCase();
    return this.documents.filter(d =>
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q)
    );
  }

  save() {
    chrome.storage.local.set({ markdownpad_documents: this.documents });
  }

  countWords(text) {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(w => w.length > 0).length;
  }

  formatDate(ts) {
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;

    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
}


/* ── Welcome Content ───────────────────────────────────────── */
const WELCOME_CONTENT = `# Welcome to MarkdownPad! 📝

Your **Markdown editor** right inside Chrome's side panel. Write, preview, and export — all without leaving your browser.

## Quick Start

### Formatting

You can make text **bold**, *italic*, or ~~strikethrough~~. Use \`inline code\` for code snippets.

### Lists

- First item
- Second item
  - Nested item
- Third item

1. Ordered item
2. Another item
3. Last item

### Task Lists

- [x] Learn MarkdownPad basics
- [x] Try the live preview
- [ ] Write something amazing
- [ ] Export to HTML

### Code Blocks

\`\`\`javascript
function greet(name) {
  console.log(\`Hello, \${name}!\`);
}

greet('MarkdownPad');
\`\`\`

### Blockquotes

> "The best writing tool is the one you actually use."
>
> — Every developer, ever

### Tables

| Feature | Status | Notes |
|---------|:------:|-------|
| Live Preview | ✅ | Real-time |
| Dark Mode | ✅ | System-aware |
| Export | ✅ | MD, HTML |
| Documents | ✅ | Unlimited |

### Links & Images

Check out [Chrome Extensions](https://developer.chrome.com/docs/extensions/) for more!

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl+B | Bold |
| Ctrl+I | Italic |
| Ctrl+K | Link |
| Ctrl+\` | Inline code |
| Ctrl+H | Heading |
| Ctrl+S | Save |
| Alt+P | Toggle preview |
| Alt+N | New document |

---

*Happy writing! ✍️*
`;


/* ── Application Controller ────────────────────────────────── */
class MarkdownPadApp {
  constructor() {
    this.docManager = new DocumentManager();
    this.settings = {};
    this.autoSaveTimer = null;
    this.previewDebounce = null;

    // DOM refs
    this.editor = document.getElementById('editor');
    this.previewContent = document.getElementById('previewContent');
    this.lineNumbers = document.getElementById('lineNumbers');
    this.contentArea = document.getElementById('contentArea');
    this.docTitle = document.getElementById('docTitle');
    this.saveIndicator = document.getElementById('saveIndicator');
    this.wordCountEl = document.getElementById('wordCount');
    this.charCountEl = document.getElementById('charCount');
    this.readTimeEl = document.getElementById('readTime');
    this.cursorPosEl = document.getElementById('cursorPos');
    this.toast = document.getElementById('toast');

    this.init();
  }

  async init() {
    await this.loadSettings();
    await this.docManager.load();
    this.applySettings();
    this.loadCurrentDocument();
    this.bindEvents();
    this.updateView('split');
    this.updatePreview();
    this.updateStats();
    this.updateLineNumbers();

    // Track engagement
    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('app_opened');
    }
  }

  /* ── Settings ──────────────────────────────────── */
  async loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get('markdownpad_settings', (result) => {
        this.settings = result.markdownpad_settings || {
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
        };
        resolve();
      });
    });
  }

  saveSettings() {
    chrome.storage.local.set({ markdownpad_settings: this.settings });
  }

  applySettings() {
    // Theme
    if (this.settings.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else if (this.settings.theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    // Editor font
    this.editor.style.fontSize = `${this.settings.fontSize}px`;
    this.editor.style.fontFamily = this.settings.fontFamily || 'monospace';
    this.editor.style.tabSize = this.settings.tabSize || 2;
    this.editor.spellcheck = this.settings.spellCheck !== false;

    // Word wrap
    this.editor.style.whiteSpace = this.settings.wordWrap ? 'pre-wrap' : 'pre';
    this.editor.style.overflowX = this.settings.wordWrap ? 'hidden' : 'auto';

    // Line numbers
    this.lineNumbers.classList.toggle('hidden', !this.settings.lineNumbers);
    this.lineNumbers.style.fontSize = `${this.settings.fontSize}px`;

    // Apply to settings UI
    const themeSelect = document.getElementById('settingTheme');
    const fontSizeSlider = document.getElementById('settingFontSize');
    const fontSizeValue = document.getElementById('fontSizeValue');
    const tabSizeSelect = document.getElementById('settingTabSize');
    const fontSelect = document.getElementById('settingFont');
    const lineNumbersCb = document.getElementById('settingLineNumbers');
    const wordWrapCb = document.getElementById('settingWordWrap');
    const autoSaveCb = document.getElementById('settingAutoSave');
    const spellCheckCb = document.getElementById('settingSpellCheck');

    if (themeSelect) themeSelect.value = this.settings.theme || 'system';
    if (fontSizeSlider) fontSizeSlider.value = this.settings.fontSize || 14;
    if (fontSizeValue) fontSizeValue.textContent = `${this.settings.fontSize || 14}px`;
    if (tabSizeSelect) tabSizeSelect.value = String(this.settings.tabSize || 2);
    if (fontSelect) fontSelect.value = this.settings.fontFamily || 'monospace';
    if (lineNumbersCb) lineNumbersCb.checked = this.settings.lineNumbers !== false;
    if (wordWrapCb) wordWrapCb.checked = this.settings.wordWrap !== false;
    if (autoSaveCb) autoSaveCb.checked = this.settings.autoSave !== false;
    if (spellCheckCb) spellCheckCb.checked = this.settings.spellCheck !== false;
  }

  /* ── Document Loading ──────────────────────────── */
  loadCurrentDocument() {
    const doc = this.docManager.getCurrent();
    if (!doc) return;

    this.editor.value = doc.content || '';
    this.docTitle.textContent = doc.title || 'Untitled';
    this.updatePreview();
    this.updateStats();
    this.updateLineNumbers();
    this.setSaveIndicator('saved');
  }

  /* ── Event Binding ─────────────────────────────── */
  bindEvents() {
    // Editor input
    this.editor.addEventListener('input', () => {
      this.onEditorInput();
    });

    this.editor.addEventListener('scroll', () => {
      this.syncLineNumberScroll();
    });

    this.editor.addEventListener('click', () => this.updateCursorPosition());
    this.editor.addEventListener('keyup', () => this.updateCursorPosition());

    // Tab key handling
    this.editor.addEventListener('keydown', (e) => this.handleEditorKeydown(e));

    // Document title editing
    this.docTitle.addEventListener('blur', () => {
      const doc = this.docManager.getCurrent();
      if (doc) {
        const newTitle = this.docTitle.textContent.trim() || 'Untitled';
        this.docTitle.textContent = newTitle;
        this.docManager.updateDocument(doc.id, { title: newTitle });
      }
    });

    this.docTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.docTitle.blur();
      }
    });

    // View buttons
    document.getElementById('viewEditorBtn').addEventListener('click', () => this.updateView('editor'));
    document.getElementById('viewSplitBtn').addEventListener('click', () => this.updateView('split'));
    document.getElementById('viewPreviewBtn').addEventListener('click', () => this.updateView('preview'));

    // Document manager
    document.getElementById('docManagerBtn').addEventListener('click', () => this.openDocManager());
    document.getElementById('closeDocManager').addEventListener('click', () => this.closeOverlay('docManagerOverlay'));
    document.getElementById('newDocBtn').addEventListener('click', () => this.createNewDocument());
    document.getElementById('importDocBtn').addEventListener('click', () => document.getElementById('importFileInput').click());
    document.getElementById('importFileInput').addEventListener('change', (e) => this.importFile(e));
    document.getElementById('docSearchInput').addEventListener('input', (e) => this.renderDocList(e.target.value));

    // Export
    document.getElementById('exportBtn').addEventListener('click', () => this.openOverlay('exportOverlay'));
    document.getElementById('closeExport').addEventListener('click', () => this.closeOverlay('exportOverlay'));
    document.getElementById('exportMd').addEventListener('click', () => this.exportMarkdown());
    document.getElementById('exportHtml').addEventListener('click', () => this.exportHTML());
    document.getElementById('exportCopyHtml').addEventListener('click', () => this.copyHTML());
    document.getElementById('exportCopyMd').addEventListener('click', () => this.copyMarkdown());

    // Settings
    document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
    document.getElementById('closeSettings').addEventListener('click', () => this.closeOverlay('settingsOverlay'));

    // Settings controls
    document.getElementById('settingTheme').addEventListener('change', (e) => {
      this.settings.theme = e.target.value;
      this.saveSettings();
      this.applySettings();
    });

    document.getElementById('settingFontSize').addEventListener('input', (e) => {
      this.settings.fontSize = parseInt(e.target.value);
      document.getElementById('fontSizeValue').textContent = `${this.settings.fontSize}px`;
      this.saveSettings();
      this.applySettings();
    });

    document.getElementById('settingTabSize').addEventListener('change', (e) => {
      this.settings.tabSize = parseInt(e.target.value);
      this.saveSettings();
      this.applySettings();
    });

    document.getElementById('settingFont').addEventListener('change', (e) => {
      this.settings.fontFamily = e.target.value;
      this.saveSettings();
      this.applySettings();
    });

    document.getElementById('settingLineNumbers').addEventListener('change', (e) => {
      this.settings.lineNumbers = e.target.checked;
      this.saveSettings();
      this.applySettings();
      this.updateLineNumbers();
    });

    document.getElementById('settingWordWrap').addEventListener('change', (e) => {
      this.settings.wordWrap = e.target.checked;
      this.saveSettings();
      this.applySettings();
    });

    document.getElementById('settingAutoSave').addEventListener('change', (e) => {
      this.settings.autoSave = e.target.checked;
      this.saveSettings();
    });

    document.getElementById('settingSpellCheck').addEventListener('change', (e) => {
      this.settings.spellCheck = e.target.checked;
      this.saveSettings();
      this.applySettings();
    });

    // Formatting toolbar
    document.querySelectorAll('.mp-tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action) this.handleToolbarAction(action);
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleGlobalKeydown(e));

    // Divider resize
    this.initDividerResize();

    // Overlay background click to close
    ['docManagerOverlay', 'exportOverlay', 'settingsOverlay'].forEach(id => {
      const overlay = document.getElementById(id);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this.closeOverlay(id);
      });
    });

    // Messages from background
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.type === 'INSERT_TEXT') {
        this.insertAtCursor(msg.text);
      } else if (msg.type === 'NEW_DOCUMENT') {
        this.createNewDocument();
      } else if (msg.type === 'TOGGLE_PREVIEW') {
        this.cycleView();
      }
    });
  }

  /* ── Editor Input ──────────────────────────────── */
  onEditorInput() {
    this.updatePreviewDebounced();
    this.updateStats();
    this.updateLineNumbers();
    this.updateCursorPosition();
    this.scheduleAutoSave();
    this.setSaveIndicator('unsaved');
  }

  updatePreviewDebounced() {
    if (this.previewDebounce) clearTimeout(this.previewDebounce);
    this.previewDebounce = setTimeout(() => {
      this.updatePreview();
    }, 120);
  }

  updatePreview() {
    const md = this.editor.value;
    try {
      this.previewContent.innerHTML = MarkdownParser.parse(md);
    } catch (err) {
      console.error('Parse error:', err);
      this.previewContent.innerHTML = '<p style="color:red">Preview error — check your Markdown syntax.</p>';
    }
  }

  /* ── Stats & Line Numbers ──────────────────────── */
  updateStats() {
    const text = this.editor.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const readMin = Math.max(1, Math.ceil(words / 200));

    this.wordCountEl.textContent = `${words} word${words !== 1 ? 's' : ''}`;
    this.charCountEl.textContent = `${chars} char${chars !== 1 ? 's' : ''}`;
    this.readTimeEl.textContent = `${readMin} min read`;
  }

  updateCursorPosition() {
    const pos = this.editor.selectionStart;
    const text = this.editor.value.substring(0, pos);
    const lines = text.split('\n');
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    this.cursorPosEl.textContent = `Ln ${line}, Col ${col}`;
  }

  updateLineNumbers() {
    if (!this.settings.lineNumbers) return;

    const lines = this.editor.value.split('\n');
    const count = lines.length;
    let html = '';
    for (let i = 1; i <= count; i++) {
      html += `<div class="mp-line-num">${i}</div>`;
    }
    this.lineNumbers.innerHTML = html;
  }

  syncLineNumberScroll() {
    this.lineNumbers.scrollTop = this.editor.scrollTop;
  }

  /* ── Auto-Save ─────────────────────────────────── */
  scheduleAutoSave() {
    if (!this.settings.autoSave) return;
    if (this.autoSaveTimer) clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      this.saveCurrentDocument();
    }, this.settings.autoSaveInterval || 3000);
  }

  saveCurrentDocument() {
    const doc = this.docManager.getCurrent();
    if (!doc) return;
    this.docManager.updateDocument(doc.id, {
      content: this.editor.value,
      title: this.docTitle.textContent.trim() || 'Untitled'
    });
    this.setSaveIndicator('saved');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('document_saved');
    }
  }

  setSaveIndicator(state) {
    if (state === 'saved') {
      this.saveIndicator.textContent = '✓ Saved';
      this.saveIndicator.className = 'mp-save-indicator saved';
    } else if (state === 'saving') {
      this.saveIndicator.textContent = 'Saving...';
      this.saveIndicator.className = 'mp-save-indicator saving';
    } else {
      this.saveIndicator.textContent = '● Modified';
      this.saveIndicator.className = 'mp-save-indicator';
    }
  }

  /* ── View Management ───────────────────────────── */
  updateView(mode) {
    this.contentArea.setAttribute('data-view', mode);

    document.querySelectorAll('.mp-view-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === mode);
    });

    // Show/hide toolbar in preview-only mode
    const toolbar = document.getElementById('formattingToolbar');
    toolbar.style.display = mode === 'preview' ? 'none' : '';

    if (mode !== 'preview') {
      this.updateLineNumbers();
    }
  }

  cycleView() {
    const current = this.contentArea.getAttribute('data-view');
    const order = ['editor', 'split', 'preview'];
    const nextIdx = (order.indexOf(current) + 1) % order.length;
    this.updateView(order[nextIdx]);
  }

  /* ── Toolbar Actions ───────────────────────────── */
  handleToolbarAction(action) {
    const actions = {
      heading: () => this.wrapSelection('# ', '', true),
      bold: () => this.wrapSelection('**', '**'),
      italic: () => this.wrapSelection('*', '*'),
      strikethrough: () => this.wrapSelection('~~', '~~'),
      code: () => this.wrapSelection('`', '`'),
      codeblock: () => this.wrapSelection('\n```\n', '\n```\n'),
      link: () => {
        const sel = this.getSelection();
        if (sel) {
          this.wrapSelection('[', '](url)');
        } else {
          this.insertAtCursor('[link text](url)');
        }
      },
      image: () => this.insertAtCursor('![alt text](image-url)'),
      ul: () => this.wrapSelection('- ', '', true),
      ol: () => this.wrapSelection('1. ', '', true),
      tasklist: () => this.wrapSelection('- [ ] ', '', true),
      quote: () => this.wrapSelection('> ', '', true),
      table: () => this.insertAtCursor('\n| Header 1 | Header 2 | Header 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n| Cell 4   | Cell 5   | Cell 6   |\n'),
      hr: () => this.insertAtCursor('\n---\n')
    };

    if (actions[action]) {
      actions[action]();
      this.editor.focus();
      this.onEditorInput();

      if (window.EngagementTracker) {
        window.EngagementTracker.trackEvent(`toolbar_${action}`);
      }
    }
  }

  /* ── Text Manipulation Helpers ─────────────────── */
  getSelection() {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    return this.editor.value.substring(start, end);
  }

  wrapSelection(prefix, suffix, linePrefix = false) {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const selected = this.editor.value.substring(start, end);

    let replacement;
    if (linePrefix && !selected) {
      replacement = prefix + 'text';
    } else if (linePrefix) {
      replacement = selected.split('\n').map(line => prefix + line).join('\n');
    } else {
      replacement = prefix + (selected || 'text') + suffix;
    }

    this.editor.setRangeText(replacement, start, end, 'select');
  }

  insertAtCursor(text) {
    const start = this.editor.selectionStart;
    this.editor.setRangeText(text, start, start, 'end');
  }

  /* ── Keyboard Handling ─────────────────────────── */
  handleEditorKeydown(e) {
    // Tab key — insert spaces
    if (e.key === 'Tab') {
      e.preventDefault();
      const tabStr = ' '.repeat(this.settings.tabSize || 2);

      if (e.shiftKey) {
        // Outdent
        const start = this.editor.selectionStart;
        const lineStart = this.editor.value.lastIndexOf('\n', start - 1) + 1;
        const lineText = this.editor.value.substring(lineStart, start);
        if (lineText.startsWith(tabStr)) {
          this.editor.setRangeText('', lineStart, lineStart + tabStr.length, 'end');
        }
      } else {
        this.insertAtCursor(tabStr);
      }
      this.onEditorInput();
      return;
    }

    // Enter key — auto-continue lists
    if (e.key === 'Enter' && !e.shiftKey) {
      const pos = this.editor.selectionStart;
      const text = this.editor.value;
      const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
      const currentLine = text.substring(lineStart, pos);

      // Unordered list continuation
      const ulMatch = currentLine.match(/^(\s*)([-*+])\s(.*)$/);
      if (ulMatch) {
        if (ulMatch[3].trim() === '') {
          // Empty list item — end the list
          e.preventDefault();
          this.editor.setRangeText('\n', lineStart, pos, 'end');
          this.onEditorInput();
          return;
        }
        e.preventDefault();
        this.insertAtCursor(`\n${ulMatch[1]}${ulMatch[2]} `);
        this.onEditorInput();
        return;
      }

      // Ordered list continuation
      const olMatch = currentLine.match(/^(\s*)(\d+)\.\s(.*)$/);
      if (olMatch) {
        if (olMatch[3].trim() === '') {
          e.preventDefault();
          this.editor.setRangeText('\n', lineStart, pos, 'end');
          this.onEditorInput();
          return;
        }
        e.preventDefault();
        const nextNum = parseInt(olMatch[2]) + 1;
        this.insertAtCursor(`\n${olMatch[1]}${nextNum}. `);
        this.onEditorInput();
        return;
      }

      // Task list continuation
      const taskMatch = currentLine.match(/^(\s*)([-*+])\s\[[ xX]\]\s(.*)$/);
      if (taskMatch) {
        if (taskMatch[3].trim() === '') {
          e.preventDefault();
          this.editor.setRangeText('\n', lineStart, pos, 'end');
          this.onEditorInput();
          return;
        }
        e.preventDefault();
        this.insertAtCursor(`\n${taskMatch[1]}${taskMatch[2]} [ ] `);
        this.onEditorInput();
        return;
      }

      // Blockquote continuation
      const quoteMatch = currentLine.match(/^(>\s?).+$/);
      if (quoteMatch) {
        e.preventDefault();
        this.insertAtCursor(`\n${quoteMatch[1]}`);
        this.onEditorInput();
        return;
      }
    }
  }

  handleGlobalKeydown(e) {
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key === 'b') {
      e.preventDefault();
      this.handleToolbarAction('bold');
    } else if (mod && e.key === 'i') {
      e.preventDefault();
      this.handleToolbarAction('italic');
    } else if (mod && e.key === 'k') {
      e.preventDefault();
      this.handleToolbarAction('link');
    } else if (mod && e.key === '`') {
      e.preventDefault();
      this.handleToolbarAction('code');
    } else if (mod && e.key === 'h') {
      e.preventDefault();
      this.handleToolbarAction('heading');
    } else if (mod && e.key === 's') {
      e.preventDefault();
      this.saveCurrentDocument();
      this.showToast('Document saved');
    } else if (e.key === 'Escape') {
      this.closeAllOverlays();
    }
  }

  /* ── Document Manager UI ───────────────────────── */
  openDocManager() {
    this.saveCurrentDocument();
    this.renderDocList();
    this.openOverlay('docManagerOverlay');
    setTimeout(() => document.getElementById('docSearchInput').focus(), 100);

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('doc_manager_opened');
    }
  }

  renderDocList(query = '') {
    const docs = this.docManager.search(query);
    const list = document.getElementById('docList');

    if (docs.length === 0) {
      list.innerHTML = '<div class="mp-doc-empty">No documents found</div>';
      return;
    }

    list.innerHTML = docs.map(doc => `
      <div class="mp-doc-item ${doc.id === this.docManager.currentDocId ? 'active' : ''}"
           data-id="${doc.id}" role="listitem" tabindex="0">
        <div class="mp-doc-item-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="mp-doc-item-info">
          <div class="mp-doc-item-name">${this.escapeHtml(doc.title)}</div>
          <div class="mp-doc-item-meta">${doc.wordCount || 0} words · ${this.docManager.formatDate(doc.updated)}</div>
        </div>
        <div class="mp-doc-item-actions">
          <button class="mp-doc-delete-btn" data-delete-id="${doc.id}" title="Delete" aria-label="Delete document">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');

    // Event listeners for doc items
    list.querySelectorAll('.mp-doc-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.mp-doc-delete-btn')) return;
        const id = item.dataset.id;
        this.switchDocument(id);
      });
    });

    // Delete buttons
    list.querySelectorAll('.mp-doc-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.deleteId;
        if (this.docManager.documents.length <= 1) {
          this.showToast('Cannot delete the last document');
          return;
        }
        this.docManager.deleteDocument(id);
        this.loadCurrentDocument();
        this.renderDocList(document.getElementById('docSearchInput').value);
        this.showToast('Document deleted');
      });
    });
  }

  switchDocument(id) {
    this.saveCurrentDocument();
    this.docManager.switchTo(id);
    this.loadCurrentDocument();
    this.closeOverlay('docManagerOverlay');
  }

  createNewDocument() {
    this.saveCurrentDocument();
    const doc = this.docManager.createDocument();
    this.docManager.switchTo(doc.id);
    this.loadCurrentDocument();
    this.closeOverlay('docManagerOverlay');
    this.editor.focus();
    this.showToast('New document created');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('document_created');
    }
  }

  async importFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const title = file.name.replace(/\.(md|markdown|txt)$/, '');
      this.saveCurrentDocument();
      const doc = this.docManager.createDocument(title, text);
      this.docManager.switchTo(doc.id);
      this.loadCurrentDocument();
      this.closeOverlay('docManagerOverlay');
      this.showToast(`Imported: ${title}`);

      if (window.EngagementTracker) {
        window.EngagementTracker.trackEvent('document_imported');
      }
    } catch (err) {
      this.showToast('Failed to import file');
    }

    // Reset file input
    event.target.value = '';
  }

  /* ── Export ─────────────────────────────────────── */
  exportMarkdown() {
    const doc = this.docManager.getCurrent();
    if (!doc) return;

    const blob = new Blob([this.editor.value], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(doc.title || 'document').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);

    this.closeOverlay('exportOverlay');
    this.showToast('Markdown exported');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('export_markdown');
    }
  }

  exportHTML() {
    const doc = this.docManager.getCurrent();
    if (!doc) return;

    const html = MarkdownParser.parse(this.editor.value);
    chrome.runtime.sendMessage({
      type: 'EXPORT_HTML',
      html: html,
      title: doc.title
    });

    this.closeOverlay('exportOverlay');
    this.showToast('HTML exported');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('export_html');
    }
  }

  async copyHTML() {
    const html = MarkdownParser.parse(this.editor.value);
    try {
      await navigator.clipboard.writeText(html);
      this.showToast('HTML copied to clipboard');
    } catch {
      this.showToast('Failed to copy');
    }
    this.closeOverlay('exportOverlay');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('copy_html');
    }
  }

  async copyMarkdown() {
    try {
      await navigator.clipboard.writeText(this.editor.value);
      this.showToast('Markdown copied to clipboard');
    } catch {
      this.showToast('Failed to copy');
    }
    this.closeOverlay('exportOverlay');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('copy_markdown');
    }
  }

  /* ── Settings UI ───────────────────────────────── */
  openSettings() {
    this.applySettings(); // Sync UI
    this.openOverlay('settingsOverlay');

    if (window.EngagementTracker) {
      window.EngagementTracker.trackEvent('settings_opened');
    }
  }

  /* ── Divider Resize ────────────────────────────── */
  initDividerResize() {
    const divider = document.getElementById('divider');
    let isResizing = false;

    divider.addEventListener('mousedown', (e) => {
      isResizing = true;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;

      const containerRect = this.contentArea.getBoundingClientRect();
      const ratio = (e.clientX - containerRect.left) / containerRect.width;
      const clamped = Math.max(0.2, Math.min(0.8, ratio));

      const editorPane = document.getElementById('editorPane');
      const previewPane = document.getElementById('previewPane');

      editorPane.style.flex = `0 0 ${clamped * 100}%`;
      previewPane.style.flex = `0 0 ${(1 - clamped) * 100}%`;
    });

    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  /* ── Overlay Helpers ───────────────────────────── */
  openOverlay(id) {
    document.getElementById(id).setAttribute('aria-hidden', 'false');
  }

  closeOverlay(id) {
    document.getElementById(id).setAttribute('aria-hidden', 'true');
  }

  closeAllOverlays() {
    ['docManagerOverlay', 'exportOverlay', 'settingsOverlay'].forEach(id => {
      this.closeOverlay(id);
    });
  }

  /* ── Toast ─────────────────────────────────────── */
  showToast(message, duration = 2000) {
    this.toast.textContent = message;
    this.toast.classList.add('visible');
    setTimeout(() => {
      this.toast.classList.remove('visible');
    }, duration);
  }

  /* ── Utility ───────────────────────────────────── */
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}


/* ── Initialize ────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  new MarkdownPadApp();
});
