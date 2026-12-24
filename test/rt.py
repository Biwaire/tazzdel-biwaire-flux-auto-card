import json
from playwright.sync_api import sync_playwright
cfg={"type":"custom:tazzdel-biwaire-flux-auto-card","grid":"sensor.shelly_3em_total_active_power","batteries":[{"name":"A","level":"sensor.solarflow_1_electric_level","power":"sensor.solarflow_1_pack_input_power","solar":"sensor.x","soc_min":20},{},{"name":"C","level":"sensor.solarflow_3_electric_level"}],"cameras":["camera.piscine"],"dashboards":"Maison=/lovelace/maison","price_buy":0.2,"flows":False,"speed":1.5,"fps":45,"dog":True,"offpeak_periods":"22:00-06:00","ev_target":90}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':900,'height':800});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///home/claude/flx/test/t.html#zen');pg.wait_for_timeout(1500)
    r=pg.evaluate("""cfg=>{const el=document.createElement('tazzdel-biwaire-flux-auto-card-editor');window.__o=null;
      el.addEventListener('config-changed',e=>window.__o=e.detail.config);
      const f=document.createElement('ha-form');return 1}""",cfg)
    # stub ha-form
    pg.evaluate("""cfg=>{customElements.get('ha-form')||customElements.define('ha-form',class extends HTMLElement{});
      const el=document.createElement('tazzdel-biwaire-flux-auto-card-editor');document.body.appendChild(el);
      el.setConfig(cfg);el.hass=window.c.hass;window.__el=el}""",cfg)
    pg.wait_for_timeout(300)
    out=pg.evaluate("""()=>{const f=window.__el._f;const d=f.data;let got=null;window.__el.addEventListener('config-changed',e=>got=e.detail.config);
      f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:d}}));return got}""")
    print(errs);print(json.dumps(out)==json.dumps(cfg) or sorted(out.items())==sorted(cfg.items()));print(out)
    b.close()
