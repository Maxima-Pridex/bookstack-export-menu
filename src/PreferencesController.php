<?php
namespace ExportMenu;

use BookStack\Http\Controller;
use Illuminate\Http\Request;

final class PreferencesController extends Controller
{
    public function save(Request $request)
    {
        $value = $request->validate([
            'order' => ['present', 'array', 'max:128'],
            'order.*' => ['required', 'string', 'distinct', 'max:180', 'regex:/^[a-zA-Z0-9][a-zA-Z0-9._:%~-]*$/D'],
            'hidden' => ['present', 'array', 'max:128'],
            'hidden.*' => ['required', 'string', 'distinct', 'max:180', 'regex:/^[a-zA-Z0-9][a-zA-Z0-9._:%~-]*$/D'],
            'closeOnLeave' => ['required', 'boolean'],
        ]);
        $value['closeOnLeave'] = (bool) $value['closeOnLeave'];
        Preferences::save($value);
        return response()->json(['preferences' => Preferences::normalize($value)]);
    }
}
