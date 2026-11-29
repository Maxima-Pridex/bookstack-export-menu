<?php

use BookStack\Facades\Theme;
use BookStack\Permissions\Permission;
use BookStack\Theming\ThemeEvents;
use BookStack\Theming\ThemeViews;
use Illuminate\Routing\Router;
use ExportMenu\Preferences;
use ExportMenu\PreferencesController;

require_once __DIR__ . '/src/Preferences.php';
require_once __DIR__ . '/src/PreferencesController.php';

Theme::listen(ThemeEvents::ROUTES_REGISTER_WEB_AUTH, function (Router $router): void {
    $router->post('/export-menu/preferences', [PreferencesController::class, 'save'])
        ->middleware(['auth', Permission::ContentExport->middleware()]);
});

Theme::listen(ThemeEvents::THEME_REGISTER_VIEWS, function (ThemeViews $views): void {
    $views->renderAfter('entities.export-menu', 'export-menu.enhancement', 1000);
});
