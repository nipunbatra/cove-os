# Cove OS changelog

The [live desktop](https://nipunbatra.github.io/cove-os/) follows the main branch. Version numbers identify releases that can be reproduced from a Git tag.

## 1.6.0 · Workspaces and keyboard access

Open **Browser** and **Code**. Right-click the green window control to pair them. Choose **Window → Save Window Layout**, give it a name and type that name in Spotlight to bring it back.

- **Move a tab.** Drag a Browser or Code tab onto the desktop or another window of the same app. You can also right-click a tab or use the Window menu. Open up to four windows per app. Browser navigation history moves with the tab. The website reloads, so finish any forms first. Each Code window has its own integrated Terminal.
- **Save the arrangement.** Up to 12 named layouts include window positions, sizes, split ratio and folders. Reopen, rename or remove them in **Window → Window Layouts**. The Blood window manager scales positions for a changed screen and remembers the floating size underneath a tile.
- **Browse in Files.** Click a list heading to sort by name, modification date, size or kind. Click again to reverse the order. Files remembers your main view.
- **Work from the keyboard.** Use F6 to reach files, arrow keys to navigate, Space for Quick Look and F2 to rename. Use F10 for menus and Shift-F10 for file actions. Open **Help → Keyboard Shortcuts** for the full list. Focus indicators, dialog names and Spotlight selection announcements have been updated.
- **Recovery fixes.** Preserve pending edits during a restore. Avoid rebuilding history when clearing it. Warn about temporary media and shared storage pressure. A failed action that was rolled back must be repeated.
- **Release checks.** Added 18 window and access scenarios, 12 recovery scenarios, 60 Wasm layout cases, two native Blood tests and five earlier-version upgrade fixtures. The Mac smoke test now exercises versions, tab moves and layout capture. Read the [audit and next milestones](AUDIT.md).

## 1.5.0 · Documents and recovery

- Choose **File → Browse Versions** in Notes, Writer, Sheets, Python Lab or Code. Inspect earlier content, save a checkpoint, restore it in place or create a copy. In Files, right-click a document to find the same command.
- **Settings → Storage** estimates space used by documents, versions, settings and other data. A persistent warning offers a retry if writes fail. Review Trash or clear earlier versions without deleting current files.
- If a second desktop changes the stored data, the older copy pauses saving. Keep changed files in a recovery folder and reload, or export a separate archive first.
- Export a portable settings file. Import checks the data format and SHA-256 checksum, previews the changes and offers one undo. Personal records and browser data are excluded.
- Added recovery scenarios and an upgrade check from 1.4.

## 1.4.0 · More windows, sound and an App Store

Play **Tides** in Player, click the speaker in the menu bar and drag the volume slider. Open **Writer**, choose **File → New Window**, then right-click the green button and pair the two documents.

- **Multiple windows.** Open up to four windows each for Files, Notes, Writer and Terminal. Each window keeps its own folder or document. Tile two windows of the same app, move one to another desktop or choose a window from the Dock’s context menu. A reload restores the layout and folder paths. Terminal starts a fresh shell.
- **App Store.** Discover the 22 included apps and add Unit Converter, Focus Timer and Text Tools on this device. These tools ship in the offline build. Remove an optional app in Installed. Saved files stay in Files.
- **Spotlight.** Press Command-K or Control-K to search apps, file names, text, contacts, events, reminders and bookmarks. Try `12 km to mi`, `(8+3)*7` or `Edit Widgets`. Unit Converter and Spotlight share a Blood module for six measurement categories.
- **Quick Look.** Press Space on a file or folder. Browse a selection with the arrow keys. View CSV, TSV and calculated sheet values as tables, read simple Markdown, inspect color-coded source and preview formatted JSON.
- **Widgets.** Right-click the desktop or open View → Edit Widgets. Pick the widgets for each desktop, reorder them and choose a size. Notes, Reminders, Recent Files, Photos and Now Playing join Clock and Calendar.
- **Sound.** The menu bar now controls playback, seeking, mute and volume. Adjust alert sounds in Settings. Focus silences notifications. The Tides sample includes a synthesized surf track that you can also play as a standalone WAV.
- **Verification.** The desktop suites now cover the App Store, multiple window lifecycles, Spotlight, previews, widget layouts, audio signals and upgrades from 1.3. The [feature audit and milestones](AUDIT.md) track remaining gaps.

## 1.3.0 · Code and a more flexible desktop

Open **Terminal**, enter `code answer.py`, type `print(6*7)` in the editor and click **Run**. The terminal below the editor prints `42`. Look in **Files → Documents** to find the script.

- **Code** opens folders, remembers tabs and keeps a separate undo history for each open file. Search across a folder, jump to a symbol, check problems or find and replace text. Run Python and JavaScript, format JSON and preview HTML in Finch. Blood and Rust get highlighting and structural checks.
- **Files** gains breadcrumbs, a name filter, four sorting options, pinned folders and Get Info. Select a range or a group to move, copy, trash or restore. Copying a folder includes its contents. Open a folder in Code or Terminal from the path bar.
- **Browser** remembers the active tab, up to 24 tabs and up to 20 navigation entries per tab. Only the selected page loads on reopen. Use the sidebar to reopen a closed tab or turn off restoration.
- **Windows** fill the usable desktop when you double-click a title bar or the address field in Browser or Finch. Double-click again to restore the floating window or its tile. Drag the divider to resize both sides, double-click it for equal widths or swap sides. Each desktop remembers its split.
- **Window** now offers Keep on Top, Switch Apps and layouts for three or four recent windows. Hold Control and tap the backtick key to cycle through apps. Release Control to switch.
- **Photos** collects imported images and sketches. Mark favorites, play a slideshow or choose a wallpaper. **Stickies** saves colored notes as files you can also edit in Notes. **Contacts** stores local cards and exports vCards. **Activity Monitor** lists running Cove apps, their desktops and elapsed times.
- **Verification** includes tests of the compiled Blood window manager, the desktop in Chromium and WebKit, upgrades from 1.0 and 1.2, and the Mac app. Pages checks the window manager, Finch and Chrome workflows before publishing.

## 1.2.0 · Desktops, web browsing and window layouts

This release includes both the 1.1 and 1.2 milestones. Try opening **Browser** and **Preview**, then hover over Preview’s green button and choose Browser under **Place on the right**.

### 1.1 · Media and notifications

- Open pictures and PDFs in **Preview**. Rotate, zoom, fit a page, jump to a page number or use a photo as wallpaper. Press Space in Files to preview a selected item.
- Play local video and audio in **Player**. Adjust the playback speed, repeat a track or move through the playlist. Try the included silent film *Tides* and the three-page *Welcome* guide.
- Import originals into the local media library and include them in portable file backups. Older Cove archives still open. The app can store binary data in WebKit even when the storage engine rejects file objects.
- Click the date and time for **Notification Center**. Review file imports, calendar events, reminders and timers. Turn on Do Not Disturb in Control Center to silence banners while Cove is open.

### 1.2 · Multitasking and personalization

- Use **Mission Control** to create up to eight desktops. Drag live previews between them or drop a window on the plus button to give it a new desktop. Removing a desktop keeps its windows.
- Snap windows to halves and corners with previews. Hover over or right-click the green button for eight layouts and one-step pairing with another open app. Drag a tiled window away to restore its size. The Blood window manager adjusts layouts when the available space changes.
- Drag apps to reorder the Dock. Right-click to pin or unpin. Customize magnification, hiding, size and desktop widgets in Settings.
- Choose a wallpaper per desktop, use seven accent colors and switch between Light, Dark and Auto. Updated menus, shadows, traffic lights, sidebars and Control Center bring the two editions closer together.

### Browser and Finch

- Use the **compass** in the Dock for Browser. Open HTTPS addresses, keep multiple tabs, search, revisit history and save bookmarks. Use the sidebar to remove entries or clear history.
- Browser on the web offers Wikipedia results in Cove and a DuckDuckGo search link. The Blood favorite opens directly in a regular tab because the site blocks embedding. **Open in new tab** opens the original address in the host browser.
- Browser on macOS loads sites in independent WebKit views without the desktop’s native file bridge. It follows links, updates the page title and location, and uses DuckDuckGo for searches.
- **Finch HTML** still renders the included examples and local HTML with Blood. Web addresses now open in Browser, fixing the stale sample page after failed remote requests.

## 1.0.0 · First public desktop

- Open 13 apps from the Dock, Launchpad or search. Move windows, snap them to the edges, minimize them and switch between live previews.
- Organize local documents in folders. Preview files with Space, recover items from Trash and move a collection to another device with **File → Export All Files**.
- Write formatted documents, keep notes and draw sketches. Export HTML, plain text and PNG files.
- Use Sheets for formulas, ranges, sorting, CSV import and export. The trip budget demonstrates linked calculations.
- Run MicroPython interactively in Terminal or edit a script in Python Lab. Plot numeric output and send it to Sheets.
- Schedule calendar events, check off reminders, use the calculator, compare time zones and run a stopwatch or timer.
- Explore HTML and CSS in Finch. Blood parses markup, resolves styles and draws a page through a canvas display list.
- Use the same desktop in a browser, from an offline HTML file or inside the macOS app.

The first release keeps documents and settings in local browser storage. It has no sign-in, server-side storage or access to a host shell.
