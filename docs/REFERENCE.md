# Fretlog reference

Detailed behaviour and maintenance notes. For the overview, see the [README](../README.md).

A setup diary for your guitars, by **Vespernode · Musical Engineering Tools**, with the same nocturnal theme as
Tensora and Pulsora. It keeps a dated record of how each guitar is set up, so you can see how it changes over time.

It is plain static HTML, CSS and JavaScript: no build step, no dependencies, no server. Open `index.html` in a
browser, straight from disk or from any static host.

## Features

- **Guitars**: add as many as you like (name, string count, scale length).
- **Dated entries**: string brand, gauge, tuning, action at the 12th fret (bass and treble side), relief,
  pickup height and notes. Everything is optional except the date.
- **Dropdowns for the usual choices**: string brands, common gauge sets, common tunings and the usual action,
  relief and pickup heights in millimetres. Gauges and tunings follow the guitar's string count. Six-string guitars also offer hybrid sets with every gauge, starting
  with the Tensora 8–48 recipe for Eb (8 11 14 from an 8–38 set, 28 38 48 from an 11–48 set). *Other…* accepts
  any value.
- **Quick to fill in**: a new entry starts from that guitar's latest values, so you only change what you adjusted.
- **History**: a timeline that marks what changed against the previous entry (▲ / ▼ on measurements, a dot on
  strings, gauge or tuning).
- **Calendar and trend**: two tabs. The calendar shows a month with the days that have entries (gold when the
  strings were changed); hovering a day lists what was logged and clicking it jumps to that entry in the history.
  Clicking the month title opens a picker to jump to any month and year, or straight to the first or latest entry.
  The trend tab charts bass action, treble action or relief over time.
- **Current setup**: the latest known value of every field and how many days the strings have been on.
- **Tooltips** (`?`) explaining each measurement and how to take it.
- **Three languages**: English, Spanish and Portuguese, from the flag selector. The first visit follows the
  browser language and falls back to English.

## Where the data lives

Everything (guitars, entries and settings such as the language) is kept in the browser's `localStorage` under the
key `bitacora-v1` (the app's first name was Bitácora; the key is kept so existing diaries still load). Nothing is sent anywhere. Clearing the browser data removes that copy, so use one of the options
in the **Backup** panel.

### Autosave file

*Save to a file…* lets you pick a JSON file on disk (for example inside a OneDrive folder). From then on Fretlog
rewrites that file after every change. *Open a file…* loads an existing one and keeps saving to it.

- The file is remembered between visits. The browser may ask for permission again; the panel then shows a
  **Reconnect** button.
- When the file is connected, the newer of the two copies (file or browser) wins. That is what makes a file in a
  synced folder work across computers.
- This uses the File System Access API, which is available in Chrome and Edge on desktop. Other browsers show a
  note and can still use the JSON export.

### Export and import

| Format | What you get |
| --- | --- |
| **JSON** | The full backup, including settings. The only format that can be imported again. |
| **Excel** | An `.xlsx` workbook with an *Entries* sheet and a *Guitars* sheet, written in the browser. |
| **PDF** | Opens the print dialog with a report of every guitar; choose *Save as PDF* as the printer. |

*Import JSON* replaces the current data after asking for confirmation.

## Notes

- Measurements are in millimetres and accept a comma or a point as the decimal separator.
- Text you typed (tunings, notes, guitar names) is stored as written and is not translated when you switch
  language. The example data is created in the language that is active at that moment.

## Project layout

| Path | What it holds |
| --- | --- |
| `index.html` | Page markup only. |
| `assets/css/style.css` | The Vespernode theme, layout, animations and the print styles of the PDF report. |
| `assets/js/config.js` | Settings: app name, storage key, default language, locales, the measurement fields and the lists behind the dropdowns (brands, gauges and tunings by string count). |
| `assets/js/i18n.js` | Every text of the interface in English, Spanish and Portuguese. All three define the same keys. |
| `assets/js/app.js` | App logic: rendering, forms, autosave file, exports and tooltips. |
| `assets/favicon.svg` | Tab icon. |

The settings and translations are scripts rather than JSON files so that the app keeps working when it is opened
from disk, where the browser does not allow fetching local files.

Fretlog is not affiliated with, sponsored or endorsed by any string maker. Brand names belong to their owners and are
used only to identify products.
