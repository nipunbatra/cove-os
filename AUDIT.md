# Desktop feature audit and roadmap

**Cove OS 1.4 · 31 December 2026**

The largest remaining gaps are recovery after storage loss, support for multiple windows across more apps, and consistent keyboard access. These affect everyday use more than adding another utility.

This comparison covers workflows inside Cove. The desktop runs in a tab or a Mac app. Its storage, commands, windows and sound controls belong to Cove. The baseline uses Apple and Microsoft documentation. The test results cover Cove in Chromium, WebKit and its Mac shell. Windows hardware and assistive technologies still need separate testing.

## Findings in priority order

1. **High · Recovery.** Files and application settings share a local storage limit. A full store can leave the newest edits only in memory. Two copies of the desktop can overwrite changes. The file archive covers documents and supported media, while contacts, browser sessions and personal settings remain separate. Export important work. Prioritize revision history, visible storage usage and conflict checks.
2. **High · Window state.** A single document per app made side-by-side editing impossible in 1.3. Files, Terminal, Notes and Writer now support up to four windows each, including tiling and restoration on reload. Secondary Files windows focus on browsing, transferring and opening files. The primary Files window still has the richest selection and sorting controls. Browser and Code still use tabs. No running program resumes after reload.
3. **Medium · Playback and notifications.** The original sample movie lacked an audio stream. The old WAV fixture contained silence, so advancing the playback clock could hide a missing decoder. Version 1.4 adds an audible reference, independent signal checks, volume and mute synchronization, and testable notification sounds. Autoplay policy, installed codecs and device routing still matter. Timers depend on Cove remaining open.
4. **Medium · Discoverability.** Filters and menu commands used to be scattered across apps. Spotlight now finds actions, local text, people, events, reminders and bookmarks. Keyboard-only navigation, VoiceOver, Narrator and high zoom need a dedicated accessibility pass.
5. **Medium · Maintenance.** The renderer and editor are vendored for offline builds. Run the native and shipped Wasm tests after changes to their interfaces. Keep an inventory of dependency updates and license notices. Add a browser matrix to CI after timing and media checks are stable on hosted runners.

## Release checks added after review

- A second Files window could inherit a selection from the first during a drag or menu action. Commands now use the active selection. Regression tests drag a single file to Trash, export a different document, paste after navigation and verify the untouched originals.
- During reload an empty Notes window could claim a document assigned to another window. Cove reserves those assignments before opening editors. Tests cover a deleted note, two documents and terminal home directories.
- A preview shortcut could execute a search action. Quick Look now only opens document results and retains keyboard focus during repeated navigation.
- Playback tests measure decoded sound through a silent analysis path. They also check the two bundled files for clipping, silent seconds and duration differences. These checks cannot confirm the listener’s physical speakers.

## Comparison

| Workflow | macOS reference | Windows reference | Cove 1.4 and remaining gaps |
| --- | --- | --- | --- |
| Find and install apps | [App Store](https://support.apple.com/guide/app-store/get-apps-and-safari-extensions-fir9b2ea074e/3.0/mac/27) | [Microsoft Store](https://support.microsoft.com/en-us/accounts-billing/get-trusted-apps-and-games-from-microsoft-store) | Search 22 included apps and three optional tools. Get enables bundled code locally. App updates ship with Cove. There is no external package installation, billing or account. |
| Find files and take actions | [Spotlight calculations](https://support.apple.com/en-in/guide/mac-help/mchldd6ba066/mac) and [search](https://support.apple.com/en-tm/guide/mac-help/mchlp1008/mac) | [Windows Search and Explorer](https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/find-your-files-and-apps-in-windows) | App names, file names, plain text, actions, contacts, calendars, reminders, bookmarks, math and six measurement categories. Searches stay inside Cove. No PDF indexing, OCR or host file access. |
| Preview files | [Quick Look](https://support.apple.com/en-gb/guide/mac-help/mh14119/27/mac/27) | [PowerToys Peek](https://learn.microsoft.com/en-us/windows/powertoys/peek) is an optional tool | Space and arrow keys browse multiple files. Tables, source, a small Markdown subset, folders and media have dedicated views. PDFs preview the first page. Open Preview for other pages. Markup and trimming remain open. |
| Arrange windows | [Window tiling](https://support.apple.com/guide/mac-help/tile-app-windows-mchlef287e5d/27/mac/27) and [app windows](https://support.apple.com/en-al/guide/mac-help/mchlp2469/mac) | [Snap, Task View and switching](https://support.microsoft.com/en-us/windows/experience/how-to-multitask-in-windows) and [desktops](https://support.microsoft.com/en-us/windows/experience/configure-multiple-desktops-in-windows) | Eight desktops, snap previews, divider, keep on top, window switcher, per-window folders and documents. Save named window sets and support moving tabs between windows next. |
| Customize widgets | [Desktop widgets](https://support.apple.com/en-mt/guide/mac-help/mchl52be5da5/mac) | [Widgets board](https://support.microsoft.com/en-us/windows/experience/personalization/stay-up-to-date-with-widgets-in-windows) | Each desktop has an ordered set of widgets with a shared size. Clock, Calendar, Reminders, Notes, Files, Photos and Now Playing use local data. Free placement and multiple widget instances remain open. |
| Manage sound | [Sound settings](https://support.apple.com/en-euro/guide/mac-help/mchl9777ee30/27/mac/27) | [App volume and output](https://support.microsoft.com/en-us/windows/hardware/audio/fix-app-audio-not-working-while-system-sounds-work-in-windows) | Player and Quick Look share a volume control. Alerts have a separate level. The host handles audio devices and external web pages. Per-app mixing, recording and call controls remain open. |

## Proposed milestones

| Release | Focus | Acceptance check |
| --- | --- | --- |
| 1.5 | Files and recovery | Restore a previous revision after a conflicting edit, see storage pressure before a failed save and import a verified portable settings backup. |
| 1.6 | Windows and access | Detach a Browser or Code tab, reopen a named layout, and complete a file workflow using a keyboard and a screen reader. Test Windows and Mac shortcuts separately. |
| 1.7 | Media and previews | Mark up a PDF copy, trim a local clip and adjust independent app levels. Preserve originals and confirm exports reopen. |
| 1.8 | Personalization and apps | Save widget positions and sizes independently, browse release notes per app and restore a previous app configuration. |

These are proposed checkpoints. Each release should pass earlier upgrade fixtures, the shared browser suites, the Mac smoke test and a fresh check of GitHub Pages. Browser embedding rules, user consent for host files and platform permissions remain in force.
