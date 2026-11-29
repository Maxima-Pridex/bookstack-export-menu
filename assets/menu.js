'use strict';
const start = () => {
    const root = document.querySelector('#export-menu');
    const toggle = root?.querySelector('button[refs="dropdown@toggle"]');
    const menu = root?.querySelector('[role="menu"]');
    // Leave the native implementation intact on unsupported browsers/markup.
    if (!root || !toggle || !menu || root.dataset.bsem || typeof menu.showPopover !== 'function') return;
    const t = config.messages;
    const icons = {
        settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',
        check: '<path d="m5 12 4 4L19 6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
        reset: '<path d="M3 11a9 9 0 1 1 3 7M3 4v7h7"/>',
        leaveOn: '<path d="M3 3v15l5-5 4 8 3-2-4-7h7L3 3Zm13 0h6v6m0-6-6 6"/>',
        leaveOff: '<path d="M3 3v15l5-5 4 8 3-2-4-7h7L3 3Zm13 0 6 6m0-6-6 6"/>',
        eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="M3 3l18 18M10 5a12 12 0 0 1 2 0c6 0 10 7 10 7a17 17 0 0 1-4 4M6 6a17 17 0 0 0-4 6s4 7 10 7a11 11 0 0 0 4-1"/>',
        up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
        drag: '<circle cx="9" cy="5" r="1.7"/><circle cx="15" cy="5" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="19" r="1.7"/><circle cx="15" cy="19" r="1.7"/>',
    };
    const nativeIcons = document.querySelector('#bsem-native-icons')?.content;
    const svg = name => nativeIcons?.querySelector(`[data-icon="${name}"]`)?.innerHTML || `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
    const button = (name, label, action) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'bsem-tool';
        b.title = label; b.setAttribute('aria-label', label); b.innerHTML = svg(name);
        if(nativeIcons?.querySelector(`[data-icon="${name}"]`)) b.classList.add('bsem-native');
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); action(e); }); return b;
    };
    const copy = p => ({order: [...p.order], hidden: [...p.hidden], closeOnLeave: !!p.closeOnLeave});
    const defaults = () => ({order: [], hidden: [], closeOnLeave: false});
    let saved = copy(config.preferences), draft = copy(saved), editing = false, open = false, busy = false;
    let dragId = null, errorText = '', scheduled = false;
    const minimumWidth = 260;
    const records = new Map();
    const header = document.createElement('li'); header.className = 'bsem-header'; header.setAttribute('role','presentation');
    const title = document.createElement('span'); title.className = 'bsem-title'; title.textContent = config.title;
    const actions = document.createElement('div'); actions.className = 'bsem-actions'; header.append(title, actions);
    const status = document.createElement('li'); status.className = 'bsem-status'; status.setAttribute('role','status'); status.hidden = true;
    const single = button('settings', t.settings, e => { if (!open) show(true, e.detail === 0); else close(); }); single.classList.add('bsem-single'); single.hidden = true;
    if (config.editable) root.append(single);
    root.dataset.bsem = '1'; root.classList.add('bsem-active'); menu.classList.add('bsem-menu'); menu.setAttribute('popover','manual'); menu.tabIndex = -1;
    toggle.setAttribute('aria-haspopup','true');
    function identify(li, action) {
        const explicit = li.dataset.exportId || action.dataset.exportId;
        if (explicit && /^[a-zA-Z0-9][a-zA-Z0-9._:%~-]{0,179}$/.test(explicit)) return 'id:' + explicit.slice(0,177);
        const ext = action.lastElementChild?.textContent.trim().toLowerCase();
        // Extension is locale-independent and available on native and extension menu entries.
        if (ext && /^\.[a-z0-9][a-z0-9._+-]{0,31}$/.test(ext)) return 'ext:' + encodeURIComponent(ext.slice(1));
        const href = action.getAttribute('href');
        if (href && !href.startsWith('#')) {
            try { const u = new URL(href, document.baseURI); const path = u.pathname.match(/\/export\/(.+)$/); if (path) return 'path:' + encodeURIComponent(path[1]).slice(0,175); } catch (_) {}
        }
        return null;
    }
    function discover() {
        for (const [li, r] of records) if (li.parentElement !== menu) records.delete(li);
        for (const li of Array.from(menu.children)) {
            if (li === header || li === status || records.has(li)) continue;
            const action = li.querySelector('a[role="menuitem"],button[role="menuitem"],a[href]');
            if (!action) continue;
            const id = identify(li, action);
            const label = action.firstElementChild?.textContent.trim() || action.textContent.trim();
            records.set(li, {li, action, id, label, originallyHidden: li.hidden || action.hidden || li.style.display === 'none' || action.style.display === 'none', row:null});
            action.setAttribute('data-bsem-original','');
        }
    }
    function available() { return [...records.values()].filter(r => !r.originallyHidden); }
    function list(p) {
        const all = available(); const counts = new Map();
        all.forEach(r => { if (r.id) counts.set(r.id, (counts.get(r.id)||0)+1); });
        all.forEach(r => r.managed = !!r.id && counts.get(r.id) === 1);
        const rank = new Map(p.order.map((id,i)=>[id,i]));
        return all.sort((a,b)=>(a.managed ? rank.get(a.id)??Infinity : Infinity)-(b.managed ? rank.get(b.id)??Infinity : Infinity));
    }
    function visible(p) { const all = list(p); return all.filter(r => !r.managed || !p.hidden.includes(r.id)); }
    function effective() { const v = visible(saved); return v.length ? v : list(saved); } // Recover if available formats changed.
    function move(id, step) {
        const ids = list(draft).filter(r=>r.managed).map(r=>r.id); const i=ids.indexOf(id), j=i+step;
        if (i<0 || j<0 || j>=ids.length) return;
        [ids[i],ids[j]]=[ids[j],ids[i]]; setOrder(ids); render(id, step<0?'up':'down');
    }
    function setOrder(ids) { draft.order = [...ids, ...draft.order.filter(id=>!ids.includes(id))].slice(0,128); }
    function drop(id, target, after) {
        const ids=list(draft).filter(r=>r.managed).map(r=>r.id).filter(x=>x!==id); const i=ids.indexOf(target);
        if(i<0||id===target) return; ids.splice(i+(after?1:0),0,id); setOrder(ids); render();
    }
    async function save() {
        if (busy || !visible(draft).length) return;
        busy=true; errorText=''; render();
        try {
            const response=await fetch(config.endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Accept':'application/json','X-CSRF-TOKEN':config.csrf},body:JSON.stringify(draft),redirect:'error'});
            if(!response.ok) throw Error('save');
            const data=await response.json(); saved=copy(data.preferences); editing=false; draft=copy(saved);
        } catch (_) { errorText=t.save_failed; }
        finally { busy=false; render(); }
    }
    function render(focusId, focusTool) {
        observer.disconnect();
        try {
            discover(); const all=list(editing?draft:saved); const shown=editing?all:effective();
            menu.classList.toggle('bsem-editing',editing); actions.replaceChildren();
            const add=(name,label,fn,disabled=false)=>{const b=button(name,label,fn);b.disabled=disabled;actions.append(b);return b;};
            if (editing) {
                const leave=add(draft.closeOnLeave?'leaveOn':'leaveOff',draft.closeOnLeave?t.leave_on:t.leave_off,e=>{draft.closeOnLeave=!draft.closeOnLeave;render();focusControl(e, actions.firstElementChild);},busy);leave.classList.add('bsem-leave');leave.setAttribute('aria-pressed',String(draft.closeOnLeave));
                add('reset',t.reset,e=>{draft=defaults();errorText='';render();focusControl(e, actions.children[1]);},busy);
                add('check',t.save,save,busy||!visible(draft).length);
                add('x',t.cancel,e=>{editing=false;draft=copy(saved);errorText='';render();focusControl(e, actions.firstElementChild);},busy);
            } else if(config.editable) add('settings',t.settings,e=>{editing=true;draft=copy(saved);errorText='';render();focusControl(e, actions.firstElementChild);});
            menu.prepend(header); const managed=all.filter(r=>r.managed);
            for(const r of records.values()) { if(r.row){r.row.remove();r.row=null;} if(!r.originallyHidden) r.li.hidden=!shown.includes(r); }
            for(const r of all) {
                menu.append(r.li);
                if(!editing) continue;
                const row=document.createElement('div'); row.className='bsem-row';r.row=row;
                const hidden=r.managed&&draft.hidden.includes(r.id);row.classList.toggle('bsem-muted',hidden);
                const grip=document.createElement('span');grip.className='bsem-drag';grip.innerHTML=svg('drag');grip.title=t.drag;grip.draggable=r.managed&&!busy; row.append(grip);
                grip.addEventListener('dragstart',e=>{dragId=r.id;e.dataTransfer.setData('text/plain',r.id);e.dataTransfer.effectAllowed='move';});
                grip.addEventListener('dragend',()=>{dragId=null;menu.querySelectorAll('.bsem-drop').forEach(x=>x.classList.remove('bsem-drop'));});
                row.addEventListener('dragover',e=>{if(dragId&&r.managed&&dragId!==r.id){e.preventDefault();row.classList.add('bsem-drop');}});
                row.addEventListener('dragleave',()=>row.classList.remove('bsem-drop'));
                row.addEventListener('drop',e=>{if(dragId&&r.managed){e.preventDefault();drop(dragId,r.id,e.clientY>row.getBoundingClientRect().top+row.offsetHeight/2);dragId=null;}});
                const label=document.createElement('span');label.className='bsem-label';label.textContent=r.label;label.title=r.action.textContent.trim();row.append(label);
                const eye=button(hidden?'eyeOff':'eye',hidden?t.show:t.hide,()=>{draft.hidden=hidden?draft.hidden.filter(id=>id!==r.id):[...draft.hidden,r.id].slice(0,128);errorText='';render(r.id,'eye');});eye.disabled=!r.managed||busy;eye.setAttribute('aria-pressed',String(!hidden));eye.dataset.tool='eye';row.append(eye);
                for(const [name,step] of [['up',-1],['down',1]]) {const b=button(name,t[name],()=>move(r.id,step));const index=managed.indexOf(r);b.disabled=busy||index<0||index+step<0||index+step>=managed.length;b.dataset.tool=name;row.append(b);}
                r.li.append(row);
            }
            status.textContent=errorText||(editing&&!visible(draft).length?t.one_required:'');status.hidden=!status.textContent;menu.append(status);
            const count=effective().length;single.hidden=!config.editable||count!==1;root.classList.toggle('bsem-single-mode',!single.hidden);
            if(open) position();
            if(focusId) {const r=all.find(r=>r.id===focusId);const b=r?.row?.querySelector(`[data-tool="${focusTool}"]`);if(b&&!b.disabled)b.focus();else r?.row?.querySelector('[data-tool="eye"]')?.focus();}
        } finally {observer.observe(menu,{childList:true});}
    }
    function focusControl(event, control) {
        // Mouse users do not need a forced focus ring on an unrelated control.
        (event.detail === 0 ? control : menu)?.focus({preventScroll:true});
    }
    function position() {
        if(!open)return;
        const rect=toggle.getBoundingClientRect(); const anchor=root.getBoundingClientRect();const vv=window.visualViewport; const left=vv?.offsetLeft||0, top=vv?.offsetTop||0, vw=vv?.width||innerWidth,vh=vv?.height||innerHeight;
        const edge=8, gap=4;
        // Match the full action row, not just the export button's right edge.
        // Reserve a minimum width for editing controls, and clamp to the viewport.
        menu.style.width=Math.max(0,Math.min(Math.max(minimumWidth,anchor.width),vw-edge*2))+'px';menu.style.maxHeight='none';
        const natural=menu.scrollHeight+2, below=top+vh-edge-rect.bottom-gap, above=rect.top-top-edge-gap;
        const up=natural>below&&above>below;const room=Math.max(0,up?above:below);
        const h=Math.min(natural,room||Math.max(0,vh-edge*2));menu.style.maxHeight=h+'px';
        const rtl=getComputedStyle(root).direction==='rtl';
        const preferredX=rtl?anchor.right-menu.offsetWidth:anchor.left;
        const x=Math.max(left+edge,Math.min(preferredX,left+vw-menu.offsetWidth-edge));
        const y=up?rect.top-gap-menu.offsetHeight:rect.bottom+gap;
        menu.style.left=x+'px';menu.style.top=Math.max(top+edge,Math.min(y,top+vh-menu.offsetHeight-edge))+'px';
    }
    function show(forceEdit=false, keyboard=false) {
        discover();editing=forceEdit;draft=copy(saved);errorText='';open=true;render();
        menu.classList.add('bsem-open');menu.showPopover();toggle.setAttribute('aria-expanded','true');
        // Match native menu width where possible; reserve enough space for controls without resizing on edit.
        position();
        if(forceEdit && keyboard) actions.firstElementChild?.focus({preventScroll:true});
        else menu.focus({preventScroll:true});
    }
    function close(focus=false) {
        if(!open||busy)return;open=false;editing=false;draft=copy(saved);errorText='';menu.classList.remove('bsem-open');
        if(menu.matches(':popover-open'))menu.hidePopover();toggle.setAttribute('aria-expanded','false');render();if(focus)toggle.focus();
    }
    function activate(e) {
        e.preventDefault();e.stopImmediatePropagation();if(busy)return;if(open){close();return;}
        discover();const formats=effective();if(formats.length===1){formats[0].action.click();return;}if(formats.length||config.editable)show();
        if(e.type==='keydown')menu.querySelector('li:not([hidden]) a[role="menuitem"]')?.focus();
    }
    toggle.addEventListener('click',activate,true);
    toggle.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown'].includes(e.key))activate(e);},true);
    menu.addEventListener('click',e=>{if(editing)return;const r=[...records.values()].find(r=>r.action.contains(e.target));if(r)close();},true);
    menu.addEventListener('keydown',e=>{if(editing){if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key))e.stopPropagation();return;}if(!['ArrowDown','ArrowUp'].includes(e.key))return;const links=effective().map(r=>r.action);let i=links.indexOf(document.activeElement);i=(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length;e.preventDefault();e.stopPropagation();links[i]?.focus();});
    document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
    document.addEventListener('pointerdown',e=>{if(open&&!root.contains(e.target))close();},true);
    menu.addEventListener('mouseleave',()=>{if(open&&!editing&&saved.closeOnLeave)close();});
    window.addEventListener('resize',position);window.addEventListener('scroll',e=>{if(open&&e.target!==menu)position();},true);
    window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
    const observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;render();});}});
    render();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
