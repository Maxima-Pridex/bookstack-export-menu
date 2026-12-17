# BookStack Export Menu

[Русский](README.ru.md)

Personalize the native BookStack export menu for pages, chapters and books. Keep the familiar menu appearance, choose which formats are visible, and reorder them to suit your workflow.

## Features

- Configure the menu directly using the settings icon; no separate administration page.
- Show or hide formats, reorder using drag and drop or arrow buttons.
- Save, cancel or restore defaults. Settings are personal and stored in BookStack's existing user settings store.
- Optional closing when the pointer leaves; disabled by default. Close by clicking outside, pressing Escape or selecting a format.
- A single visible format is exported directly, with an adjacent settings button for signed-in users.
- The menu uses the browser's Popover API to avoid clipping by scrollable side panels and fits the available viewport. Unsupported browsers retain the native menu.
- English and Russian; native light and dark styling.
- No core changes, database migrations, conversion tools or dependencies on other export modules.

Additional formats that expose conventional export menu entries with a stable file extension, export URL, or `data-export-id` can be discovered automatically. The original action is preserved; entries without a unique stable identifier remain visible and are not individually configurable. Hiding a format only changes the menu, not export permissions or API access. Signed-out users cannot save personal settings.

## Screenshots

| Light theme | Dark theme |
| --- | --- |
| ![Export menu](screenshots/en/export-menu.png) | ![Export menu in dark mode](screenshots/en/export-menu-dark.png) |
| ![Menu customization](screenshots/en/export-menu-edit.png) | ![Menu customization in dark mode](screenshots/en/export-menu-edit-dark.png) |

## Requirements

BookStack with Theme System Modules support, an active theme, and a browser supporting the HTML Popover API. Designed against BookStack 26.09.3. Verify on a test instance before deploying to production.

## Install or update

Back up the active theme and database. See [Applying themes and hacks](https://www.bookstackapp.com/hacks/applying/). From the BookStack application directory, as the application user:

```sh
php artisan bookstack:install-module https://github.com/Maxima-Pridex/bookstack-export-menu/releases/latest/download/bookstack-export-menu.zip
```

Or install a downloaded ZIP:

```sh
php artisan bookstack:install-module /path/to/bookstack-export-menu.zip
```

For LinuxServer.io Docker (adapt names and paths to your environment):

```sh
docker exec -it -u abc -w /app/www bookstack php artisan bookstack:install-module /tmp/bookstack-export-menu.zip
```

Choose **Replace existing module** when updating. If necessary, clear compiled views with `php artisan view:clear`. User preferences survive module updates.

## Usage

Open Export and select the gear icon to customize the menu. Use the eye icons to show or hide formats, the drag handles or arrows to reorder them, and the pointer icon to toggle closing on pointer leave. The reset icon restores defaults in the edit session; the check mark saves and the cross cancels. At least one available format must remain visible. If an installed format disappears, remaining formats are kept accessible.

## Related Modules

- [BookStack DOCX Export](https://github.com/Maxima-Pridex/bookstack-export-docx) — Export pages, chapters and books to Microsoft Word (.docx).
- [BookStack Permalinks](https://github.com/Maxima-Pridex/bookstack-permalinks) — Permanent links to shelves, books, chapters and pages, including link search in the editor.
- [BookStack API Read-only](https://github.com/Maxima-Pridex/bookstack-api-readonly) — Restrict individual API tokens to GET and HEAD for read-only integrations.

Each module can be installed independently.

## Uninstall

Move `bookstack-export-menu` out of the active theme's `modules/` directory, then run `php artisan view:clear` if needed. The native menu returns. Personal preferences remain in the existing settings store for a future reinstall; they do not affect BookStack while the module is absent.

## Development

```sh
php tests/preferences.php
node --check assets/menu.js
python3 scripts/package.py
```

The optional standalone browser fixture requires Python Playwright and Chromium (`CHROMIUM` can override the default binary path): `python3 tests/browser.py`. It exercises the UI using representative menu markup; it is not a full BookStack integration test.

MIT. This independent module is not affiliated with the BookStack project.
