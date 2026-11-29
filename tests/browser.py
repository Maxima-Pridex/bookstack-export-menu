#!/usr/bin/env python3
"""Standalone Chromium integration fixture, not a running BookStack installation."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
css = (root/'assets/menu.css').read_text()
js = (root/'assets/menu.js').read_text()
messages = dict(settings='Settings',save='Save',cancel='Cancel',reset='Reset',leave_on='Leave on',leave_off='Leave off',hide='Hide',show='Show',up='Up',down='Down',drag='Drag',one_required='Keep one',save_failed='Save failed')
config = dict(preferences=dict(order=[],hidden=[],closeOnLeave=False),editable=True,endpoint='https://example.test/export-menu/preferences',csrf='token',title='Export',messages=messages)
fixture = '''<html><head><style>body{font:14px Arial;margin:0}.panel{position:absolute;right:5px;bottom:5px;width:180px;height:80px;overflow:hidden}.dropdown-menu{display:none;list-style:none;background:#fff;box-shadow:0 0 2px #333;position:absolute;min-width:220px;padding:4px 0}.label-item{display:grid;grid-template-columns: auto min-content;gap:16px;padding:8px 16px}.label-item:hover{background:#eee}#export-menu{margin-top:42px}</style>'''+ '<style>'+css+'</style></head><body><div class="panel"><div id="export-menu"><button refs="dropdown@toggle" aria-expanded="false">Export</button><ul role="menu" class="dropdown-menu wide">'+''.join(f'<li><a href="#{ext}" role="menuitem" class="label-item"><span>{name}</span><span>.{ext}</span></a></li>' for name,ext in [('HTML','html'),('PDF','pdf'),('Text','txt'),('Markdown','md'),('ZIP','zip')])+'''</ul></div></div><script>window.calls=[]; document.querySelectorAll('li a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();calls.push(a.lastElementChild.textContent)})); document.querySelector('button').addEventListener('click',()=>{window.nativeCalled=true;});</script>'''
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390,'height': 350})
    saves=[]
    def respond(route):
        data=route.request.post_data_json; saves.append(data); route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'preferences':data}))
    page.route('https://example.test/export-menu/preferences',respond)
    page.goto('about:blank')
    page.set_content(fixture+'<script>(()=>{const config='+json.dumps(config)+';'+js+'})();</script></body></html>')
    page.wait_for_selector('#export-menu.bsem-active')
    toggle=page.locator('button[refs="dropdown@toggle"]');menu=page.locator('[role="menu"]')
    toggle.click(); assert menu.is_visible(); assert not page.evaluate('!!window.nativeCalled')
    bounds=menu.bounding_box(); assert bounds['y']>=0 and bounds['y']+bounds['height']<=350 and bounds['x']>=0 and bounds['x']+bounds['width']<=390
    assert page.evaluate('document.querySelector("[role=menu]").matches(":popover-open")')
    # Pointer leaving defaults to staying open.
    page.mouse.move(10,10); assert menu.is_visible()
    menu.get_by_role('button',name='Settings').click(); assert menu.bounding_box()['width']==bounds['width']; assert menu.locator('.bsem-leave').evaluate('el=>document.activeElement!==el')
    assert menu.evaluate("m=>getComputedStyle(m).paddingTop==='0px' && getComputedStyle(m).paddingLeft==='8px' && getComputedStyle(m).paddingBottom==='0px'")
    assert menu.locator('.bsem-leave').bounding_box()['x']+menu.locator('.bsem-leave').bounding_box()['width'] < menu.get_by_role('button',name='Reset').bounding_box()['x']-8
    menu.locator('.bsem-row').nth(1).get_by_role('button',name='Up').click(); assert menu.locator('.bsem-label').first.inner_text()=='PDF'
    menu.locator('.bsem-row').nth(1).get_by_role('button',name='Hide').click();
    menu.get_by_role('button',name='Save').click(); page.wait_for_selector('.bsem-editing',state='detached'); assert len(saves)==1
    assert saves[0]['hidden']==['ext:html']; assert saves[0]['order'][0]=='ext:pdf'
    # Third-party insertion after module setup and original click listener preserved.
    page.evaluate('''() => {const li=document.createElement('li');li.innerHTML='<a href="#" role="menuitem" class="label-item"><span>Third-party format</span><span>.custom</span></a>';li.firstChild.addEventListener('click',e=>{e.preventDefault();calls.push('custom')});document.querySelector('[role=menu]').append(li)}''')
    page.get_by_text('Third-party format',exact=True).click(); assert page.evaluate('calls.includes("custom")'); assert not menu.is_visible()
    toggle.click();menu.get_by_role('button',name='Settings').click();menu.get_by_role('button',name='Reset').click();menu.get_by_role('button',name='Cancel').click(); assert not menu.get_by_text('HTML',exact=True).is_visible()
    page.keyboard.press('Escape');assert not menu.is_visible()
    toggle.click();menu.get_by_role('button',name='Settings').click();menu.get_by_role('button',name='Reset').click();menu.get_by_role('button',name='Leave off').click();menu.get_by_role('button',name='Save').click();page.wait_for_selector('.bsem-editing',state='detached');assert menu.get_by_text('HTML',exact=True).is_visible();
    page.mouse.move(10,10);assert not menu.is_visible()
    toggle.click();menu.get_by_role('button',name='Settings').click();menu.get_by_role('button',name='Reset').click()
    for i in range(1,6):menu.locator('.bsem-row').nth(i).get_by_role('button',name='Hide').click()
    assert menu.get_by_role('button',name='Save').is_enabled();menu.get_by_role('button',name='Save').click();page.wait_for_selector('.bsem-editing',state='detached')
    page.keyboard.press('Escape');toggle.click();assert page.evaluate('calls.includes(".html")');assert not menu.is_visible()
    page.locator('.bsem-single').click();assert menu.locator('.bsem-editing').count()==0 or menu.is_visible();assert menu.get_by_role('button',name='Reset').is_visible()
    # Wide action row: match the row width and leading edge in both modes.
    page.keyboard.press('Escape')
    page.set_viewport_size({'width': 900, 'height': 650})
    page.set_content(fixture+'<style>.panel{left:100px;right:auto;width:330px}</style><script>(()=>{const config='+json.dumps(config)+';'+js+'})();</script></body></html>')
    page.wait_for_selector('#export-menu.bsem-active'); toggle.click()
    anchor=page.locator('#export-menu').bounding_box(); bounds=menu.bounding_box()
    assert abs(anchor['x']-bounds['x'])<1 and abs(anchor['width']-bounds['width'])<1,(anchor,bounds)
    menu.get_by_role('button',name='Settings').focus(); page.keyboard.press('Enter')
    assert menu.locator('.bsem-leave').evaluate('el=>document.activeElement===el && el.matches(\":focus-visible\")')
    assert abs(menu.bounding_box()['width']-bounds['width'])<1
    browser.close()
print('Chromium fixture passed')
