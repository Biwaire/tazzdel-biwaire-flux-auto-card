import base64,json,subprocess,sys,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
v=json.load(open(os.path.join(root,'package.json')))['version']
subprocess.run([sys.executable,os.path.join(root,'src','patch.py'),os.path.join(root,'src','flux.html'),'/tmp/fx_patched.html'],check=True)
b=base64.b64encode(open('/tmp/fx_patched.html','rb').read()).decode()
js=open(os.path.join(root,'src','card.js'),encoding='utf-8').read().replace('@@VERSION@@',v).replace('@@PAGE@@',b)
open(os.path.join(root,'dist','tazzdel-biwaire-flux-auto-card.js'),'w',encoding='utf-8').write(js)
print('OK', v, len(js)//1024, 'Ko')
