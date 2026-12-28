"""Grava em voz/ os textos, as conversas e as cartas do jogo (TEXTOS, em index.html).
Precisa de node, ffmpeg, numpy e do RHVoice com a correção de voz-acento.patch, instalado na pasta da variável RHVOICE."""
import subprocess,os,json,re,sys,numpy as np
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));RH=os.environ.get('RHVOICE','/usr/local')
OUT=RAIZ+'/voz/';SR=24000
ENV=dict(os.environ,LD_LIBRARY_PATH=RH+'/lib',SEMO_ACENTO='4.5,5,1.7,2.5,0.8')
T=json.loads(subprocess.check_output(['node','-e',re.search(r'const TEXTOS=\{.*?\]\]\};',open(RAIZ+'/index.html',encoding='utf8').read(),re.S)[0]+';console.log(JSON.stringify(TEXTOS))']))
TOM={'patro':90,'frato':96,'amiko':102,'infano':112}
def diz(t,tom=100):
    subprocess.run([RH+'/bin/RHVoice-test','-p','spomenka','-q','max','-r','90',*(['-t',str(tom)] if tom!=100 else []),'-o','/tmp/x.wav'],input=t.encode(),env=ENV,check=True)
    r=subprocess.run(['ffmpeg','-v','error','-i','/tmp/x.wav','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    x=np.frombuffer(r,np.float32).copy();e=np.convolve(abs(x),np.ones(240)/240,'same');k=np.where(e>.004)[0]
    a,b=max(0,k[0]-int(.03*SR)),min(len(x),k[-1]+int(.08*SR));x=x[a:b];n=int(.02*SR);x[-n:]*=np.linspace(1,0,n);x[:200]*=np.linspace(0,1,200);return x
def nivel(x):
    x=x*(10**(-20.5/20)/np.sqrt((x**2).mean()));p=abs(x).max();L=10**(-2.5/20)
    if p>L:# limita só os picos, sem distorcer
        g=np.minimum(1,L/np.maximum(abs(x),1e-9));w=241;g=np.array([g[max(0,i-120):i+121].min() for i in range(0,len(g),24)]);g=np.interp(np.arange(len(x)),np.arange(0,len(x),24)[:len(g)],g);g=np.convolve(np.pad(g,120,'edge'),np.ones(w)/w,'valid')[:len(x)];x=np.clip(x*g,-L,L)
    return x
X=lambda r:re.sub('[ĉĝĥĵŝŭ]',lambda m:'cghjsu'['ĉĝĥĵŝŭ'.index(m[0])]+'x',r)
if __name__=='__main__':
    tot=0
    for r,L in T.items():
        for i,(tipo,s,*_) in enumerate(L):
            s=re.sub('[{}“”]','',s);P=[]
            for k,l in enumerate(s.split('|')):
                tom=100
                if tipo=='d':q,l=l.split(': ',1);tom=TOM[q]
                if k:P.append(np.zeros(int((.42 if tipo=='d' else .3)*SR),np.float32))
                P.append(nivel(diz(l,tom)) if tipo=='d' else diz(l))
            x=nivel(np.concatenate(P)) if tipo!='d' else np.concatenate(P);x=np.concatenate([x,np.zeros(int(.05*SR),np.float32)])
            f=OUT+'g_'+X(r)+f't{i}.mp3'
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-b:a','48k','-map_metadata','-1','-write_xing','0',f],input=x.astype(np.float32).tobytes(),check=True)
            tot+=len(x)/SR
    print('segundos',round(tot))
