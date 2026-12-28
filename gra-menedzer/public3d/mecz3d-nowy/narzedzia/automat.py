import http.server,threading,functools,sys,time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8129),functools.partial(Q,directory='/home/claude/pilka'));threading.Thread(target=sv.serve_forever,daemon=True).start()
INIT="""window.__t=0;performance.now=()=>window.__t;window.requestAnimationFrame=f=>{window.__cb=f;return 1};const st=window.setTimeout.bind(window);window.__q=[];window.setTimeout=(f,ms)=>{if(!window.__bot)return st(f,ms);window.__q.push([window.__t+(ms||0),f]);return window.__q.length};"""
BOT="""([a,b,poz,sek,seed])=>{const G=__g;Object.assign(G.U,{poziom:poz,minuty:0,kom:0});window.__bot=1;let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;G.S.rysuj=()=>{};G.graj(a,b);const k=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c}));let wc={},log={},ost='',ostT=0,maxS=0,zac='';const trzym=(c,v)=>{if(v&&!wc[c]){k('keydown',c);wc[c]=1}else if(!v&&wc[c]){k('keyup',c);wc[c]=0}};let pus=0,pc='';
for(let i=0;i<sek*60;i++){window.__t+=1000/60;for(let j=window.__q.length-1;j>=0;j--)if(window.__q[j][0]<=window.__t){const f=window.__q[j][1];window.__q.splice(j,1);f()}
 const M=G.M,o=document.getElementById('oki');if(!o.classList.contains('uk')){const b=o.querySelector('[data-a=pol2]');if(b){b.click();log.pol2=1}else if(M.stan==='koniec'){log.koniec=document.querySelector('#oki h2').textContent;break}}
 const c=M.ctrl,d=M.D[0].dir;if(c&&!G.pow){const at=M.pos===0,w=M.stan==='wzn'&&M.wzn.t===0;let x=0,z=0;if(M.owner===c){x=d;const dg=Math.hypot(52.5-c.c.p[0]*d,c.c.p[1]);z=Math.abs(c.c.p[1])>18?-Math.sign(c.c.p[1]):Math.sin(i/50);trzym('ShiftLeft',Math.sin(i/90)>0);if(!pc){if(dg<21){pc='KeyL';pus=i+8+r()*22;x=.2*d;z=r()<.5?1:-1}else if(r()<.018){pc=r()<.35?'KeyK':'KeyJ';pus=i+3+r()*25}if(pc)k('keydown',pc)}}else if(w&&!pc&&M.stT>.8){pc=/karny|wolny/.test(M.wzn.typ)&&M.wzn.dg<30?'KeyL':'KeyJ';pus=i+16;k('keydown',pc)}else if(!at&&!pc&&M.stan==='gra'){pc='KeyJ';pus=i+40;k('keydown',pc)}
 trzym('KeyD',x>.3);trzym('KeyA',x<-.3);trzym('KeyS',z>.3);trzym('KeyW',z<-.3);if(pc&&i>=pus){k('keyup',pc);pc=''}}
 window.__cb(window.__t);const st=M.stan+(G.pow?'P':'');if(st===ost){if(M.stan!=='gra'&&i-ostT>maxS){maxS=i-ostT;zac=st+':'+((M.wzn||{}).typ||'')}}else{log[st]=(log[st]||0)+1;ost=st;ostT=i}}
 const M=G.M;return JSON.stringify({wynik:M.D[0].gole+':'+M.D[1].gole,ja:M.D[0].st,on:M.D[1].st,log,najdl:(maxS/60).toFixed(1)+'s '+zac,min:(M.zegar/60).toFixed(0)})}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (a,z,poz,seed) in [(0,2,1,11),(2,0,2,77),(3000,3001,1,5)]:
        c=b.new_context(viewport={'width':400,'height':190});g=c.new_page();L=[];g.on('pageerror',lambda e:L.append('PE '+str(e)[:900]))
        g.route('**/fonts.g*',lambda r:r.abort());g.add_init_script(INIT);g.goto('http://127.0.0.1:8129/index.html');g.wait_for_function('window.__g',timeout=60000)
        t=time.time();print(g.evaluate(BOT,[a,z,poz,620,seed]));print('  czas',round(time.time()-t,1),L[:3]);c.close()
    b.close()
