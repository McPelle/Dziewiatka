# Motyw menu „Dziewiątka” — własna kompozycja (sesja 7, 23.12.2026). Hymnicznie, D-dur, 104 BPM, ~62 s.
import mido
from mido import Message, MidiFile, MidiTrack, MetaMessage
T=480; mid=MidiFile(ticks_per_beat=T); BPM=104
def tor(nazwa, kanal, program, nuty, glos=90):
    t=MidiTrack(); mid.tracks.append(t); t.append(MetaMessage('track_name',name=nazwa))
    if kanal!=9: t.append(Message('program_change',channel=kanal,program=program,time=0))
    ev=[]
    for (start,dl,n,v) in nuty: ev.append((int(start*T),'on',n,v)); ev.append((int((start+dl)*T)-1,'off',n,0))
    ev.sort(key=lambda e:(e[0],e[1]=='on')); now=0
    for (tt,k,n,v) in ev:
        t.append(Message('note_on' if k=='on' else 'note_off',channel=kanal,note=n,velocity=v,time=tt-now)); now=tt
meta=MidiTrack(); mid.tracks.append(meta); meta.append(MetaMessage('set_tempo',tempo=mido.bpm2tempo(BPM)))
# harmonia: takty po 4 ćwierćnuty; D A Bm G | D A G A | Bm G D A | G A D D
H=[[50,57,62,66],[45,52,57,61],[47,54,59,62],[43,50,55,59]]
pro=[0,1,2,3, 0,1,3,1, 2,3,0,1, 3,1,0,0]
akordy=[H[i] for i in pro]
def czesc(od, ile): return akordy[od:od+ile]
# struktura: intro 4 takty (smyczki), A 8 taktów (róg + smyczki), B 8 taktów (pełne tutti), outro 4 takty
plan=[('intro',czesc(0,4)),('A',czesc(0,8)),('B',czesc(8,8)),('outro',[H[0],H[3],H[1],H[0]])]
smy=[];bas=[];fort=[];blach=[];kotly=[];perk=[]
melA=[(0,1.5,74),(1.5,.5,76),(2,1,78),(3,1,74), (4,2,73),(6,1,76),(7,1,73), (8,1.5,71),(9.5,.5,73),(10,1,74),(11,1,78), (12,3,79),(15,1,76),
      (16,1.5,78),(17.5,.5,79),(18,1,81),(19,1,78),(20,1.5,76),(21.5,.5,74),(22,2,73),(24,1,71),(25,1,73),(26,2,74),(28,4,74)]
melB=[(0,1,81),(1,1,83),(2,2,81),(4,1,79),(5,1,78),(6,2,76),(8,1.5,78),(9.5,.5,79),(10,1,81),(11,1,86),(12,3,85),(15,1,81),
      (16,1,83),(17,1,81),(18,1,79),(19,1,78),(20,1.5,76),(21.5,.5,78),(22,2,79),(24,1,78),(25,1,76),(26,2,73),(28,4,74)]
b=0
for nazwa,ak in plan:
    for i,a in enumerate(ak):
        st=b+i*4; g=60 if nazwa=='intro' else 80 if nazwa=='A' else 100 if nazwa=='B' else 70
        for n in a: smy.append((st,4,n+12,g))
        bas.append((st,2,a[0]-12,g+10)); bas.append((st+2,2,a[0]-12,g))
        if nazwa!='intro':
            for k in range(8): fort.append((st+k*0.5,0.5,a[[1,2,3,2][k%4]]+12,g-15))
        if nazwa=='B':
            kotly.append((st,1,a[0] if a[0]>=45 else a[0]+12,95)); perk.append((st,1,36,100)); perk.append((st+2,1,38,85))
            for k in range(8): perk.append((st+k*0.5,0.5,42,60))
        if nazwa=='outro' and i==3: kotly+= [(st+k*0.125,0.125,50,60+k*4) for k in range(8)]
    if nazwa=='A': blach+= [(b+s,d,n,92) for (s,d,n) in melA]
    if nazwa=='B': blach+= [(b+s,d,n,105) for (s,d,n) in melB]+[(b+s,d,n-12,85) for (s,d,n) in melB]
    b+=len(ak)*4
tor('smyczki',0,48,smy); tor('bas',1,43,bas); tor('fortepian',2,0,fort); tor('blacha',3,60,blach); tor('kotly',4,47,kotly); tor('perkusja',9,0,perk)
mid.save(''+__import__("sys").argv[1]+'/motyw_menu.mid'); print('taktów', b//4, 'czas ~%.0f s'%(b*60/BPM))
