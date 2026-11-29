<?php
require __DIR__ . '/../src/Preferences.php';
use ExportMenu\Preferences;
function expect($value, $expected): void { if ($value !== $expected) { throw new RuntimeException(var_export($value, true)); } }
expect(Preferences::normalize(null), Preferences::defaults());
expect(Preferences::normalize(['order'=>['ext:pdf','ext:pdf','<script>',1,'ext:docx'], 'hidden'=>['ext:html'], 'closeOnLeave'=>true]), ['order'=>['ext:pdf','ext:docx'],'hidden'=>['ext:html'],'closeOnLeave'=>true]);
expect(Preferences::normalize(['closeOnLeave'=>'true']), Preferences::defaults());
expect(count(Preferences::normalize(['order'=>array_map(fn($i)=>'id:'.$i,range(1,200))])['order']),128);
expect(Preferences::validId('ext:foo%2Bbar'),true);
expect(Preferences::validId(str_repeat('x',181)),false);
echo "Preferences tests passed\n";
