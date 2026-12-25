# Arkusz było → jest (zwrot przełączenia) z miarą całego kadru (L, nasycenie) i liczbami wzorca Gra B (klatki tylko z artefaktu, nie w repo).
# Użycie: python3 -I scripts/mecz3d/arkusz_bylo_jest.py [KATALOG_BYŁO] (katalog „było”: zrzuty z 738cc937b w scratchpadzie; też env BYLO).
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
B=os.path.join(sys.argv[1] if len(sys.argv)>1 else os.environ.get('BYLO','/tmp/claude-0/s/149175749006/scratchpad/bylo'),'')
J=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'regresja','zrzuty_sesja4','')  # względem skryptu, nie katalogu startowego
def miary(im):
    a=np.asarray(im.convert('RGB')).astype(float)/255; lum=0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
    mx=a.max(2); mn=a.min(2); sat=np.where(mx>1e-6,(mx-mn)/np.maximum(mx,1e-6),0); return lum.mean(), sat.mean()
W=[("dzień W1","N1 0:06",0.501,0.687,B+'B_W1_gra_srodek_boiska.jpg',J+'B_W1_gra_srodek_boiska.jpg'),
   ("noc W2","N4 2:06",0.347,0.550,B+'B_W2_akcja_pod_polem_karnym_noc.jpg',J+'B_W2_akcja_pod_polem_karnym_noc.jpg'),
   ("noc W1","N4 1:52",0.456,0.582,B+'B_W1_gra_srodek_boiska_noc.jpg',J+'B_W1_gra_srodek_boiska_noc.jpg'),
   ("dzień W2 akcja","N1 0:48",0.473,0.680,B+'B_W2_akcja_pod_polem_karnym.jpg',J+'B_W2_akcja_pod_polem_karnym.jpg'),
   ("zbliżenie po golu","N1 0:54",0.426,0.562,None,J+'B_zblizenie_po_golu.jpg'),
   ("powtórka gola","N1 1:06",0.517,0.614,B+'B_powtorka_gola.jpg',J+'B_powtorka_gola.jpg')]
w,h=800,367; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
ark=Image.new('RGB',(2*w+4,len(W)*(h+2)),(0,0,0)); d=ImageDraw.Draw(ark)
for i,(op,nn,nl,ns,a,b) in enumerate(W):
  for j,p in enumerate((a,b)):
    x=j*(w+4); y=i*(h+2)
    if p:
      im=Image.open(p).convert('RGB')
      if 'powtorka' in p: im=im.crop((0,0,im.width//3,im.height//2))
      im=im.resize((w,h)); ark.paste(im,(x,y)); L,S=miary(im)
      t=("BYŁO 738cc937b · " if j==0 else "JEST · ")+op+f" · kadr L {L:.3f} nas {S:.3f} (wzorzec {nn}: {nl:.3f} / {ns:.3f})"
    else: t="BYŁO: brak ujęcia"; 
    d.rectangle((x,y,x+d.textlength(t,font=f)+12,y+24),fill=(0,0,0)); d.text((x+6,y+3),t,fill=(255,255,255),font=f)
ark.save(J+'B_zwrot2_bylo_jest.jpg',quality=68)
import os; print(os.path.getsize(J+'B_zwrot2_bylo_jest.jpg')//1024,'kB')
