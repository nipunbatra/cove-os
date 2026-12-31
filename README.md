# Cove OS

[Open the desktop](https://nipunbatra.github.io/cove-os/) · [What’s new](CHANGELOG.md) · [Download the offline desktop](https://nipunbatra.github.io/cove-os/Cove.zip)

Cove is a Mac-inspired desktop that runs in a browser tab. Write a document, change a budget, run Python and open the results in a spreadsheet. The apps share a local file system. You can start with the examples or create your own files. No account or server process is required.

![Cove with Files, Writer, Sheets and Python Lab in Mission Control](images/overview.png)

## Try this first

1. Choose **View → Toggle Full Screen**. Click the multicolored grid in the Dock to explore all 16 apps.
2. In Files, double-click **Trip budget**. Select B2, type `3` and press Return. The total in D6 changes from 5,800 to 6,650.
3. Open **Python Lab**. Click **Run** to plot the included example. Choose **Open in Sheets** to edit the series as a spreadsheet.
4. Drag Writer to the left edge of the desktop and Sheets to the right. Click the four squares in the menu bar to see all open windows, including minimized ones.
5. In Files, select a document and press Space for a preview. Use the plus button to create a file. Drag documents into folders or onto the desktop.

![Cove desktop with Files and calendar and clock widgets](images/preview.png)

## Set up a workspace

Open **Preview** and select *Welcome.pdf*. Open **Browser** using the compass in the Dock. Hover over Preview’s green button or right-click it, then choose **Browser** under **Place on the right**. Both windows stay usable while you read.

![Preview and Browser sharing the screen](images/browser.png)

- **Arrange windows.** Drag a title bar to a side, the bottom or a corner. The top edge fills the desktop. **Window → Move & Resize** offers all eight placements when the screen is large enough. Click green again or drag the title bar to return to the previous size. Command or Control + Shift + an arrow selects a half when focus is outside a text editor.
- **Use multiple desktops.** Choose **Window → Mission Control** and click **+**. Drag an app preview to another desktop to move it. Control + Option + Left or Right switches desktops. Hold Shift as well to take the active window with you. Removing a desktop keeps its apps. Cove runs one window per app, with multiple tabs inside Browser.
- **Personalize each space.** Pick a photo in **Settings → Appearance**. Drag Dock icons to reorder them, or right-click for pinning options. Running apps remain available until closed. Files, Launchpad and Trash have fixed positions.
- **Check notifications.** Click the time to open Notification Center. Use **Control Center → Focus** to silence banners. Alerts are local and only run while the desktop is open.

## Browse the web

Enter a domain or an HTTPS address in **Browser**. The plus button creates a tab. The bookmark button saves an address and the sidebar lists bookmarks and recent sites. Up to 100 recent addresses are stored locally. Clearing history leaves bookmarks intact. Browsing requires an internet connection. Opening the desktop itself makes no search requests.

**On the web**, a search sends the submitted phrase to English Wikipedia for article suggestions. The results also provide a link to search DuckDuckGo in a regular tab. Cove uses sandboxed frames for external pages. [Sites can refuse embedding](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors), and some scripts, cookies and sign-ins need a regular browser. Use **Open in new tab** to visit the submitted address directly. For cross-origin pages, Cove’s address field, bookmarks and navigation track addresses opened through Cove. The host browser controls navigation within an embedded page.

**On macOS**, Browser uses a separate WKWebView for each live site with a temporary website data store. Sites cannot call Cove’s desktop file bridge. Searches go to DuckDuckGo. Use **Open in default browser** for a site that needs your usual browser session.

**Finch HTML** is the small Blood renderer for local HTML and CSS. Open an HTML document from Files or choose Finch HTML in Launchpad. Use the angle brackets to edit source and the grid to inspect layout. Web addresses open in Browser.

## Using Python

**Terminal** starts in Cove’s Documents folder. Enter `help` to list commands. Try this session one line at a time.

```sh
ls
echo print(6*7) > hello.py
python hello.py
open hello.py
```

For an interactive session enter `python`, assign `x = 42`, then enter `x * 2`. Finish a multiline block with a blank line. Use `exit()` to return to the shell or Ctrl+C to stop a running command.

**Python Lab** runs each script in a fresh WebAssembly worker. Select **Attach data → Trip budget**, create a new script and run the following. The attached snapshot is available as the string `data` and as the file `input.csv`.

```python
print("item,amount")
for i, row in enumerate(data.splitlines()[1:5]):
    print(i + 1, row.split(",")[3], sep=",")
```

To plot a series, print a CSV header followed by numeric rows. The first column is the horizontal axis. A script can also take an input document from Terminal with `python hello.py < Trip budget`.

![A sine and cosine plot generated by MicroPython inside Cove](images/python.png)

## Everyday tools

| App | What to try |
| --- | --- |
| Files | Create folders, move, duplicate, rename, preview, import, export and restore documents from Trash. |
| Writer | Format headings and lists, align paragraphs, check word counts and export HTML. |
| Sheets | Paste tabular data, edit cells in the formula bar, drag to select ranges, highlight, sort and export computed CSV. |
| Notes | Write plain text and open the same file from Terminal. |
| Calendar and Reminders | Add or edit events, assign due dates and check off tasks. These lists live inside Cove. |
| Clock | Compare time zones or use the stopwatch and countdown timer while the desktop is open. |
| Calculator and Sketch | Use the keyboard for arithmetic or draw with a pointer. Save drawings to Pictures or export PNG. |
| Preview | Read PDFs, rotate and zoom photos, and set a desktop wallpaper. |
| Player | Watch *Tides* or open local audio and video. |
| Browser | Visit a site, search, bookmark pages and switch tabs. |
| Finch HTML | Edit the HTML and CSS of a postcard. Click the outline button to inspect layout boxes. |
| Terminal and Python Lab | Work with local files, run Python code and plot data offline. |
| Settings | Change the wallpaper, accent, brightness, Dock, widgets and notifications. |

The menu bar provides alternatives to keyboard shortcuts reserved by a browser. Use ⌘K for search, ⌘E for all windows, ⌘M to minimize, ⌘N for a new item and ⌘S to save or export. Use Control in place of Command on other platforms. Right-click a Dock icon for app actions.

## Keep your work

Cove stores documents, bookmarks, history, events, tasks and settings locally. Imported media and PDFs use IndexedDB. The web page, offline file and Mac app use separate storage. Opening multiple copies against the same store can cause edits to overwrite one another. The current tab remembers window positions across a reload. Files can disappear when site data is cleared, private browsing ends or storage is unavailable.

Choose **File → Export All Files** for a portable `.cove` archive of files and folders outside Trash. This preserves formulas and formatting. In another copy use **File → Open or Import** and select the archive. It restores under a new folder in Documents. Calendar events, tasks and preferences stay on the original desktop. Use individual exports for standard HTML, text, Python, CSV and PNG files.

Media imports are limited to 256 MiB per file, subject to local storage space. The archive accepts up to 64 MiB of media in total. If the library is larger, export the originals separately and keep a verified copy. Audio and video support depends on installed codecs. Preview displays PDF pages without editing, interactive forms or password support.

## Scope

- Cove simulates a desktop. It has its own commands and virtual folders. The shell cannot run arbitrary host programs or read the Mac’s file system.
- Sheets supports A1–Z100, arithmetic, parentheses, percentages, cell references and SUM, AVERAGE, MIN, MAX and COUNT. CSV exports contain values. Text imports support UTF-8 files up to 400 KB.
- Python uses MicroPython with a 4 MiB heap, a ten-second runtime limit and a bounded output buffer. Its packages differ from CPython. Run code you trust. Files opened inside a worker are temporary.
- Finch supports a small HTML and CSS subset. It skips scripts and complex layouts. The bundled pages are offline.
- The Mac build uses a Swift AppKit window with WKWebView for the desktop shell and native open/save dialogs. Finch’s own parser, style engine and layout are in Blood.

## Build and verify

Clone the repository and run the following from its root. The checked-in WebAssembly modules and Python runtime make the HTML build independent of package registries.

```sh
python3 build.py
open Cove.html
```

On Apple Silicon with macOS 15 or later and Xcode command-line tools, run the following after building the HTML file. The app uses a local ad-hoc signature.

```sh
sh mac/build.sh
Cove.app/Contents/MacOS/Cove --smoke
open Cove.app
```

For changes to Blood, use [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27) and LLVM wasm-ld 22 on PATH. `make test` checks the desktop core and runs native unit tests. `make web` recompiles the core and builds the page. Rebuild the renderer separately with `make -C vendor/finch wasm` and then rerun `python3 build.py`. Its pinned HTML dependency may require network access on the first build.

```sh
(cd vendor/finch && node tests/layout.cjs)
python3 -m pip install playwright
python3 -m playwright install chromium webkit
python3 tests/browser.py
python3 tests/release.py
```

Use `CHROMIUM` to point the tests at an existing Chrome executable. The browser suites exercise both engines with external requests blocked or served by test fixtures. For an optional online check of the native Mac browser, run `Cove.app/Contents/MacOS/Cove --smoke --live-browser`. It loads blood-lang.org in a temporary profile and checks that the site has no desktop bridge. Pushes to main run the [Pages workflow](.github/workflows/pages.yml), which tests the renderer, assembles the standalone page and deploys the site. Commit regenerated Wasm alongside changes to Blood code.

## Implementation and references

[desktop.blood](src/desktop.blood) handles window state, stacking, tiling, preview layout and calculator operations. [office.blood](src/office.blood) evaluates postfix arithmetic, range statistics and word counts. [Finch](vendor/finch/src/main.blood) builds display lists. JavaScript connects those modules to the UI, storage, document editors and worker runtime.

The project takes inspiration from [daedalOS](https://github.com/DustinBrett/daedalOS), particularly its shared file system and terminal, and from [Quick Look on Mac](https://support.apple.com/guide/mac-help/preview-a-file-mchlgtd_prev01/mac). Cove combines original SVG icons and wallpaper with [three CC0 photographs and Mozilla PDF.js](mac/CREDITS.md). The [sample generator](examples/build_samples.py) uses ReportLab, NumPy and ffmpeg to regenerate the bundled guide and silent video. Cove is an independent project.

The embedded [MicroPython WebAssembly port](https://github.com/micropython/micropython/tree/master/ports/webassembly) comes from `@micropython/micropython-webassembly-pyscript` 1.29.0-6. See [MicroPython’s license](mac/MicroPython.txt), [Blood’s license](mac/LICENSE), [third-party notices](mac/THIRD-PARTY-NOTICES.md) and [Unicode license](mac/UNICODE-LICENSE.txt).
