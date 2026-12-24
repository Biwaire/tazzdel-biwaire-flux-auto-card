# Retouches de la page « Flux d’énergie Pro Zendure » de tazzdel pour la carte :
# hass fourni par la carte, réglages de l'éditeur, détection Izypower / Isypower, petites corrections.
import sys
s = open(sys.argv[1], encoding='utf-8').read()
def O(a, b):
    global s
    if a in s: s = s.replace(a, b)
    else: print('  (absent, ignoré)', a[:60])
def R(a, b, n=1):
    if n == 0: return O(a, b)
    global s
    c = s.count(a)
    assert c == n, (a[:70], c); s = s.replace(a, b)

# 1. hass donné par la carte
R("function getHass(){for(", "function getHass(){if(window.__CARD_HASS)return window.__CARD_HASS;for(")

# 2. réglages de l'éditeur : appliqués au départ, après la lecture des réglages enregistrés et après la détection
R("if(!Array.isArray(C.solU))C.solU=DEF.solU.slice();",
"""if(!Array.isArray(C.solU))C.solU=DEF.solU.slice();
let BRAND='zendure',r_brand='zendure';
const cardSet=()=>{const CC=window.__CARD_CFG||{};if(C.vNuit!==2){C.dimNight=false;C.nightK=Math.min(+C.nightK||.4,.4);C.dimLvl=Math.max(+C.dimLvl||.8,.8);C.vNuit=2}if(CC.set){Object.keys(CC.set).forEach(k=>{C[k]=JSON.parse(JSON.stringify(CC.set[k]))})}if(CC.brand)BRAND=CC.brand;if(!CC.set||CC.set.dash===undefined)C.dash=''};cardSet();""")
R("const save=()=>{try{localStorage.setItem('fluxZ',JSON.stringify(C))}catch(e){}",
  "const save=()=>{try{localStorage.setItem('fluxZ',JSON.stringify(C))}catch(e){}try{window.__CARD_SAVE&&window.__CARD_SAVE(C)}catch(e){}")
R("if(r&&r.value&&typeof r.value==='object'){Object.assign(C,r.value);",
  "if(r&&r.value&&typeof r.value==='object'){Object.assign(C,r.value);cardSet();")

# 2b. nuit moins sombre dans une carte : voile de nuit plus léger, écran non tamisé par défaut
R("dimNight:true","dimNight:false");R("nightK:.62","nightK:.4");R("dimLvl:0.55","dimLvl:0.8");R("shift:true","shift:false")

# 3. lecture d'un capteur avec « - » devant (signe inversé), utile pour Izypower
R("const rd=id=>{if(id&&id.includes('|')){", "const rd=id=>{if(id&&(id.includes('|')||id[0]==='-')){")

# 4. détection Izypower / Isypower (…_pile_average + …_bat_in_out) quand aucune Zendure n'est trouvée
R("  devs.sort((a,b)=>a.name.localeCompare(b.name));",
"""  devs.sort((a,b)=>a.name.localeCompare(b.name));
  if(!devs.length){const ids=Object.keys(S);ids.filter(id=>/^sensor\\..+_pile_average$/.test(id)).forEach(lv=>{const p=lv.replace(/_pile_average$/,''),
      pw=ids.find(x=>x.startsWith(p+'_')&&/_(bat_in_out|ac_input_and_output)$/.test(x))||'',
      sol=ids.find(x=>x.startsWith(p+'_')&&/_(pv_power|solar_power|pv_input_power)$/.test(x))||'';
      devs.push({name:izyName((S[lv].attributes.friendly_name||'').replace(/\\s*(pile )?average.*$/i,''))||izyName(p.slice(7).replace(/_/g,' '))||'Batterie '+(devs.length+1),model:'Izypower',lvl:lv,sol,pw:pw?'-'+pw:'',hyper:false,virt:false,izy:true})});
    BRAND=devs.length?'izy':'zendure'}else BRAND='zendure';r_brand=BRAND;""")
R("  const hy=devs.filter(d=>d.hyper),ot=devs.filter(d=>!d.hyper),slot=[",
  "  const hy=devs.filter(d=>d.hyper),ot=devs.filter(d=>!d.hyper),slot=BRAND==='izy'?[devs[0],devs[1],devs[2],devs[3],devs[4]]:[")
R("function applyDetect(r){", "function applyDetect(r){BRAND=r_brand;C.brand=BRAND;")
R("r[k]||(k==='weather'?C.weather:''));save()}","r[k]||(k==='weather'?C.weather:''));cardSet();save()}")
R("function getHass(){", """function izyName(n){n=String(n||'').replace(/iz?sypower|izypower/ig,' ').replace(/[\\-–_|·:]+/g,' ').replace(/\\s+/g,' ').trim();const seen={};n=n.split(' ').filter(w=>{const k=w.toLowerCase();if(seen[k])return false;seen[k]=1;return true}).join(' ');return n?n[0].toUpperCase()+n.slice(1):''}
function getHass(){""")

# 5. textes : la station n'est plus réservée à Zendure
R("<title>Flux energie Pro Zendure 4 partage</title>", "<title>Flux Auto</title>")
R("<h2>✅ Installation Zendure trouvée</h2>", "<h2>✅ Installation ${BRAND==='izy'?'Izypower / Isypower':'Zendure'} trouvée</h2>")
R("<h2>👋 Bienvenue ! On connecte ta batterie Zendure</h2>",
  "<h2>👋 Bienvenue ! On connecte ta batterie</h2><p style=\"color:#fde68a;font-size:17px;margin:2px 0\">Izypower / Isypower : installe d’abord leur intégration, puis touche « J’ai fini : détecter ». Zendure : suis les trois étapes.</p>")
R("<h2>Réglages · Flux d’énergie Pro</h2>",
  "<h2>Réglages · Flux Auto</h2><p style=\"color:#fde68a;font-size:15px;margin:0 0 6px\">Les capteurs se règlent aussi dans l’éditeur visuel de la carte : ceux de l’éditeur passent en premier.</p>")
R("Panneaux branchés sur les Zendure (somme des entrées solaires)", "Panneaux branchés sur les batteries (somme des entrées solaires)", 2)



# 6. ballon : la dernière recherche écrasait la sonde du haut trouvée juste avant (et pouvait prendre celle du bas)
R("  r.ecsT=Object.keys(S).find(id=>id.startsWith('sensor.')&&/°C|°F/",
  "  if(!r.ecsT)r.ecsT=Object.keys(S).find(id=>id!==r.ecsB&&id.startsWith('sensor.')&&/°C|°F/")

R("r.ecsT=top||tmp.find(id=>id!==bot)||'';r.ecsB=top&&bot?bot:'';","r.ecsT=top||tmp.find(id=>id!==bot)||'';r.ecsB=bot&&r.ecsT&&r.ecsT!==bot?bot:'';")
# 7. SOC mini par batterie : un nombre ou un capteur ; charge max de la voiture : valeur ou capteur
R("const smin=i=>{const v=+C['smB'+i]||0;return v>0?v:C.socMin};",
  "const smin=i=>{let v=C['smB'+i];if(typeof v==='string'&&v.includes('.')){v=rd(v)}else v=+v||0;return v>0?v:C.socMin};\nconst evTgt=()=>{const v=C.evCibleE?rd(C.evCibleE):null;return v!=null&&v>0?v:C.evCible};")
O("D.evSoc>=C.evCible", "D.evSoc>=evTgt()")
R("hcEnt:'',alerts", "hcEnt:'',evCibleE:'',alerts")

# 8. sans assistant quand les batteries sont choisies dans l'éditeur
R("setTimeout(function tryWiz(){HASS=getHass();if(HASS){",
  "setTimeout(function tryWiz(){HASS=getHass();if(HASS&&window.__CARD_CFG&&window.__CARD_CFG.manual){if(!wizShown){wizShown=true;loadRemote().then(()=>{C.seen=true;try{const r=autoDetect();DET=r;applyDetect(r)}catch(e){}cardSet();ecsHist();setTimeout(fitCheck,10)})}return}if(HASS){")

# 9. noms longs des batteries : ils ne débordent plus sur la barre
O("cx.fillStyle='#cbd5e1';cx.textAlign='left';cx.fillText(m.n,x0+14,yy+12,W*.3);","cx.fillStyle='#cbd5e1';cx.textAlign='left';cx.fillText(m.n,x0+14,yy+12,W*.33-22);")
R("hIntro:true","hIntro:false")
# 10. le hub n'affiche plus les pages de tazzdel (les siennes seulement)
R("dflt=String(DEF.dash||'').split(',')","dflt=String('').split(',')")
R("'🧠 Le cerveau'","'🏠 La maison'",0)
open(sys.argv[2], 'w', encoding='utf-8').write(s)
print('patch ok')
