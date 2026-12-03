import re,json,sys
NAT={'POL':'Polska','POR':'Portugalia','ENG':'Anglia','FRA':'Francja','UKR':'Ukraina','CZE':'Czechy','GER':'Niemcy','AZE':'Azerbejdżan','AUT':'Austria','ITA':'Włochy','TUR':'Turcja','USA':'USA','KSA':'Arabia Saudyjska','DEN':'Dania','ESP':'Hiszpania','NED':'Holandia','QAT':'Katar','CYP':'Cypr','SUI':'Szwajcaria','SVK':'Słowacja','NOR':'Norwegia','BEL':'Belgia','SCO':'Szkocja','GRE':'Grecja','SWE':'Szwecja','CRO':'Chorwacja','HUN':'Węgry','ROU':'Rumunia','BUL':'Bułgaria','SRB':'Serbia','ISR':'Izrael','RUS':'Rosja','UAE':'ZEA','KOR':'Korea Płd.','JPN':'Japonia','MLS':'USA','SVN':'Słowenia','ALB':'Albania','KAZ':'Kazachstan','WAL':'Walia'}
out=[]
for kat,plik in [('A','A.wiki'),('U21','u21.wiki'),('U20','Poland_national_under-20_football_team.wiki'),('U17','Poland_national_under-17_football_team.wiki')]:
  t=open(plik,encoding='utf-8').read()
  for m in re.finditer(r'\{\{nat fs (g|r) player\|(.*?)\}\}\s*$',t,flags=re.M):
    body=m.group(2)
    pos=re.search(r'pos=(\w+)',body).group(1)
    nm=re.search(r'name=([^|]*(?:\|[^|\]]*\]\])?)',body).group(1)
    nm=re.sub(r"''",'',nm); nm=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',nm).strip()
    d=re.search(r'birth date and age\|(\d+)\|(\d+)\|(\d+)',body)
    y=re.search(r'birth year and age\|(\d+)',body)
    dob=f'{int(d.group(3)):02d}.{int(d.group(2)):02d}.{d.group(1)}' if d else (f'??.??.{y.group(1)}' if y else '')
    caps=re.search(r'caps=(\d*)',body); goals=re.search(r'goals=(\d*)',body)
    club=re.search(r'club=(\[\[[^\]]*\]\]|[^|}]*)',body).group(1)
    club=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',club).strip()
    cn=re.search(r'clubnat=(\w+)',body)
    kraj=NAT.get(cn.group(1),cn.group(1)) if cn else ''
    p={'GK':'BR','DF':'OBR','MF':'POM','FW':'NAP'}[pos]
    out.append([kat,m.group(1),nm,dob,p,club,kraj,int(caps.group(1) or 0) if caps else 0,int(goals.group(1) or 0) if goals else 0])
json.dump(out,open('kadrowicze.json','w'),ensure_ascii=False)
for o in out: print(o)
