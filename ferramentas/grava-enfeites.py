"""Grava em voz/ os nomes dos enfeites e dos cenários (campo eo: de ENF e CEN, em index.html) e os cumprimentos das visitas.
Usa a mesma voz e o mesmo volume de grava-textos.py. O arquivo é g_e_NOME.mp3, com cx, gx, hx, jx, sx e ux no lugar dos acentos."""
import importlib,os,re,subprocess,sys
import numpy as np
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI);g=importlib.import_module('grava-textos')
M=dict(zip('ĉĝĥĵŝŭ',['cx','gx','hx','jx','sx','ux']))
pagina=open(os.path.join(AQUI,'..','index.html'),encoding='utf8').read();bloco=pagina[pagina.index('const JARDIM='):pagina.index('/* ---------- jardim: tela principal')]
for nome in sorted(set(re.findall(r"eo:'([^']+)'",bloco))-{'tago'})+['Saluton!','Dankon!']:
    x=np.concatenate([g.nivel(g.diz(nome if nome.endswith('!') else nome+'.')),np.zeros(int(.05*g.SR),np.float32)])
    f='g_e_'+''.join(M.get(c,c) for c in nome.strip('!').lower().replace(' ','_'))+'.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(g.SR),'-i','-','-b:a','48k','-map_metadata','-1','-write_xing','0',g.OUT+f],input=x.astype(np.float32).tobytes(),check=True);print(f)
