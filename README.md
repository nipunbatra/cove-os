# Cove OS

[Open the desktop](https://nipunbatra.github.io/cove-os/) · [What’s new](CHANGELOG.md) · [Audit and roadmap](AUDIT.md) · [Download the offline desktop](https://nipunbatra.github.io/cove-os/Cove.zip)

Cove is a Mac-inspired desktop that runs in a browser tab. Write a document, change a budget, run Python and open the results in a spreadsheet. The apps share a local file system. You can start with the examples or create your own files. No account or server process is required.

![Cove with Files, Writer, Sheets and Python Lab in Mission Control](images/overview.png)

## Try this first

1. Choose **View → Toggle Full Screen**. Click the multicolored grid in the Dock to explore the 22 included apps. Open App Store to add three more.
2. In Files, double-click **Trip budget**. Select B2, type `3` and press Return. The total in D6 changes from 5,800 to 6,650.
3. Open **Python Lab**. Click **Run** to plot the included example. Choose **Open in Sheets** to edit the series as a spreadsheet.
4. Drag Writer to the left edge of the desktop and Sheets to the right. Click the four squares in the menu bar to see all open windows, including minimized ones.
5. In Files, select a document and press Space for a preview. Use the plus button to create a file. Drag documents into folders or onto the desktop.

![Cove desktop with Files and calendar and clock widgets](images/preview.png)

## Arrange a workspace in 1.6

Open **Browser** and **Code**. Right-click the green control and pair the windows. Drag the divider, then choose **Window → Save Window Layout**. Find it by name in Spotlight or use **Shift-Command-L** or **Shift-Control-L** to open the layout gallery.

![Saved Cove windows in the layout gallery](images/layouts.png)

- **Move a tab.** Right-click it, drag it out onto the desktop or drop it onto another window of the same app. You can use **Window → Move Tab to New Window** with a single tab. Files, Terminal, Notes, Writer, Browser and Code support up to four windows each. Moving a browser tab reloads the address with its Cove navigation history. Finish editing forms first. Code shares the underlying file. Undo buffers and running processes stay local to the editor window.
- **Restore a layout.** Save up to 12 arrangements of the visible windows on one desktop. Cove refits them to the available work area and preserves the split ratio. Existing windows stay open. A missing document, unavailable app or window assigned elsewhere may be skipped. A layout does not store website URLs or replay commands. The primary Browser can restore its own saved tabs. Extra Browser windows keep their tabs across a reload in the current session.
- **Navigate Files.** Switch to list view and select a column heading to change the sort order. Press F6 to reach the items, then navigate with arrows. Return opens, Space previews, F2 renames and Shift-F10 opens file actions. Press F10 for the menu bar, or choose **Help → Keyboard Shortcuts**. Some keyboards require Fn for function keys.

## Recover work in 1.5

Use **File → Browse Versions** or right-click a document in Files. Cove keeps the previous text on the first edit and at most once every 30 seconds per file while typing. Choose **Save Version** to capture the current text immediately. A restore saves the outgoing content first. Versions cover text, code, Writer formatting and Sheets data. Names, locations and imported media stay unchanged. History is local and bounded to 12 entries per document, 60 overall and 600,000 UTF-16 code units of text. Older entries roll off. Clearing history and emptying Trash remove the associated versions permanently.

Open **Settings → Storage** for a conservative estimate of origin-wide usage against a 5 MiB budget. Notifications begin near 80%. Browser limits vary. Media lives separately in IndexedDB. If a write fails, keep the desktop open, export your work and free space before retrying. If another tab has saved, **Review → Keep Copies & Reload** preserves new or edited files in a folder in Documents. Local preference changes, deletions and moves are discarded. This check reduces stale writes. Avoid simultaneous editing because browser storage offers no atomic compare-and-swap.

Export files and settings separately. A **.covesettings** file contains appearance, built-in wallpaper, widget order on this desktop, Dock pins, size, volume and notification preferences. Import checks its format and checksum for accidental damage. Choose files you trust. The checksum does not authenticate a sender. Unavailable apps are skipped and a custom photo becomes the built-in Cove wallpaper. Return to Storage to undo the last import. The backups omit prior versions, Trash, browser state, contacts, appointments and reminders.

## Explore version 1.4

Open the blue shopping bag in the Dock. Choose **Get** for Unit Converter, Focus Timer or Text Tools. Cove adds the app to Launchpad, Spotlight, Applications and Terminal. Use **Installed** to remove an optional app. All three are included in the standalone download. Installation enables a local tool and makes no store or payment request.

![App Store with Focus Timer, Unit Converter and Text Tools](images/store.png)

- **Try two documents.** In Files, Terminal, Writer or Notes, choose **File → New Window**. Open up to four windows per supported app. Choose a window from the Window menu or right-click its Dock icon. In Files you can drag a document between folder windows. Use the main Files window for sorting and multiple selection.
- **Search the desktop.** Press ⌘K, or Control-K on other platforms. Enter a bookmark, a contact, a reminder, an event or a phrase from a text file. Use arrow keys and Return. Option-Space previews a matched file. Try `8 GiB to MiB` or `212 F to C`. Return copies a calculation when the browser grants clipboard access.
- **Preview a selection.** Choose several files, press Space and use Left or Right. Quick Look shows up to 100 rows and 26 columns from tables. Source and Markdown previews are limited to 80,000 characters. PDF previews show the first page.
- **Customize a desktop.** Right-click the wallpaper and choose **Edit Widgets**. Drag widgets onto one another to reorder them or use the up arrows in the editor. The order and selection belong to the current desktop. Size applies across desktops.
- **Hear the sample.** Open Player, select *Tides.mp4* or *Surf.wav* and click Play. The menu bar speaker controls Player and Quick Look. In **Settings → Sound**, adjust notification volume or turn alerts off. Playback starts with a user gesture. Browser tabs and the host device keep their own audio controls.

![Cove Player and the Sound menu](images/sound.png)

## From Terminal to Code

Open **Terminal** and run these commands one at a time.

```sh
mkdir Weekend
cd Weekend
echo print(6*7) > answer.py
code .
```

Code opens the folder. Press **Run** to see `42` in the terminal panel. Change the expression to `6*8` and enter `cat answer.py` in that panel. Edits save to the same document in Files. Enter `open .` to see the folder in Files or use the arrow button in Code’s terminal panel to open the standalone Terminal there.

![Python budget script with its result in the integrated terminal](images/code.png)

- Use **Quick Open** to find a file by name. The left toolbar offers Explorer, folder search, Outline and Problems. **Edit → Find and Replace** works within the current file. Use the menu at the bottom of the toolbar to reveal the file in Files or send Python to Python Lab.
- Enter `code demo.js` to create a script, type `console.log(7 * 8)` and press **Run** or use `js demo.js` in Terminal. Run executes Python through MicroPython and JavaScript in a worker with console output. Each run has a ten-second time limit. JavaScript has no page DOM or Node.js APIs.
- Code highlights Blood, Python, JavaScript, Rust and JSON. It offers word and keyword completion, a symbol list and structural diagnostics. Blood and Rust compilation still requires a separate toolchain. Analysis pauses above 180,000 characters. JSON has a Format action and HTML opens a preview in Finch.
- The editor remembers open files and the selected tab. Undo history lasts for the current editing session. Use **Export source** to keep a separate copy.

## Organize files

Click Documents, then select several files with Command-click or Control-click. Shift-click selects a range. Copy or cut the selection, open another folder and choose **Paste** in the path bar. You can also drag the selection onto a folder. A copied folder includes nested files. Empty a folder before moving it to Trash.

Right-click a folder to pin it in the sidebar, inspect it or open it in Code or Terminal. The toolbar filters by name and sorts by modification date, name, kind or size. The import dialog accepts multiple files.

## Set up a workspace

Open **Preview** and select *Welcome.pdf*. Open **Browser** using the compass in the Dock. Hover over Preview’s green button or right-click it, then choose **Browser** under **Place on the right**. Both windows stay usable while you read.

![Preview and Browser sharing the screen](images/browser.png)

- **Maximize and restore.** Double-click the title bar or the address field in Browser or Finch. The menu bar and Dock stay available. Double-click again to return to your previous size or tile. Full Screen is a separate View command.
- **Share the screen.** Drag the divider or focus it and use the arrow keys. Double-click it or press Return for equal widths. The Window menu can swap sides, arrange three or four recent windows when space permits, and keep a window on top. Choose **Window → Switch Apps** or hold Control and tap the backtick key, then release Control.
- **Arrange windows.** Drag a title bar to a side, the bottom or a corner. The top edge fills the desktop. **Window → Move & Resize** offers all eight placements when the screen is large enough. Click green again or drag the title bar to return to the previous size. Command or Control + Shift + an arrow selects a half when focus is outside a text editor.
- **Use multiple desktops.** Choose **Window → Mission Control** and click **+**. Drag an app preview to another desktop to move it. Control + Option + Left or Right switches desktops. Hold Shift as well to take the active window with you. Removing a desktop keeps its apps. Browser and Code support multiple tabs. Most other apps open one window, apart from the four multi-window apps above.
- **Personalize each space.** Pick a photo in **Settings → Appearance**. Drag Dock icons to reorder them, or right-click for pinning options. Running apps remain available until closed. Files, Launchpad and Trash have fixed positions.
- **Check notifications.** Click the time to open Notification Center. Use **Control Center → Focus** to silence banners. Alerts are local and only run while the desktop is open.

## Browse the web

Enter a domain or an HTTPS address in **Browser**. The plus button creates a tab. The bookmark button saves an address and the sidebar lists bookmarks and recent sites. Up to 100 recent addresses are stored locally. Clearing history leaves bookmarks intact. Browsing requires an internet connection. On reopening, Browser restores up to 24 tabs with up to 20 entries each, including searches. Only the selected page or search loads immediately. Background tabs load when selected. Login sessions and form contents are outside the saved tab list. The sidebar lets you reopen a closed tab during the session and disable **Restore tabs on launch** to remove the saved tab list. Clearing history keeps the current page of each open tab.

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
| Code | Open a project folder, edit multiple files and use the integrated terminal. |
| Photos | Browse pictures, mark favorites, start a slideshow or choose a wallpaper. |
| Stickies | Create a colored note, pin it above other windows or edit the same text in Notes. |
| Contacts | Create local cards, filter the directory and export individual vCards. |
| Activity Monitor | Inspect open Cove apps, their desktops and running times. Switch to an app or close it. |
| App Store | Search the local catalog and add or remove optional apps. |
| Unit Converter | Convert distance, mass, temperature, time, storage and speed. |
| Focus Timer | Run a 25-minute session and take a short or long break. Keep the desktop open. Closing the window pauses the timer. |
| Text Tools | Fix case, sort or deduplicate lines, then save to Documents. |
| Settings | Change the wallpaper, accent, brightness, Dock, widgets and notifications. |

The menu bar provides alternatives to keyboard shortcuts reserved by a browser. Use ⌘K for search, ⌘E for all windows, ⌘M to minimize, ⌘N for a new item and ⌘S to save or export. Use Control in place of Command on other platforms. Right-click a Dock icon for app actions.

## Keep your work

Cove stores documents, bookmarks, history, events, tasks and settings locally. Imported media and PDFs use IndexedDB. The web page, offline file and Mac app use separate storage. Use a single active copy when editing. Cove checks for stale writes but cannot serialize simultaneous edits across browser tabs. The current tab remembers window positions, documents, folder paths and the Settings pane across a reload. Terminal sessions reopen without running previous commands. Optional apps and widgets are local preferences. Files can disappear when site data is cleared, private browsing ends or storage is unavailable.

Choose **File → Export All Files** for a portable `.cove` archive of files and folders outside Trash. This preserves formulas and formatting. In another copy use **File → Open or Import** and select the archive. It restores under a new folder in Documents. Contacts, browser sessions, calendar events and tasks stay on the original desktop. Export settings separately. Use individual exports for standard HTML, text, Python, CSV and PNG files.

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
node tests/core.cjs
python3 -m pip install playwright==1.58.0
python3 -m playwright install chromium webkit
python3 tests/browser.py
python3 tests/release.py
python3 tests/workspace.py
python3 tests/seaside.py
python3 tests/recovery.py
python3 tests/windows.py
python3 tests/audio.py
python3 tests/upgrade.py
```

Audio verification uses ffmpeg and ffprobe. The optional upgrade test requires the Git tags `v1.0.0`, `v1.2.0`, `v1.3.0`, `v1.4.0` and `v1.5.0` in a clone. It builds the earlier releases in temporary folders and tests the same storage profile after replacing the HTML file.

Use `CHROMIUM` to point the tests at an existing Chrome executable. The browser suites exercise both engines with external requests blocked or served by test fixtures. For an optional online check of the native Mac browser, run `Cove.app/Contents/MacOS/Cove --smoke --live-browser`. It loads blood-lang.org in a temporary profile and checks that the site has no desktop bridge. Pushes to main run the [Pages workflow](.github/workflows/pages.yml), which tests the shipped Wasm and Finch renderer, builds the standalone page, runs the workspace, seaside, recovery and windows suites in Chrome and deploys the site. Commit regenerated Wasm alongside changes to Blood code.

To rebuild the bundled editor after changing its source, use the pinned dependencies and rerun the desktop build.

```sh
cd vendor/garnet
blood test --engine native
blood build garnet --emit cdylib --target wasm32-unknown-unknown --release --opt 3 -o src/core.wasm
npm ci
npm run build
cd ../..
python3 build.py
```

## Implementation and references

[desktop.blood](src/desktop.blood) handles window state, stacking, tiling, saved layout scaling, preview layout and calculator operations. [units.blood](src/units.blood) converts measurements for Spotlight and Unit Converter. [office.blood](src/office.blood) evaluates postfix arithmetic, range statistics and word counts. [Finch](vendor/finch/src/main.blood) builds display lists. [Garnet](vendor/garnet/src/core.blood) handles syntax analysis and text search for the [CodeMirror](https://codemirror.net/) editor. See the [editor licenses](mac/Editor.txt). JavaScript connects those modules to the UI, storage, document editors and worker runtime.

The project takes inspiration from [daedalOS](https://github.com/DustinBrett/daedalOS), particularly its shared file system and terminal, and from [Quick Look on Mac](https://support.apple.com/guide/mac-help/preview-a-file-mchlgtd_prev01/mac). Cove combines original SVG icons and wallpaper with [three CC0 photographs and Mozilla PDF.js](mac/CREDITS.md). The [sample generator](examples/build_samples.py) uses ReportLab, NumPy and ffmpeg to regenerate the guide, synthesized surf and video with sound. Cove is an independent project.

The embedded [MicroPython WebAssembly port](https://github.com/micropython/micropython/tree/master/ports/webassembly) comes from `@micropython/micropython-webassembly-pyscript` 1.29.0-6. See [MicroPython’s license](mac/MicroPython.txt), [Blood’s license](mac/LICENSE), [third-party notices](mac/THIRD-PARTY-NOTICES.md) and [Unicode license](mac/UNICODE-LICENSE.txt).
