"""The virus bomb of Dò Mìn (game-20): one drawing for the game, the icon and the cover (user 2026-12-26: the first bug was ugly).
Unit box -0.5..0.5, y DOWN. Ops: ('c', colour, x, y, r) circle, ('p', colour, points) polygon, ('l', colour, width, points) round line.
gen.py imports it. `python3 virus.py` prints the tables BUGS for app/assets/games/game-20/scripts/Art.ts (y turned UP).
"""
import math


def arc(x,y,rx,ry,a0,a1,n=16): return [v for i in range(n+1) for a in [math.radians(a0+(a1-a0)*i/n)] for v in (x+math.cos(a)*rx,y+math.sin(a)*ry)]
def qu(x0,y0,cx,cy,x,y,n=8): return [v for i in range(n+1) for t in [i/n] for v in ((1-t)**2*x0+2*(1-t)*t*cx+t*t*x,(1-t)**2*y0+2*(1-t)*t*cy+t*t*y)]
def crescent(x,y,r,a0,a1,dx,dy,k):  # shade along the rim
    o=arc(x,y,r,r,a0,a1); i=arc(x+dx,y+dy,r*k,r*k,a1,a0); return o+i
def star(x,y,r,n=8,q=.45,rot=0): return [v for i in range(n*2) for a in [rot+math.pi*i/n] for R in [r if i%2==0 else r*q] for v in (x+math.cos(a)*R,y+math.sin(a)*R)]
def bomb(body,dark,light,ink,knobs=True):
    o=[];cx,cy,r=0,.06,.275
    if knobs:
        for a in (-160,-205,-245,65,25,-20):
            c,s=math.cos(math.radians(a)),math.sin(math.radians(a))
            o+=[('l',ink,.1,[cx+c*r,cy+s*r,cx+c*.375,cy+s*.375]),('c',ink,cx+c*.385,cy+s*.385,.075)]
        for a in (-160,-205,-245,65,25,-20):
            c,s=math.cos(math.radians(a)),math.sin(math.radians(a))
            o+=[('l',dark,.05,[cx+c*r*.9,cy+s*r*.9,cx+c*.375,cy+s*.375]),('c',body,cx+c*.385,cy+s*.385,.048)]
    f=qu(0,-.27,.03,-.42,.17,-.36)
    o+=[('l',ink,.085,f),('c',ink,cx,cy,r+.035),('p',ink,[-.125,-.17,-.125,-.3,.125,-.3,.125,-.17])]
    o+=[('l','#E8C98F',.04,f),('p','#8A95A8',[-.092,-.16,-.092,-.268,.092,-.268,.092,-.16]),('p','#C4CDDB',[-.092,-.225,-.092,-.268,.092,-.268,.092,-.225])]
    o+=[('c',body,cx,cy,r),('p',dark,crescent(cx,cy,r,-25,155,-.05,-.06,.98)),('p',light,arc(cx-.02,cy-.02,.215,.215,-165,-115,8)+arc(cx-.02,cy-.02,.155,.155,-115,-165,8))]
    o+=[('p','#FF7A2F',star(.2,-.36,.125,7,.5,.2)),('p','#FFE36B',star(.2,-.36,.075,7,.55,.5)),('c','#FFFFFF',.2,-.36,.025)]
    # eyes
    for s in (-1,1):
        o+=[('p','#FFFFFF',arc(s*.105,.045,.085,.09,0,360,18)),('c',ink,s*.09,.06,.042),('c','#FFFFFF',s*.09-.014,.045,.014)]
        o+=[('p',body,[s*.215,-.115,s*.012,-.035,s*.012,.012,s*.2,-.035]),('l',ink,.036,[s*.19,-.055,s*.028,.012])]
    m=qu(-.125,.17,0,.21,.125,.17)+qu(.125,.17,.09,.29,0,.29)+qu(0,.29,-.09,.29,-.125,.17)
    o+=[('p',ink,m),('p','#FFFFFF',[-.085,.182,-.02,.19,-.052,.235]),('p','#FFFFFF',[.085,.182,.02,.19,.052,.235])]
    return o


def eye():
    ink='#1A1030';b,d,l='#B65CF0','#7E34B8','#DDA6FF';o=[]
    A=[i*45+10 for i in range(8)]
    for a in A:
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); o+=[('l',ink,.13,[c*.2,s*.2,c*.36,s*.36]),('c',ink,c*.385,s*.385,.085)]
    o+=[('c',ink,0,0,.305)]
    for i,a in enumerate(A):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); o+=[('l',d,.065,[c*.2,s*.2,c*.36,s*.36]),('c','#FF6FB0' if i%2 else '#FFB3D6',c*.385,s*.385,.055)]
    o+=[('c',b,0,0,.27),('p',d,crescent(0,0,.27,-20,160,-.05,-.055,.98)),('p',l,arc(0,0,.225,.225,-165,-120,8)+arc(0,0,.175,.175,-120,-165,8))]
    o+=[('c','#FFFFFF',0,-.02,.15),('c','#FF3D6E',.0,-.005,.088),('c',ink,0,0,.05),('c','#FFFFFF',-.03,-.045,.026)]
    o+=[('p',b,arc(0,-.02,.165,.165,-180,0)+[.165,-.05,-.165,-.05]),('l',ink,.032,[-.15,-.06,.15,-.06]),('l',ink,.036,qu(-.09,.185,0,.225,.09,.165)),('p','#FFFFFF',[.03,.195,.075,.18,.06,.225])]
    return o

VIRUS = bomb('#5FD97A', '#2F9A56', '#C9FFD0', '#0B1712')      # also on the icon and the cover
ALL = {'virus': VIRUS, 'eye': eye(), 'red': bomb('#F0483E', '#A8221F', '#FFB3A6', '#1B0D0B', False)}      # the user picked these three (2026-12-26)


def svg(ops,cx,cy,s):
    o='';f=lambda v:f'{v:.2f}'
    for q in ops:
        if q[0]=='c':o+=f'<circle cx="{f(cx+q[2]*s)}" cy="{f(cy+q[3]*s)}" r="{f(q[4]*s)}" fill="{q[1]}"/>'
        else:
            p=q[-1];d='M'+'L'.join(f(cx+p[i]*s)+' '+f(cy+p[i+1]*s) for i in range(0,len(p),2))
            o+=f'<path d="{d}Z" fill="{q[1]}"/>' if q[0]=='p' else f'<path d="{d}" fill="none" stroke="{q[1]}" stroke-width="{f(q[2]*s)}" stroke-linecap="round" stroke-linejoin="round"/>'
    return o


def table(ops):
    r = lambda v: f'{v + 0:.3f}'.rstrip('0').rstrip('.').replace('-0.', '-.').replace('0.', '.', 1) if abs(v) >= .0005 else '0'
    n = lambda p: ', '.join(r(-a if i % 2 else a) for i, a in enumerate(p))
    o = []
    for q in ops:
        o.append(f"        ['c', '{q[1]}', {r(q[4])}, [{n(q[2:4])}]]," if q[0] == 'c' else f"        ['p', '{q[1]}', 0, [{n(q[2])}]]," if q[0] == 'p' else f"        ['l', '{q[1]}', {r(q[2])}, [{n(q[3])}]],")
    return '\n'.join(o)


if __name__ == '__main__':
    print(''.join(f'    {k}: [\n{table(v)}\n    ],\n' for k, v in ALL.items()))
