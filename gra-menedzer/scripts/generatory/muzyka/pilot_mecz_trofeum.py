# Dwa kolejne motywy „Dziewiątki” — własne kompozycje (sesja 7, 23.12.2026), do odsłuchu (bez wymiany w grze).
import mido
from mido import Message, MidiFile, MidiTrack, MetaMessage
def zapisz(nazwa, bpm, tory):
    T=480; mid=MidiFile(ticks_per_beat=T); meta=MidiTrack(); mid.tracks.append(meta); meta.append(MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
    for (nz,kan,prog,nuty) in tory:
        t=MidiTrack(); mid.tracks.append(t); t.append(MetaMessage('track_name',name=nz))
        if kan!=9: t.append(Message('program_change',channel=kan,program=prog,time=0))
        ev=[]
        for (st,dl,n,v) in nuty: ev.append((int(st*T),1,n,v)); ev.append((int((st+dl)*T)-1,0,n,0))
        ev.sort(); now=0
        for (tt,on,n,v) in ev: t.append(Message('note_on' if on else 'note_off',channel=kan,note=n,velocity=v,time=tt-now)); now=tt
    mid.save(__import__('sys').argv[1]+f'/{nazwa}.mid')

# 1) PRZED MECZEM — a-moll, 124 BPM, ostinato smyczków (ósemki), bas na ćwierćnutach, werbel marszowy, róg z motywem „wejścia”
H=[[45,52,57,60],[41,48,53,57],[43,50,55,59],[40,47,52,56]]  # Am F G E
prog=[0,1,2,3]*6; smy=[];bas=[];perk=[];rog=[];kotl=[];piano=[]
mot=[(0,1,69),(1,.5,72),(1.5,.5,71),(2,2,69),(4,1,72),(5,.5,74),(5.5,.5,72),(6,2,76),(8,1,77),(9,1,76),(10,1,74),(11,1,72),(12,4,71)]
for i,hi in enumerate(prog):
    h=H[hi]
    st=i*4; faza=0 if i<4 else 1 if i<12 else 2; g=[65,85,105][faza]
    for k in range(8): smy.append((st+k*.5,.5,h[[1,2,3,2][k%4]]+12,g-5+(10 if k%2==0 else 0)))
    for k in range(4): bas.append((st+k,1,h[0]-12,g))
    if faza>=1:
        for k in range(4): perk.append((st+k,.25,38,70+(25 if k%2 else 0)))
        perk.append((st,1,36,100)); perk.append((st+2,1,36,90))
        for k in range(8): perk.append((st+k*.5,.5,42,55))
    if faza==2: kotl.append((st,1,h[0],100)); [piano.append((st+k,1,n+24,70)) for k in (0,2) for n in h[1:]]
for blok in (4,12):
    for (s,d,n) in mot: rog.append((blok*4+s,d,n,95 if blok==12 else 80)); 
    for (s,d,n) in mot: rog.append((blok*4+16+s,d,n+(5 if blok==12 else 0),100 if blok==12 else 85))
end=len(prog)*4; kotl+=[(end+k*.125,.125,45,60+k*4) for k in range(8)]; smy+=[(end+1,3,n+12,100) for n in H[0]]; bas.append((end+1,3,33,110))
zapisz('motyw_przed_meczem',124,[('smyczki',0,48,smy),('bas',1,43,bas),('perkusja',9,0,perk),('rog',2,60,rog),('kotly',3,47,kotl),('fortepian',4,0,piano)])

# 2) CEREMONIA TROFEUM — Es-dur, 88 BPM, chór „aah”, blacha w hymnie, dzwony rurowe, kotły; narastanie do kulminacji
H2=[[51,58,63,67],[48,55,60,63],[44,51,56,60],[46,53,58,62]]  # Es c As B
pr2=[0,1,2,3, 0,2,3,3, 1,2,0,3, 2,3,0,0]; chor=[];blach=[];dzw=[];kotl2=[];smy2=[];bas2=[]
mel=[(0,2,75),(2,1,74),(3,1,75),(4,2,77),(6,2,79),(8,1.5,80),(9.5,.5,79),(10,1,77),(11,1,75),(12,4,74),
     (16,2,79),(18,1,80),(19,1,82),(20,2,84),(22,2,82),(24,1.5,80),(25.5,.5,79),(26,1,77),(27,1,74),(28,4,75)]
for i,a in enumerate([H2[x] for x in pr2]):
    st=i*4; g=60 if i<4 else 85 if i<8 else 108
    for n in a: chor.append((st,4,n+12,g-10)); smy2.append((st,4,n,g))
    bas2.append((st,4,a[0]-12,g))
    if i>=8: kotl2.append((st,1,a[0] if a[0]<=55 else a[0]-12,105)); kotl2.append((st+3,1,a[0] if a[0]<=55 else a[0]-12,80))
    if i%4==0: dzw.append((st,3,a[0]+24,95))
for blok,gl in ((16,95),(32,112)):
    for (s,d,n) in mel: blach.append((blok+s,d,n,gl)); blach.append((blok+s,d,n-12,gl-15))
koniec=len(pr2)*4; blach+=[(koniec,6,n+12,118) for n in H2[0]]; chor+=[(koniec,6,n+12,110) for n in H2[0]]; kotl2+=[(koniec+k*.125,.125,39,70+k*3) for k in range(12)]; dzw.append((koniec,6,75,110))
zapisz('motyw_trofeum',88,[('chor',0,52,chor),('smyczki',1,48,smy2),('bas',2,43,bas2),('blacha',3,61,blach),('dzwony',4,14,dzw),('kotly',5,47,kotl2)])
print('ok')
