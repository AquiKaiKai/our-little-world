U='/mnt/user-data/uploads/'
def veil(c): return f'<div aria-hidden="true" style="position:fixed;inset:0;z-index:99999;pointer-events:none;background:{c};animation:olw 1.1s ease forwards"></div><style>@keyframes olw{{to{{opacity:0;visibility:hidden}}}}</style>\n'
def link(style,text='Back to our worlds'): return f'<a href="../index.html#worlds" style="{style}">{text}</a>'
pill="display:inline-block;font:500 13px 'Plus Jakarta Sans',sans-serif;color:#514039;background:#FFF9F0;border:1px solid #E5D8C5;border-radius:99px;padding:6px 14px;text-decoration:none;"
def build(src,out,c,anchor,html,before=False):
    s=open(U+src,encoding='utf-8').read()
    i=s.index(anchor,s.index('<body')); i+=0 if before else len(anchor)
    s=s[:i]+'\n'+html+s[i:]
    j=s.rindex('</body>')
    player_tag='<script src="player.js"></script>'
    s=s[:j]+veil(c)+(('\n'+player_tag) if player_tag not in s else '')+s[j:]
    open('worlds/'+out,'w',encoding='utf-8').write(s)
build('12_Capsules_of_Us.html','capsules.html','#f0dfc2','<div id="fairy-lights"',link(pill+'position:absolute;top:12px;left:12px;z-index:30'),True)
a='<header class="pt-9 pb-7 sm:pt-12 sm:pb-9 border-b border-[#E5D8C5]">'
build('A_Little_Corner_of_Comfort.html','comfort.html','#e9dccb',a,link(pill+'margin-bottom:18px'))
build('Our_Little_Universe.html','universe.html','#070b1f','<header id="hud-layer"',link("position:fixed;bottom:calc(3.4rem + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:9999;white-space:nowrap;font:300 11px 'JetBrains Mono',monospace;color:#cfd6f0;opacity:.55;text-decoration:none;padding:8px 12px",'Back to our worlds'),True)
