# exr -> graded png (sky, haze, colour) ; python in blender: blender -b -P grade.py -- matin
import numpy as np, OpenImageIO as oiio, sys, os, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
name=sys.argv[sys.argv.index('--')+1]; shot=name.split('-')[0]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scene.py')).read().split('# ---------- noise')[1].split('LAKE=')[0]; exec(src)
i=oiio.ImageInput.open(name+'.exr'); parts=[];ch=[];k=0
while i.seek_subimage(k,0):
    sp=i.spec(); parts.append(np.array(i.read_image(k,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,-1)); ch+=list(sp.channelnames); k+=1
a=np.concatenate(parts,-1); print(ch)
mixc=lambda a,b,t: a*(1-np.asarray(t)[...,None])+b*np.asarray(t)[...,None]
f=lambda *k: next(j for j,c in enumerate(ch) if any(c.endswith(x) for x in k))
R=f('Combined.R'); rgb=a[...,[f('Combined.R'),f('Combined.G'),f('Combined.B')]]; al=np.clip(a[...,f('Combined.A')],0,1)[...,None]
z=a[...,f('Depth.Z','Depth.V','Depth.Y','Z.V','Depth.X')]; H,W=z.shape
hexl=lambda h: np.array([(int(h[k:k+2],16)/255)**2.2 for k in (1,3,5)])
rgb=rgb/np.maximum(al,1e-3)
yy,xx=np.mgrid[0:H,0:W]; u=xx/W; v0=yy/H; part=name.split('-')[1] if '-' in name else ''; view=part if part!='p' else ''; H_=W*9/16 if view else min(H,2*W); v=yy/H_; asp=W/H_; wide=part!='p'   # a view: in the units of the 16:9 picture
def ramp(t,stops):
    out=np.zeros(t.shape+(3,)); 
    for c in range(3): out[...,c]=np.interp(t,[s[0] for s in stops],[hexl(s[1])[c] for s in stops])
    return out
land=(al[...,0]>.5)
hor=np.array([np.argmax(land[:,k]) for k in range(W)]); hz=np.median(hor)/H_; print('horizon',hz)
s=v/hz
X=u*asp
if shot=='matin':
    sky=ramp(s,[(0,'#fbfaf6'),(.45,'#fdf9ee'),(.78,'#faf5e6'),(1,'#f3ecd9')]); 
    c=fbm(X*2.2+3,v*9,5,70); cl=ss(.50,.72,c)*ss(.35,.75,s); sky=mixc(sky,hexl('#ffffff'),cl*.9)
    c=fbm(X*1.5+9,v*7,5,90); sky=mixc(sky,hexl('#cfe4f0'),ss(.52,.75,c)*ss(.3,.8,s)*.45)
    haze=hexl('#9fc0e2'); dist=1500.; mx=.70; exp=1.0
if shot=='soir':
    sky=ramp(s,[(0,'#18204f'),(.22,'#3a3578'),(.46,'#93477a'),(.74,'#ec7a58'),(1,'#ffcf7c')] if view!='fin' else [(0,'#2c2a66'),(.30,'#6a4a8c'),(.62,'#cf6a6e'),(1,'#ffb45e')])
    for sd_,col,high,lo in ((70,'#ff8f6b','#7c3f82',.50),(80,'#ffc7a0','#5f5aa6',.54),(93,'#8b6fae','#2c2c70',.55)):   # high: dark, the bar's white words are read there
        c=fbm(X*1.6+sd_+v*1.2,v*8.5+.6*X,5,sd_); sky=mixc(sky,mixc(hexl(high),hexl(col),ss(.42,.85,s)),ss(lo,lo+.17,c)*.85*ss(1.05,.6,s))
    sx,sy=.665 if wide else .74,hz-.004; g=np.hypot((u-sx)*asp,(v-sy)); sky=sky+hexl('#ffcf70')*(np.exp(-g*7)*.7)[...,None]; sky=mixc(sky,hexl('#fff6d0'),ss(.046,.040,g))
    haze=hexl('#b9789a'); dist=700.; mx=.80; exp=1.0
if shot=='nuit':
    sky=ramp(s,[(0,'#070a20'),(.4,'#0c1538'),(.75,'#132f5a'),(1,'#2f667c')])
    calm=.42+.43*ss(.40,.80,u) if wide else .45   # the aurora is fainter behind the name
    for k,(y0_,amp,L,col,col2,gain) in enumerate(((.70,.20,.20,'#58e6a6','#6a50e0',.62),(.52,.26,.30,'#70e4b4','#b860d8',.50))):
        wob=X*1.1+k*3.7; base=hz*(y0_+amp*(1.6*(fbm(wob,X*0+k,3,100+k)-.5)+.45*np.sin(X*2.6+k*2.2)-.25*(u-.5)*(1 if k else -1)))
        fold=fbm(X*9+k*9+3*fbm(X*2,X*0,3,9),X*0,3,120+k); hh=base-v; rays=.25+1.1*ss(.25,.8,fbm(X*34+k*9+hh*3*fold,X*0+hh*1.5,3,130+k))*(.4+fold)
        patch=ss(.25,.75,fbm(X*1.7+k*4+1,X*0+5,3,140+k)); I=np.where(hh>0,np.exp(-hh/(L*hz*(.45+.9*fold)))*ss(0,.012,hh),np.exp(hh/.012)*.0)*rays*patch
        sky=sky+(mixc(hexl(col),hexl(col2),ss(.06,.40,hh/hz)))*(I*gain*1.25*calm)[...,None]
    rs=np.random.default_rng(4); stars=[]
    for k in range(int(95*min(1,asp))):
        px,py=rs.uniform(0,asp),rs.uniform(0,hz*.92); rr=rs.uniform(.0009,.0022)*(1 if rs.random()<.9 else 1.8); g=np.hypot(X-px,v-py); sky+=hexl('#fff3cf')*(ss(rr,rr*.5,g)*1.0+np.exp(-g/rr/1.2)*.18)[...,None]; stars.append((px/asp,py*H_/H,rr*H_/H))
    haze=hexl('#152f4c'); dist=800.; mx=.8; exp=1.2
# The end of the page: morning mist over the lake, the last light of the evening; words are read over it
if view=='fin' and shot=='matin': haze=hexl('#e4ebec'); dist=230.; mx=.60
if view=='fin' and shot=='soir': haze=hexl('#6a3f74'); dist=420.; mx=.80; exp=.46
t=(1-np.exp(-np.maximum(np.where(land,z,0)-25,0)/dist))*mx
lit=rgb*exp
lit=mixc(lit,haze,t)
cam_=np.load(name+'.npz'); pz=cam_['cam'][2]+np.where(land,z,0)*(cam_['F'][2]+(2*u-1)*cam_['tw']*cam_['R'][2]+((1-2*v0)*cam_['th']+cam_['up0'])*cam_['U'][2])
lake=(land&(np.abs(pz-cam_['lake'])<.15+z*.0015)&(z<900)).astype(float)
img=lit*al+sky*(1-al)
# the lake gives the sky back, in level streaks
far=np.argmax(lake>0,0); top_=np.median(far[far>0])/H_ if (far>0).any() else hz
wb=(fbm(X*18,v*260,3,200)-.5); row=np.clip(np.abs((hz-(v-top_)*(2.6 if shot!='soir' else 1.2)+wb*.05)*H_).astype(int),0,H-1); col_=np.clip((xx+wb*W*.012).astype(int),0,W-1); rf=sky[row,col_]
sp_=ss(.60,.74,fbm(X*70,v*420,2,210))
if shot=='matin': rf=mixc(hexl('#4f93c4'),rf,.30+.35*ss(.35,.7,fbm(X*5,v*70,3,220))); rf=mixc(rf,hexl('#ffffff'),sp_*.9*np.exp(-((u-.60)/.11)**2))
if shot=='nuit': rf=rf*.95+hexl('#10284a')*.35
if shot=='soir': rf=np.minimum(rf,hexl('#ffd79a'))*.92
img=mixc(img,rf,lake*(.82 if shot!='nuit' else .8))
# warm/cool split, soft shoulder, saturation
l=img@np.array([.2126,.7152,.0722]); sat={'matin':1.16,'soir':1.12,'nuit':1.15}[shot]; img=np.maximum(l[...,None]+(img-l[...,None])*sat,0)
img=np.where(img<.7,img,.7+.3*np.tanh((img-.7)/.3)); img=np.clip(img,0,1)**(1/2.2)
fg=((z<(14 if shot!='soir' else 9))&land).astype(float)
if shot=='soir': fg=((z<70)&land).astype(float)   # grass, flowers and the tree stand in front of the name
wind=np.where(land,ss(60,4,z),0); n=np.zeros_like(wind)
who={'matin':(.40,.975),'matin-p':(.36,.80),'nuit':(.40,.955),'nuit-p':(.34,.86)}.get(name)
if who: wind=wind*ss(.8,1.3,np.hypot((u-who[0]-.01)/(.035 if wide else .08),(v-who[1]+.05)/(.10 if wide else .075)))
def save(p,d): 
    d=(np.clip(d,0,1)*255+.5).astype(np.uint8); o=oiio.ImageOutput.create(p); o.open(p,oiio.ImageSpec(d.shape[1],d.shape[0],3,'uint8')); o.write_image(d); o.close()
save(name+'.png',img); save(name+'-mask.png',np.stack([fg,np.maximum(wind,0)*(1-lake),np.where(land,.35+.3*lake,1)],-1))
# What the page moves (nuit): red, how far the wind bends the trees, a little past their edges; green, the grass; blue, no water: the lake stays still
wp=name+'-wind.exr'
if os.path.exists(wp):
    i=oiio.ImageInput.open(wp); k=0; B=None
    while i.seek_subimage(k,0) and B is None:
        sp=i.spec(); c=[j for j,x in enumerate(sp.channelnames) if x.endswith('Combined.R')]
        if c: B=np.array(i.read_image(k,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,-1)[...,c[0]]
        k+=1
    print('bend',B.max(),(B>0).mean())
    B=B/max(B.max(),1e-6)
    for ax in (0,1):
        for d in (1,2,4): B=np.maximum(B,np.maximum(np.roll(B,d,ax),np.roll(B,-d,ax)))
    for q in range(3):
        for ax in (0,1): B=sum(np.roll(B,d,ax) for d in range(-3,4))/7
    save(name+'-wind.png',np.stack([B,np.maximum(wind,0)*(1-lake),np.where(land,.35,1)],-1))
    import json; json.dump([[round(float(x),4) for x in q] for q in stars if not land[int(q[1]*H),int(q[0]*W)]],open(name+'-stars.json','w'))
