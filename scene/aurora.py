# blender -b -P aurora.py -- : the auroras the sections open on (src/components/Aurora.tsx), the one of grade.py's sky alone, in
# a hue each -> aurore-<section>.png and its mask, then raw.py, bake.mjs (with `fine`) and capture.js (render.sh)
import numpy as np, OpenImageIO as oiio, os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scene.py')).read().split('# ---------- noise')[1].split('LAKE=')[0]; exec(src)
hexl=lambda h: np.array([(int(h[k:k+2],16)/255)**2.2 for k in (1,3,5)])
mixc=lambda a,b,t: a*(1-np.asarray(t)[...,None])+b*np.asarray(t)[...,None]
def save(p,d):
    d=(np.clip(d,0,1)*255+.5).astype(np.uint8); o=oiio.ImageOutput.create(p); o.open(p,oiio.ImageSpec(d.shape[1],d.shape[0],3,'uint8')); o.write_image(d); o.close()
W,H=1920,960; BLACK=hexl('#0c0b0a')
# its foot, its top, the night behind it, and the number its folds come from
HUES={'outils':('#58e6a6','#3d7fe0','#0b2a3a',3),'projets':('#45c8c4','#4a5fe0','#0a2140',21),'bilan':('#5f9cf0','#8a55e0','#131a48',34),'stage':('#f08a3c','#b0447a','#2a1426',55)}
yy,xx=np.mgrid[0:H,0:W]; u=xx/W; v=yy/H; asp=W/H
for name,(foot,top,night,sd) in HUES.items():
    X=u*asp*1.1+sd*.73
    img=hexl(night)*(ss(0,.32,v)*ss(1,.45,v)*(.35+.65*ss(0,.75,u)))[...,None]
    calm=.30+.70*ss(.22,.75,u)   # fainter behind the title
    for k,(y0,amp,L,gain) in enumerate(((.62,.20,.30,.95),(.44,.22,.34,.55))):
        base=y0+amp*(1.6*(fbm(X+k*3.7,X*0+k,3,100+k+sd)-.5)+.40*np.sin(X*2.2+k*2.2))-.10*(u-.5); hh=base-v
        fold=fbm(X*7+k*9+3*fbm(X*2,X*0,3,9+sd),X*0,3,120+k+sd)
        rays=.25+1.1*ss(.25,.8,fbm(X*26+k*9+hh*3*fold,X*0+hh*1.5,3,130+k+sd))*(.4+fold)
        patch=.25+.75*ss(.25,.75,fbm(X*1.5+k*4+1,X*0+5,3,140+k+sd))
        I=np.where(hh>0,np.exp(-hh/(L*(.45+.9*fold)))*ss(0,.03,hh),0)*rays*patch*ss(0,.22,v)
        img=img+mixc(hexl(foot),hexl(top),ss(.05,.36,hh))*(I*gain*calm)[...,None]
    rs=np.random.default_rng(sd)
    for _ in range(46):
        px,py=rs.uniform(0,1),rs.uniform(.08,.62); rr=rs.uniform(.0010,.0022)
        g=np.hypot((u-px)*asp,v-py); img+=hexl('#fff3cf')*(ss(rr,rr*.5,g)+np.exp(-g/rr/1.2)*.18)[...,None]
    l=img@np.array([.2126,.7152,.0722]); img=np.maximum(l[...,None]+(img-l[...,None])*1.12,0)
    img=np.where(img<.7,img,.7+.3*np.tanh((img-.7)/.3)); img=np.clip(BLACK+img*(1-BLACK),0,1)**(1/2.2)
    save(f'aurore-{name}.png',img); save(f'aurore-{name}-mask.png',np.full((H,W,3),(0,0,.35)))   # nothing moves in it
