@php
    $exportMenuConfig = [
        'preferences' => \ExportMenu\Preferences::load(),
        'editable' => !user()->isGuest(),
        'endpoint' => url('/export-menu/preferences'),
        'csrf' => csrf_token(),
        'title' => trans('entities.export'),
        'messages' => \ExportMenu\Preferences::messages(),
    ];
@endphp
<template id="bsem-native-icons">
    <span data-icon="settings">@icon('settings')</span>
    <span data-icon="check">@icon('check')</span>
    <span data-icon="x">@icon('close')</span>
    <span data-icon="up">@icon('chevron-up')</span>
    <span data-icon="down">@icon('chevron-down')</span>
</template>
<style nonce="{{ $cspNonce ?? '' }}">{!! file_get_contents(\ExportMenu\Preferences::root() . '/assets/menu.css') !!}</style>
<script nonce="{{ $cspNonce ?? '' }}">
(() => {
    const config = @json($exportMenuConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    {!! file_get_contents(\ExportMenu\Preferences::root() . '/assets/menu.js') !!}
})();
</script>
