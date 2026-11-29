<?php
namespace ExportMenu;

final class Preferences
{
    public const KEY = 'bookstack-export-menu.preferences';
    public const MAX_ITEMS = 128;
    public static function root(): string { return dirname(__DIR__); }

    public static function defaults(): array
    {
        return ['order' => [], 'hidden' => [], 'closeOnLeave' => false];
    }

    public static function validId(mixed $id): bool
    {
        return is_string($id) && strlen($id) <= 180 && preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._:%~-]*$/D', $id) === 1;
    }

    public static function normalize(mixed $value): array
    {
        $defaults = self::defaults();
        if (!is_array($value)) return $defaults;
        foreach (['order', 'hidden'] as $key) {
            if (isset($value[$key]) && is_array($value[$key])) {
                $defaults[$key] = array_values(array_unique(array_filter(array_slice($value[$key], 0, self::MAX_ITEMS), [self::class, 'validId'])));
            }
        }
        $defaults['closeOnLeave'] = ($value['closeOnLeave'] ?? false) === true;
        return $defaults;
    }

    public static function load(): array
    {
        $raw = setting()->getForCurrentUser(self::KEY, '');
        return self::normalize(is_string($raw) ? json_decode($raw, true) : null);
    }

    public static function save(array $preferences): void
    {
        $value = self::normalize($preferences);
        if ($value === self::defaults()) {
            setting()->removeForCurrentUser(self::KEY);
        } else {
            setting()->putForCurrentUser(self::KEY, json_encode($value, JSON_THROW_ON_ERROR));
        }
    }

    public static function messages(): array
    {
        $language = strtolower(explode('-', str_replace('_', '-', user()->getLocale()->htmlLang()))[0]);
        $en = require __DIR__ . '/../lang/en/messages.php';
        return $language === 'ru' ? array_replace($en, require __DIR__ . '/../lang/ru/messages.php') : $en;
    }
}
