# NeatKit

> **Your everyday tasks. Simplified.**
> A 100% offline Windows desktop utility toolbox with **35+ ready tools**, **5 built-in themes**, and a **Live Theme Preview & Customization Studio**.

---

## Highlights

- **100% Offline & Private** — Zero cloud uploads, zero login, zero tracking. Every tool runs locally in Python on your PC.
- **36 Registered Tools across 6 Categories** (`35` ready + `1` coming soon: *Smart Desktop Organizer*):
  - **Files & Folders:** Bulk File Renamer (with Undo), Smart Folder Organizer, Duplicate File Finder (SHA-256), File Hash Verifier, Empty Folder Cleaner, Folder Size Visualizer.
  - **Images:** Exact-KB Image Compressor, Screenshot Redactor, Images to Single PDF, Metadata (EXIF) Stripper, Aspect Ratio Cropper, Palette Extractor.
  - **PDFs & Docs:** PDF Merge & Split, PDF Page Rotator, PDF Text Extractor, Local PDF Compressor, PDF Protect / Unlock, Markdown to PDF Notes.
  - **Text Utilities:** Messy Text Cleaner, Subtitle (.srt) Cleaner, Word & Reading Counter, Side-by-Side Diff Checker, Quick Snippet Vault, Batch Text File Replace.
  - **Study & Calc:** Study Focus Timer (tasks, smart breaks, analytics, Focus Mode), Percentage & GPA Calc, Unit & Data Converter, Date & Deadline Countdown, Bill & Expense Splitter, Offline Password Generator.
  - **Dev & Data:** CSV / JSON Tool, Offline QR Generator, Visual Regex Tester, Base64 / URL Encoder, Timestamp & Cron Helper.
- **5 Built-In Themes + Live Theme Studio:** *Obsidian Amber*, *Obsidian Pro* (dark), *Arctic Minimal* (light), *Frost Teal*, and *Sage Forest* — plus custom color pickers and HEX inputs with live preview.
- **Polished Desktop UX:** Interactive dashboard KPI cards, `Ctrl+K` synonym search, collapsible sidebar rail, favorites & hidden tools, unified drag-and-drop/paste upload cards with live previews, and interactive first-launch onboarding.
- **Update-Safe Local Storage:** Packaged `.exe` stores user data in `%APPDATA%\NeatKit\state.json` so future upgrades never overwrite your history, favorites, or settings.

---

## Download (Windows 10/11)

1. Open the **[Releases](../../releases)** tab and download the latest `NeatKit-v1.0.0-windows.zip`.
2. **Important (Windows):** Right-click the downloaded `.zip` → **Properties** → check **Unblock** → **OK** *(this prevents Windows from blocking `Python.Runtime.dll` inside `_internal/` after extraction)*.
3. Extract the folder anywhere and launch **`NeatKit.exe`**.
4. If Windows SmartScreen displays *"Unknown publisher"* (normal for unsigned indie builds), click **More info → Run anyway**.

---

## Run from Source

```powershell
# Clone repository
git clone https://github.com/YOUR-USERNAME/NeatKit.git
cd NeatKit

# Install dependencies
pip install -r requirements.txt

# Launch NeatKit
python main.py
```

## Build Windows `.exe`

```powershell
pip install pyinstaller
.\build_exe.bat
```

Output will be generated at `dist\NeatKit\NeatKit.exe`.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+K` | Global tool search |
| `↑ / ↓ / Enter` | Navigate & launch from search |
| `F11` | Toggle fullscreen |
| `Esc` | Exit fullscreen / close modal |

---

## License

Released under the [MIT License](LICENSE).
