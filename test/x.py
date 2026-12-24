import sys
from playwright.sync_api import sync_playwright
mode=sys.argv[1] if len(sys.argv)>1 else 'zen'; cfg=sys.argv[2] if len(sys.argv)>2 else "{type:'x'}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':1280,'height':720});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.add_init_script("window.CFG="+cfg)
    pg.goto('file:///home/claude/flx/test/t.html#'+mode);pg.wait_for_timeout(4500)
    fr=pg.frames[1]
    pg.screenshot(path=f'test/{mode}_wiz.jpg',quality=80)
    if fr.query_selector('#wzOk'): fr.click('#wzOk')
    pg.wait_for_timeout(2500);pg.screenshot(path=f'test/{mode}_run.jpg',quality=80)
    print(errs); print(fr.evaluate("JSON.stringify({b:C.brand,n:C.names,l:C.lvl,pw:C.pw,n5:C.name5,l5:C.lvl5,ecsT:C.ecsT,ecsB:C.ecsB,wh:C.wh,clim:C.clim,cams:C.cams,scr:C.scr,dash:C.dash})"))
    b.close()
