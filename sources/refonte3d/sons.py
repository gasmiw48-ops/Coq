# LES VRAIS BRUITS DE CARTES : enregistrements de Kenney (Casino Audio et Interface Sounds, domaine public CC0, voir sons/CREDITS.md)
# python3 sons.py -> jeu/sons.bin : [longueur de l'index, 4 octets][index JSON][un seul fichier MP3]. Un clac au début du MP3 sert de repère :
# chaque navigateur ajoute un petit blanc différent en ouvrant un MP3, on s'y recale.
import subprocess, json, struct, numpy as np
from scipy.signal import butter, sosfilt
FE=44100; D='/home/claude/refonte3d/sons/'
def lire(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',D+n+'.ogg','-ac','1','-ar',str(FE),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def tranche(n,fc,force,maxi=None):  # on enlève les blancs, on adoucit l'aigu, tout au même niveau
    x=lire(n); e=np.sqrt(np.convolve(x*x,np.ones(441)/441,'same')); on=np.where(e>e.max()*.035)[0]; a=max(0,on[0]-int(.006*FE)); b=min(len(x),on[-1]+int(.05*FE)); x=x[a:b]
    if maxi: x=x[:int(maxi*FE)]
    x=sosfilt(butter(2,fc,fs=FE,output='sos'),x); x=sosfilt(butter(2,70,'highpass',fs=FE,output='sos'),x); i=min(len(x)//4,int(.004*FE)); x[:i]*=np.linspace(0,1,i); o=min(len(x)//2,int((.16 if maxi else .04)*FE)); x[-o:]*=np.linspace(1,0,o)**1.5
    r=np.sqrt(np.convolve(x*x,np.ones(882)/882,'same')).max(); x*=force/max(r,1e-6); return np.tanh(x*1.05)/1.05 if np.abs(x).max()>.9 else x
GROUPES=dict(
 glisse=[('card-slide-2',6000,.30),('card-slide-3',6000,.30),('card-slide-5',5500,.30),('card-slide-6',5000,.26),('card-slide-8',5000,.26),('card-slide-7',4300,.24)],
 pose=[('card-place-1',6500,.34),('card-place-3',5200,.32),('card-place-4',5200,.32),('card-slide-1',6500,.34)],
 pousse=[('card-shove-1',4200,.22),('card-shove-2',4200,.22),('card-shove-4',4800,.24)],
 eventail=[('card-fan-1',5600,.28),('card-fan-2',5200,.28)],
 melange=[('card-shuffle',5000,.24,2.3)],
 bois=[('piece-place-1',5000,.36),('piece-place-2',5000,.36)],
 choc=[('dice-throw-1',4000,.34),('die-throw-3',4000,.34)])
def main():
    s=[np.zeros(int(.06*FE)),np.r_[np.ones(60)*.95,-np.ones(60)*.95],np.zeros(int(.14*FE))]; t=sum(map(len,s)); I={}
    for g,l in GROUPES.items():
        for q in l: x=tranche(*q); I.setdefault(g,[]).append([round(t/FE-.06,4),round(len(x)/FE,4)]); s+=[x,np.zeros(int(.07*FE))]; t+=len(x)+int(.07*FE)
    x=np.concatenate(s).astype(np.float32); mp3=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(FE),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k','-ar','44100','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=x.tobytes(),capture_output=True).stdout
    j=json.dumps(I,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open('/home/claude/refonte3d/jeu/sons.bin','wb').write(struct.pack('<I',len(j))+j+mp3); print('sons.bin',round((len(mp3)+len(j))/1024),'Ko',round(len(x)/FE,1),'s',{k:len(v) for k,v in I.items()})
if __name__=='__main__': main()
