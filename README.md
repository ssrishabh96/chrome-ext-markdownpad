# MarkdownPad — Markdown Editor & Live Preview

Write and preview Markdown right in Chrome's side panel. No cloud, no accounts, no API keys. Just a beautiful, fast Markdown editor that stays alongside your browsing.

## Features

### ✍️ Full Markdown Editor
- GitHub Flavored Markdown (GFM) support
- Headings, bold, italic, strikethrough, inline code
- Fenced code blocks with language labels
- Ordered/unordered lists with nesting
- Task lists with checkboxes
- Blockquotes, tables, horizontal rules
- Links, images, highlights, superscript
- Smart list continuation on Enter
- Tab/Shift+Tab for indentation

### 👁️ Live Preview
- Real-time rendering as you type
- Split view, editor-only, or preview-only modes
- Resizable split pane (drag the divider)
- Styled, readable output with dark mode support

### 📂 Document Manager
- Create unlimited documents
- Search across all documents
- Import .md/.txt files
- Auto-save with configurable interval
- Word count and reading time per document

### 📤 Export Options
- Export to Markdown (.md)
- Export to styled HTML (.html)
- Copy rendered HTML to clipboard
- Copy raw Markdown to clipboard

### 🎨 Customizable Editor
- Font size (10px–24px)
- Tab size (2, 4, 8 spaces)
- Font family (System Mono, Menlo, Consolas, Fira Code)
- Line numbers toggle
- Word wrap toggle
- Spell check toggle
- Dark/light/system theme

### ⌨️ Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+M` | Open MarkdownPad |
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+K` | Insert link |
| `Ctrl+`` ` `` | Inline code |
| `Ctrl+H` | Heading |
| `Ctrl+S` | Save document |
| `Alt+P` | Toggle preview |
| `Alt+N` | New document |
| `Tab` | Indent |
| `Shift+Tab` | Outdent |

### 🔗 Context Menu Integration
- Right-click selected text → "Send to MarkdownPad"
- Right-click a link → "Send link as Markdown"
- Right-click an image → "Send image as Markdown"

### 🔒 Privacy First
- Zero cloud services — everything stays on your device
- No analytics, no tracking, no external requests
- All documents stored in Chrome's local storage
- No accounts required

## Installation

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (top right toggle)
4. Click "Load unpacked" and select the `markdownpad/` directory
5. Click the MarkdownPad icon in your toolbar to open the side panel

## Usage

1. **Open MarkdownPad** — Click the toolbar icon or press `Ctrl+Shift+M`
2. **Write Markdown** — Type in the editor pane
3. **Preview** — Switch between editor, split, and preview views
4. **Manage Documents** — Click the document icon to create, switch, or search docs
5. **Export** — Click the export icon to download or copy your work

## Technical Details

- **Manifest Version:** V3
- **Minimum Chrome Version:** 116
- **Permissions:** sidePanel, storage, commands, contextMenus, activeTab
- **Dependencies:** None (pure JavaScript, no external libraries)
- **Storage:** Chrome local storage only

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history.

## Privacy

See [PRIVACY.md](PRIVACY.md) for the full privacy policy.

## License

MIT License — free to use, modify, and distribute.
