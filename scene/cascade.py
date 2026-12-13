# The waterfall of Mes loisirs, after Alexy's: blender -b --factory-startup -P cascade.py -- <season> <w> <h> <samples>
# writes cascade-<season>.png and its mask (blue: .35 land, .50 falling water, .65 pool and stream, 1 sky)
import sys, os
here=os.path.dirname(os.path.abspath(__file__)); season,W,H,S=sys.argv[sys.argv.index('--')+1:][:4]; W=int(W);H=int(H);S=int(S)
src=open(here+'/scene.py').read(); cut=lambda a,b: src[src.index(a):src.index(b)]
argv=sys.argv; sys.argv=['','--','matin',str(W),str(H),str(S)]
exec(src[:src.index('# ---------- shots')])
W=int(W);H=int(H); shot='cascade'; night=False
snowy=season in ('winter','night'); rng=np.random.default_rng(3)
cam=np.array([0.,-17.,5.6]); look=np.array([1.5,40.,10.6]); P=dict(lens=25)
# ---------- the place
FALL=(6.2,12.4); fx=sum(FALL)/2
def face(x):
    """y of the cliffs' foot; they draw back around the fall"""
    x=np.asarray(x,float); return 33+5*(fbm(x/17,x*0+2,3,4)-.5)*2+12*np.exp(-((x-fx)/5.2)**4)-.012*np.maximum(np.abs(x-fx)-12,0)**1.6
def crest(x): x=np.asarray(x,float); return 20.5+3.5*(fbm(x/13,x*0+7,3,8)-.5)*2+.05*np.abs(x-fx)-3.2*np.exp(-((x-fx)/5.5)**2)
def stream(y): return fx+3.4*np.sin((y-30)*.085)-.22*(30-y)*(y<30)
def ground(x,y):
    w=2.6+6.5*np.exp(-((y-31)/7.5)**2)+.05*np.maximum(18-y,0); d=np.abs(x-stream(y))/w
    return .9*(fbm(x/7,y/7,3,5)-.3)+.55-2.1*np.exp(-d**2.4)+.010*np.maximum(-x-6,0)**1.7+.012*np.maximum(x-17,0)**1.7
def height(x,y):
    x=np.asarray(x,float);y=np.asarray(y,float); return np.where(y>face(x)+2.5,crest(x)+.10*(y-face(x))+1.2*(fbm(x/9,y/9,3,12)-.5),ground(x,y))
C={k:srgb(v) for k,v in dict(
 winter=dict(g0='#c9d6e6',g1='#f4f8ff',rock0='#6d4636',rock1='#a9694a',rock2='#4a4566',rock3='#7a6f92',ledge='#f2f6ff',pine0='#14302c',pine1='#c9dbe6',leaf0='#8fa5bd',leaf1='#ffffff',vine0='#a9c4dd',vine1='#ffffff'),
 autumn=dict(g0='#6b5a22',g1='#b8913a',rock0='#6a3c28',rock1='#b5683c',rock2='#4b3f58',rock3='#80688a',ledge='#9a8a34',pine0='#16301f',pine1='#56703a',leaf0='#a8380f',leaf1='#ffae33',vine0='#7a3a14',vine1='#d98a2c'),
 summer=dict(g0='#3d6a22',g1='#9fbf45',rock0='#6f4630',rock1='#b87a50',rock2='#4a4860',rock3='#857a98',ledge='#6f9a35',pine0='#123222',pine1='#4f7f3a',leaf0='#1f5220',leaf1='#9ccb45',vine0='#215a22',vine1='#8cc04a'),
 spring=dict(g0='#477528',g1='#a9cb58',rock0='#71483a',rock1='#b87c5c',rock2='#504a68',rock3='#8b7fa2',ledge='#7fa83f',pine0='#15382a',pine1='#5c8a48',leaf0='#d0668f',leaf1='#ffd3e4',vine0='#2d6628',vine1='#a6d060'))[season if season!='night' else 'winter'].items()}
# ground and plateau
xs=np.linspace(-70,80,520); ys=np.r_[np.linspace(-16,30,240),np.linspace(30.4,75,180)]; X,Y=np.meshgrid(xs,ys); lim=face(X)
Zg=ground(X,Y); col=mixc(C['g0'],C['g1'],fbm(X/4,Y/4,4,31)); wet=ss(.05,-.35,Zg); col=mixc(col,srgb('#5d5348'),wet*.8)
def grid(name,X,Y,Z,col,keep=None):
    ny,nx=X.shape; i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel(); f=np.c_[i,i+1,i+nx+1,i+nx]
    if keep is not None: k=keep.ravel(); f=f[k[f].all(1)]
    mesh(name,np.c_[X.ravel(),Y.ravel(),Z.ravel()],f,col.reshape(-1,3),M,True)
M=material('matte'); ML=material('leaf',.35); MP=material('petal',.45)
grid('ground',X,Y,Zg,col,Y<lim+6)
ys2=np.linspace(34,140,200); X2,Y2=np.meshgrid(xs,ys2); Z2=crest(X2)+.10*(Y2-face(X2))+1.2*(fbm(X2/9,Y2/9,3,12)-.5); grid('plateau',X2,Y2,Z2,mixc(C['g0'],C['g1'],fbm(X2/5,Y2/5,3,3)),Y2>face(X2)+1.2)
# hills far behind
a=np.linspace(-420,420,300); r=np.linspace(0,1,40); A,R_=np.meshgrid(a,r); Zh=20+46*fbm(A/110,R_*2,4,17)*(1-np.abs(R_*2-1)**2); grid('hills',A,210+R_*160,Zh,mixc(C['pine0'],C['g0'],.45+.5*fbm(A/40,R_*5,3,2)))
# ---------- the cliffs: beds of rock, each with its ledge
s=np.linspace(-70,80,1300); t=np.linspace(0,1,230); SX,TT=np.meshgrid(s,t); top=crest(SX); Zc=-1.5+TT*(top+1.6)
bed=Zc/2.6+2.2*fbm(SX/19,SX*0+3,3,40)+.55*fbm(SX/4,Zc/4,3,41); fr=bed%1; step=ss(.72,.98,fr)
cr=np.abs(2*fbm(SX/2.6,Zc/7,4,43)-1); out=(np.floor(bed)+step)*.50+2.0*(1-cr)**4+3.0*(fbm(SX/7,Zc/14,4,44)-.5)*2+.9*(fbm(SX/1.3,Zc/1.5,4,45)-.5)
Yc=face(SX)-1.4+out; side=ss(fx-3,fx+3,SX); tone=np.clip(fbm(SX/5,Zc/1.5,4,47)*1.25-.12+.25*(fr-.5),0,1)
rock=mixc(mixc(C['rock0'],C['rock1'],tone),mixc(C['rock2'],C['rock3'],tone),side); rock=rock*(1-.60*ss(.55,.9,1-cr))[...,None]*(.78+.44*fbm(SX/.9,Zc/.7,3,50))[...,None]
led=ss(.74,.90,fr+.16*(fbm(SX/.8,Zc/.6,3,49)-.5))*ss(.50,.62,fbm(SX/3.2,np.floor(bed)*3.1,3,48)); rock=mixc(rock,C['ledge'],led*(.95 if snowy else .8)); rock=mixc(rock,C['ledge'],ss(.965,.99,TT))
grid('cliff',SX,Yc,Zc,rock)
# ---------- water
wat=bpy.data.materials.new('water'); wat.use_nodes=True; nt=wat.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*srgb({'winter':'#3d6a94','night':'#12305a','autumn':'#2f5f78','summer':'#2b7a94','spring':'#3a86a0'}[season]),1); b.inputs['Roughness'].default_value=.10
n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.5,1.6,1); tc=nt.nodes.new('ShaderNodeTexCoord'); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.30; bp.inputs['Distance'].default_value=.25
nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
POOL=-.12; me=bpy.data.meshes.new('pool'); me.from_pydata([(-30,-18,POOL),(60,-18,POOL),(60,52,POOL),(-30,52,POOL)],[],[(0,1,2,3)]); o=bpy.data.objects.new('pool',me); sc.collection.objects.link(o); me.materials.append(wat)
MF=material('fall',.3)
for layer in range(3):
    s_=np.linspace(0,1,150); t_=np.linspace(0,1,170); A,T=np.meshgrid(s_,t_); w=(FALL[1]-FALL[0])*(.80+.34*T**.7-.12*layer); x=fx+(A-.5)*w*(1+.10*T)+.16*np.sin(T*9+layer)*(A-.5)
    zt=crest(np.array([fx]))[0]+.1; q_=np.clip((T-.10)/.90,0,1); z=zt-(zt+.4)*q_**1.2+.9*(A-.5)**2*4*(T<.12)+.35*fbm(A*7,T*3,2,59); yy=face(np.array([fx]))[0]-1.2-.5*layer-2.8*np.sqrt(q_)+7*np.clip(.12-T,0,1)/.12+.6*fbm(A*9+layer*7,T*2,3,60+layer)
    v=fbm(A*26+layer*5,T*1.6,4,62+layer); keep=(fbm(A*13+layer*3,T*1.1+.4*layer,3,66+layer)>(.0 if layer==0 else .47))
    grid('fall',x,yy,z,mixc(srgb({'night':'#5f86b8'}.get(season,'#8fb6cf')),srgb('#ffffff'),ss(.28,.66,v)),keep); bpy.data.objects[-1].data.materials.clear(); bpy.data.objects[-1].data.materials.append(MF)
falls=[o for o in sc.objects if o.name.startswith('fall')]
# ---------- plants
exec(cut('# ---------- plants','# left cypresses'))
def pine(x,y,hh):
    z=float(height(x,y)); d=math.hypot(x-cam[0],y-cam[1]); size=max(.10,d*.0052); m=7
    for j in range(m):
        f=j/m; rad=hh*.23*(1-f)**.85+.12; foliage(np.array([x,y,z+hh*(.14+.84*f)]),np.array([rad,rad,hh*.085]),int(520 if d<60 else 230),size,C['pine0'],C['pine1'],-.5)
    trunk(x,y,z,hh*.3,hh*.02)
for k in range(120):
    x=rng.uniform(-58,66); y=float(face(x))+rng.uniform(2.8,20)
    if abs(x-fx)<4.6 and y<60: continue
    pine(x,y,rng.uniform(4,8.5))
for x,y,hh in ((24.5,20,10),(28,15,12.5),(31,22,9),(-27,24,10.5),(-31,19,12)): pine(x,y,hh)
# the tree and the bench, on the left bank
TX,TY=-7.6,8.5; tz=float(ground(TX,TY)); bark=srgb('#4a3426')
def bough(a,b,r0,r1):
    a=np.array(a,float);b=np.array(b,float); d=Vector(b-a); q=np.array(d.to_track_quat('Z','Y').to_matrix()); u=np.linspace(0,2*np.pi,8)[:-1]; ci=np.c_[np.cos(u),np.sin(u),0*u]; V=np.r_[a+(ci*r0)@q.T,b+(ci*r1)@q.T]; i=np.arange(7); mesh('bough',V,np.c_[i,(i+1)%7,(i+1)%7+7,i+7],np.tile(bark,(14,1)),M,True)
bough((TX,TY,tz-.3),(TX+.25,TY,tz+2.6),.34,.24); 
for dx,dy,dz,r in ((-2.3,.2,5.0,.11),(-.9,-.4,6.1,.11),(1.2,.5,6.0,.12),(2.6,-.2,4.9,.11),(.3,.9,6.8,.10)): bough((TX+.25,TY,tz+2.4),(TX+dx,TY+dy,tz+dz),.2,r)
thick={'winter':.45,'night':.45}.get(season,1)
for cx,cy,cz,r in ((-2.6,.2,5.2,1.7),(-1,-.5,6.3,1.9),(1.3,.5,6.2,1.9),(2.9,-.2,5.0,1.65),(.3,.9,7.2,1.7),(.2,-.8,5.2,1.6)): foliage(np.array([TX+cx,TY+cy,tz+cz]),np.array([r,r,r*.8]),int(2600*thick),.17,C['leaf0'],C['leaf1'])
bx,by=-3.2,6.2; bz=float(ground(bx,by)); wood=srgb('#8a5a34')
def box(x0,x1,y0,y1,z0,z1,col):
    v=np.array([(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)],float); mesh('box',v,np.array([(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6),(4,5,7,6),(0,2,3,1)]),np.tile(col,(8,1)),M)
for k in range(3): box(bx-1.05,bx+1.05,by-.28+k*.2,by-.12+k*.2,bz+.50,bz+.56,wood if not snowy else srgb('#e8eef8'))
for k in range(2): box(bx-1.05,bx+1.05,by-.38,by-.33,bz+.74+k*.2,bz+.88+k*.2,wood)
for sx in (-.85,.85): box(bx+sx-.05,bx+sx+.05,by-.36,by+.28,bz-.3,bz+.52,srgb('#33302e')); box(bx+sx-.05,bx+sx+.05,by-.40,by-.34,bz+.4,bz+1.1,srgb('#33302e'))
# bushes, ivy or ice on the rock
for k in range(60):
    x=rng.uniform(-46,52); 
    if abs(x-fx)<6.5: continue
    y=float(face(x))-rng.uniform(1.5,5); foliage(np.array([x,y,float(ground(x,y))+.4]),np.array([1,1,.75])*rng.uniform(.7,1.7),500,.22,mixc(C['pine0'],C['vine0'],.5),C['vine1'])
for k in range(85):
    x=rng.uniform(-50,56); L=rng.uniform(2,8)
    if abs(x-fx)<4.4: continue
    z1=float(crest(x)); y=float(face(x))+.8+(z1/2.15)*.42-1.4; foliage(np.array([x,y-.6,z1-L*.45]),np.array([.35+.04*L,.4,L*.55]),int(90*L),.20 if not snowy else .13,C['vine0'],C['vine1'],2 if not snowy else 4)
quads(np.concatenate(LC),np.concatenate(LU),np.concatenate(LV),np.concatenate(LK),ML,'leaves',.3)
# boulders along the water
for k in range(70):
    y=rng.uniform(2,33); x=float(stream(y))+rng.choice([-1,1])*(2.4+5*np.exp(-((y-31)/7.5)**2)+rng.uniform(0,1.6)); r=rng.uniform(.3,1.15)
    u,v=np.meshgrid(np.linspace(0,2*np.pi,25),np.linspace(0,np.pi,15)); d=np.stack([np.cos(u)*np.sin(v),np.sin(u)*np.sin(v),np.cos(v)],-1).reshape(-1,3); q=d*(r*(.75+.6*fbm(d[:,0]*1.7+k,d[:,2]*1.7+d[:,1],3,70)))[:,None]*np.array([1.2,1,.75])
    cc=mixc(srgb('#4d4a4c'),srgb('#8f8a86'),fbm(d[:,0]*3+k,d[:,2]*3,3,72)); cc=mixc(cc,C['ledge'],ss(.45,.75,d[:,2])*(.95 if snowy else .45)); i=np.arange(14*25).reshape(14,25)[:,:-1].ravel(); mesh('rock',q+np.array([x,y,float(ground(x,y))+.1]),np.c_[i,i+25,i+26,i+1],cc,M,True)
low=False
exec(cut('# ---------- meadow','g0,g1=srgb'))
exec(cut('# ---------- flowers',"if comp=='tournesols':"))
_h=height
if not snowy: meadow(90000,2,46,.34,1.1,C['g0'],C['g1'],'grass'); 
if season in ('spring','summer'): flowers(420,4,34,.07,.34,'daisy','dai',clump=.5,seed=3); flowers(300,4,34,.075,.36,'poppy' if season=='summer' else 'yellow','pop',clump=.5,seed=1); flowers(240,4,30,.065,.34,'corn','cor',clump=.5,seed=2)
if season=='autumn':   # fallen leaves
    n=2600; a=rng.uniform(0,6.28,n); r=7*np.sqrt(rng.random(n)); x=TX+r*np.cos(a); y=TY+r*.8*np.sin(a); z=ground(x,y)+.05; p=np.c_[x,y,z]; u=unit(rng.normal(size=(n,3))*np.array([1,1,.25]))*.11; v=unit(np.cross(u,rng.normal(size=(n,3))))*.11; quads(p,u,v,mixc(C['leaf0'],C['leaf1'],rng.random(n)),ML,'fallen')
# ---------- light, camera
L={'winter':dict(sun=(-.45,-.75,.62),c=(1,.93,.86),e=2.0,w=(.50,.64,.95),we=.85),'night':dict(sun=(-.45,-.7,.6),c=(.6,.75,1),e=.62,w=(.14,.22,.46),we=.8),'autumn':dict(sun=(-.75,-.45,.42),c=(1,.72,.45),e=3.8,w=(.62,.62,.85),we=.6),'summer':dict(sun=(-.4,-.6,.85),c=(1,.94,.80),e=4.0,w=(.50,.70,1.),we=.8),'spring':dict(sun=(-.5,-.65,.7),c=(1,.92,.84),e=3.6,w=(.66,.72,1.),we=.8)}[season]
sd=bpy.data.lights.new('s','SUN'); so=bpy.data.objects.new('s',sd); sc.collection.objects.link(so); so.rotation_euler=Vector(L['sun']).to_track_quat('Z','Y').to_euler(); sd.energy=L['e']; sd.color=L['c']; sd.angle=.03
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=(*L['w'],1); bg.inputs[1].default_value=L['we']
for i_,o in enumerate(sc.objects): o.pass_index=1 if o.name.startswith('fall') and not o.name.startswith('fallen') else 2 if o.name=='pool' else 0
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; co.location=cam; cd.lens=P['lens']; cd.clip_end=3000; co.rotation_euler=Vector(look-cam).to_track_quat('-Z','Y').to_euler()
rd=sc.render; rd.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for dv in pr.devices: dv.use=dv.type=='METAL'
sc.cycles.device='GPU'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; rd.resolution_x=W; rd.resolution_y=H; rd.film_transparent=True; vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_object_index=True
sc.view_settings.view_transform='Raw'; rd.image_settings.media_type='MULTI_LAYER_IMAGE'; rd.image_settings.file_format='OPEN_EXR_MULTILAYER'; rd.image_settings.color_depth='32'; rd.filepath=f'cascade-{season}.exr'; rd.use_file_extension=False; bpy.ops.render.render(write_still=True)
# ---------- sky, haze, colour
import OpenImageIO as oiio
i=oiio.ImageInput.open(f'cascade-{season}.exr'); parts=[];ch=[];k=0
while i.seek_subimage(k,0):
    sp=i.spec(); parts.append(np.array(i.read_image(k,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,-1)); ch+=list(sp.channelnames); k+=1
a=np.concatenate(parts,-1); fi=lambda *q: next(j for j,c in enumerate(ch) if any(c.endswith(x) for x in q)); print(ch)
rgb=a[...,[fi('Combined.R'),fi('Combined.G'),fi('Combined.B')]]; al=np.clip(a[...,fi('Combined.A')],0,1)[...,None]; z=a[...,fi('Depth.Z','Depth.V','Depth.X')]; idx=np.round(a[...,fi('Index.X','IndexOB.X','Index.V','Object Index.X')]); rgb=rgb/np.maximum(al,1e-3); land=al[...,0]>.5
hexl=lambda h: np.array([(int(h[q:q+2],16)/255)**2.2 for q in (1,3,5)]); yy_,xx_=np.mgrid[0:H,0:W]; u=xx_/W*W/H; v=yy_/H
def ramp(t,st): return np.stack([np.interp(t,[q[0] for q in st],[hexl(q[1])[c] for q in st]) for c in range(3)],-1)
T=dict(winter=([(0,'#3d4f78'),(.35,'#7f92b5'),(.55,'#d5dbe8')],'#aebfdb',95,1.0),night=([(0,'#070b22'),(.3,'#12204a'),(.55,'#2c4f78')],'#1c3558',95,1.1),autumn=([(0,'#5c6f9c'),(.3,'#c79a86'),(.55,'#f3c27e')],'#d8a27c',120,1.0),summer=([(0,'#2f6fb4'),(.35,'#79b2dd'),(.55,'#d6ecf2')],'#a9cbe0',140,1.0),spring=([(0,'#6f8fd0'),(.3,'#b9b7e2'),(.55,'#fbd9dd')],'#cfc4df',130,1.0))[season]
sky=ramp(v,T[0]); cl=fbm(u*2.4+3,v*6.5,5,81); sky=mixc(sky,hexl({'night':'#1f3566','autumn':'#ffd9a0','winter':'#eef2fa'}.get(season,'#ffffff')),ss(.50,.74,cl)*(.8 if season!='night' else .4))
if season=='night':
    rs=np.random.default_rng(4)
    for q in range(90): px,py=rs.uniform(0,W/H),rs.uniform(0,.5); r=rs.uniform(.0010,.0024); g=np.hypot(u-px,v-py); sky+=hexl('#fff3cf')*(ss(r,r*.5,g)+np.exp(-g/r/1.2)*.18)[...,None]
tt=(1-np.exp(-np.maximum(np.where(land,z,0)-42,0)/T[2]))*.85; img=mixc(rgb*T[3],hexl(T[1]),tt)*al+sky*(1-al)
# the water gives back what stands over it, broken in level streaks; spray at the foot of the fall
F=unit(look-cam); Rt=unit(np.cross(F,[0,0,1.])); Up=np.cross(Rt,F); tw=18/P['lens']; pr_=np.array([fx,float(face(fx))-5.5,.8])-cam; dd=pr_@F; pu=(pr_@Rt/dd/tw+1)/2*W/H; pv=(1-pr_@Up/dd/(tw*H/W))/2
v0=pv+.004; wb=fbm(u*16,v*150,3,200)-.5; row=np.clip(((v0-(v-v0)*1.55+wb*.035)*H).astype(int),0,H-1); col_=np.clip((xx_+wb*W*.016).astype(int),0,W-1); rf=img[row,col_]; deep=hexl({'winter':'#3d6a94','night':'#12305a','autumn':'#2f5f78','summer':'#1f7f94','spring':'#3a8fa8'}[season])
rf=mixc(rf,deep,.34)*.92; rf=mixc(rf,hexl('#ffffff'),ss(.62,.78,fbm(u*30,v*210,2,211))*.35*(1 if season!='night' else .4)); img=np.where(((idx==2)&land)[...,None],rf,img)
img=mixc(img,hexl('#eaf3fa') if season!='night' else hexl('#7f9cc4'),.75*np.exp(-((u-pu)/.13)**2-((v-pv)/.055)**2)*(.6+.8*fbm(u*9,v*12,3,90)).clip(0,1))
l=img@np.array([.2126,.7152,.0722]); img=np.maximum(l[...,None]+(img-l[...,None])*1.12,0); img=np.where(img<.7,img,.7+.3*np.tanh((img-.7)/.3)); img=np.clip(img,0,1)**(1/2.2)
def save(p,d): d=(np.clip(d,0,1)*255+.5).astype(np.uint8); o=oiio.ImageOutput.create(p); o.open(p,oiio.ImageSpec(W,H,3,'uint8')); o.write_image(np.ascontiguousarray(d)); o.close()
save(f'cascade-{season}.png',img); wind=np.where(land&(idx==0),ss(26,4,z),0)*.6; save(f'cascade-{season}-mask.png',np.stack([0*z,wind,np.where(land,np.where(idx==1,.50,np.where(idx==2,.65,.35)),1)],-1))
