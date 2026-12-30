import numpy as np
from PIL import Image
rng=np.random.default_rng(11)
def ruido(h,w,ay,ax,oct=7,p=.52):
    o=np.zeros((h,w)); a=1; s=0
    for k in range(oct):
        gy,gx=max(2,int(ay*2**k)),max(2,int(ax*2**k)); g=rng.random((gy+1,gx)); g=np.c_[g,g[:,:1]]
        y=np.linspace(0,gy,h,endpoint=False); x=np.linspace(0,gx,w,endpoint=False); yi=y.astype(int); xi=x.astype(int); fy=y-yi; fx=x-xi
        fy=(fy*fy*(3-2*fy))[:,None]; fx=(fx*fx*(3-2*fx))[None]
        v=(g[yi][:,xi]*(1-fx)+g[yi][:,xi+1]*fx)*(1-fy)+(g[yi+1][:,xi]*(1-fx)+g[yi+1][:,xi+1]*fx)*fy
        o+=a*v; s+=a; a*=p
    o/=s; return (o-o.min())/(o.max()-o.min())
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def nube(h,w,ay,ax,th,suave,env,luz,som,n):
    d=ruido(h,w,ay,ax)+.35*(ruido(h,w,ay*2.2,ax*2.2)-.5); y=np.linspace(0,1,h)[:,None]; d=d*env(y)
    a=ss(th,th+suave,d); g=np.roll(d,(26,-22),(0,1)); l=np.clip(.55+3.1*(d-g),0,1)
    c=np.array(som)[None,None]*(1-l[...,None])+np.array(luz)[None,None]*l[...,None]
    Image.fromarray(np.dstack([c,a*255]).clip(0,255).astype('uint8'),'RGBA').save(n,quality=62,alpha_quality=70,method=6)
env=lambda y: ss(0,.12,y)*(1-.75*ss(.55,1,y))
nube(620,1000,3,4,.44,.3,env,(255,255,255),(146,166,184),'cumulos.webp')
nube(420,1000,9,2.2,.5,.3,lambda y:ss(0,.2,y)*(1-ss(.7,1,y)),(255,214,170),(150,84,106),'ocaso.webp')
