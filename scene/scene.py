# blender -b --factory-startup -P scene.py -- <hour> <w> <h> <samples> [view] [wind]
# wind: not the picture, how far the wind bends each tree there (grade.py makes the mask of it) -> <hour>-wind.exr
# The same country in the light of an hour. Without a view, the home page's picture. fin: the end of the page, seen from
# higher, the lake and the meadow under a strip of sky. pre, ferme, champs, tournesols: elsewhere in the country. accueil:
# the home page's picture without the one who sits in the grass nor the daisy beside (a project's title is written there).
import bpy, numpy as np, sys, math
from mathutils import Vector
shot,W,H,S,view = (sys.argv[sys.argv.index('--')+1:]+[''])[:5]; W=int(W);H=int(H);S=int(S); WIND=sys.argv[-1]=='wind'
portrait = H>W
TALL=H; H=min(H,2*W)   # an upright picture is composed on its first 1:2; past that, more meadow at its foot, for what a phone's bar covers
rng=np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene

# ---------- noise
def vnoise(x,y,seed=0):
    xi=np.floor(x).astype(np.int64); yi=np.floor(y).astype(np.int64); xf=x-xi; yf=y-yi
    def h(a,b):
        n=(a*374761393+b*668265263+seed*1442695041)&0xffffffff
        n=((n^(n>>13))*1274126177)&0xffffffff
        return ((n^(n>>16))&0xffff)/65535.
    u=xf*xf*(3-2*xf); v=yf*yf*(3-2*yf)
    return (h(xi,yi)*(1-u)+h(xi+1,yi)*u)*(1-v)+(h(xi,yi+1)*(1-u)+h(xi+1,yi+1)*u)*v
def fbm(x,y,o=4,seed=0):
    s=0;a=.5;t=0
    for i in range(o): s=s+a*vnoise(x*2**i,y*2**i,seed+i); t+=a; a*=.5
    return s/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def G(x,y,cx,cy,sx,sy): return np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)

LAKE=-15.
def height(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float)
    near = 0 - .085*np.maximum(y,0) - .0016*np.maximum(y-6,0)**2 + 1.3*(fbm(x/22,y/22,3,3)-.5) + (3.6*G(x,y,-21,24,13,18) + 1.3*G(x,y,24,17,11,13) if shot!='nuit' else 2.4*G(x,y,-26,22,14,18)+1.0*G(x,y,40,17,14,13))
    d = ss(26,96,y)
    h = near*(1-d) + (LAKE-5)*d
    # the right hill with the farm
    h = h + 24.5*G(x,y,92,158,56,52) + 9*G(x,y,60,95,38,28)
    # left shoulder
    h = h + 15*G(x,y,-112,120,52,46)
    # far shore and hills
    far = ss(285,420,y + 46*(fbm(x/90,y*0,3,9)-.5) - .10*np.abs(x))
    h = h + far*(7 + 30*fbm(x/170,y/150,4,11)) + ss(480,1100,y)*70*fbm(x/420,y/330,3,21)
    return h

def mesh(name,v,f,col,mat,smooth=False):
    """v (n,3), f (m,k) ints, col (n,3) linear"""
    me=bpy.data.meshes.new(name); n,k=f.shape
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel())
    me.loops.add(n*k); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel())
    me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*k,k,dtype=np.int32))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(n,bool))
    a=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    a.data.foreach_set('color',np.c_[col,np.ones(len(v))].astype(np.float32).ravel())
    me.update(); me.validate()
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(mat); return o

def material(name,trans=0.,rough=1.,emit=0.,gloss=0.):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    c=t.nodes.new('ShaderNodeVertexColor'); c.layer_name='Col'; out=t.nodes.new('ShaderNodeOutputMaterial')
    d=t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(c.outputs[0],d.inputs[0]); last=d
    if trans:
        tr=t.nodes.new('ShaderNodeBsdfTranslucent'); t.links.new(c.outputs[0],tr.inputs[0])
        mx=t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trans
        t.links.new(d.outputs[0],mx.inputs[1]); t.links.new(tr.outputs[0],mx.inputs[2]); last=mx
    if emit:
        e=t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=emit; t.links.new(c.outputs[0],e.inputs[0]); last=e
    t.links.new(last.outputs[0],out.inputs[0]); return m
M=material('matte'); ML=material('leaf',.35); MP=material('petal',.45); 
srgb=lambda h: np.array([((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in (1,3,5)])
def mixc(a,b,t): t=np.asarray(t)[...,None]; return a*(1-t)+b*t

# ---------- shots
shots={
 'matin':dict(cam=(0,-6,4.6),look=(4,60,11.8),lens=25,sun=(38,-58),sunc=(1,.93,.80),sune=4.6,sky=(.55,.72,1.),skye=.95),
 'nuit': dict(cam=(16,-4,4.4),look=(30,80,11.5),lens=24,sun=(42,28),sunc=(.55,.72,1.),sune=.62,sky=(.10,.20,.42),skye=.5),
 'soir': dict(cam=(6,1.5,1.12),look=(26,60,14.5),lens=25,sun=(11,4),sunc=(1,.56,.26),sune=6.0,sky=(.62,.55,.85),skye=.75),
}
P=dict(shots[shot])
# Where the other views are taken from; the light stays the hour's
VIEWS={'fin':dict(cam=(0,-6,7.4),look=(4,60,14.6),lens=25) if shot!='nuit' else dict(cam=(16,-4,7.0),look=(30,80,14.1),lens=24),
 'pre':dict(cam=(-3,2,.95),look=(14,60,9.5),lens=27),'ferme':dict(cam=(49,86,5.0),look=(82,140,10.5),lens=33),
 'accueil':{},
 'champs':dict(cam=(-30,40,30),look=(-38,420,14),lens=36),'tournesols':dict(cam=(47,106,2.9),look=(-24,420,13.0),lens=27)}
if view: P.update(VIEWS[view])
comp={'':shot,'accueil':shot,'pre':'soir'}.get(view,view)   # what is planted
night=shot=='nuit'
cam=np.array(P['cam'],float); cam[2]+=float(height(cam[0],cam[1]))
look=np.array(P['look'],float)
if portrait: 
    P['lens']*= .92
    if shot=='matin': look[0]+=19; look[2]+=1
    if shot=='nuit': look[0]+=14
    if shot=='soir': look[0]+=4

# ---------- terrain
xs=np.concatenate([-np.geomspace(1500,4,170),np.linspace(-3.8,3.8,30),np.geomspace(4,1500,170)])
ys=np.concatenate([np.linspace(-12,40,130),np.geomspace(40.6,1900,300)])
X,Y=np.meshgrid(xs,ys); Z=height(X,Y)
grass=mixc(srgb('#6f8f2e'),srgb('#b9b04a'),fbm(X/14,Y/14,4,31)); 
grass=mixc(grass,srgb('#d9b24a'),.75*ss(.5,.62,fbm(X/30,Y/18,3,5)))
# fields on the far land: patches in different crops
cx=X/62+1.3*fbm(X/90,Y/90,2,41); cy=Y/58+1.3*fbm(X/90,Y/90,2,42)
idx=((np.floor(cx)*7+np.floor(cy)*13)%6).astype(int)
crops=np.array([srgb(c) for c in ('#7d9a3c','#d8b24e','#93a94a','#e2c766','#5f8038','#b7b457')])
grass=mixc(grass,crops[idx],ss(75,130,Y))
edge=np.minimum(np.minimum(cx%1,1-cx%1),np.minimum(cy%1,1-cy%1)); grass=mixc(grass,srgb('#33502a'),ss(.07,.03,edge)*ss(90,150,Y)*.8)
# sunflowers in rows below the farm
sf=ss(40,52,X)*ss(112,100,X)*ss(92,102,Y)*ss(138,128,Y); rows=.5+.5*np.sin(X*1.6+Y*.35)
grass=mixc(grass,mixc(srgb('#4c7a2a'),srgb('#f2b91c'),ss(.25,.6,rows)),sf)
sand=ss(LAKE+1.4,LAKE+.2,Z); grass=mixc(grass,srgb('#cdbb8a'),sand*.8)
ny,nx=X.shape; i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel()
mesh('terrain',np.c_[X.ravel(),Y.ravel(),Z.ravel()],np.c_[i,i+1,i+nx+1,i+nx],grass.reshape(-1,3),M,True)

# ---------- lake
w=bpy.data.materials.new('water'); w.use_nodes=True; t=w.node_tree; b=t.nodes['Principled BSDF']
b.inputs['Base Color'].default_value=(*srgb('#2d6fa8' if not night else '#0c2340'),1); b.inputs['Roughness'].default_value=.12; b.inputs['Specular IOR Level'].default_value=.9
n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.10,.55,1)
tc=t.nodes.new('ShaderNodeTexCoord'); bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.6
t.links.new(tc.outputs['Object'],mp.inputs[0]); t.links.new(mp.outputs[0],n.inputs['Vector']); t.links.new(n.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal'])
me=bpy.data.meshes.new('lake'); me.from_pydata([(-900,40,LAKE),(900,40,LAKE),(900,520,LAKE),(-900,520,LAKE)],[],[(0,1,2,3)]); o=bpy.data.objects.new('lake',me); sc.collection.objects.link(o); me.materials.append(w)

# ---------- the Pyrenees: a wall of snow peaks
def range_(y0,hmax,w0,seed,rock,snow,line):
    na,nr=1500,130; a=np.linspace(-5200,5200,na); r=np.linspace(0,1,nr); A,R=np.meshgrid(a,r); Yw=R*w0
    rid=lambda x,y,o,sd: sum((1-np.abs(2*vnoise(x*2**i+i*9,y*2**i+i*5,sd+i)-1))**1.6*.42**i for i in range(o))/sum(.42**i for i in range(o))
    env=.34+1.05*fbm(A/1500,A*0+9,3,seed+5); wx=A+260*fbm(A/500,Yw/500,3,seed+4)
    Zz=hmax*env*(.34+.80*rid(wx/880,Yw/880+3,5,seed))*np.clip(1-np.abs(R*2-1.1)**1.4,0,1) -40
    s=ss(line-70,line+110,Zz+190*(rid(A/210,Yw/210,4,seed+3)-.5)); c=mixc(rock,snow,s)
    i=np.arange((nr-1)*na).reshape(nr-1,na)[:,:-1].ravel(); mesh('range',np.c_[A.ravel(),(y0+Yw).ravel(),Zz.ravel()],np.c_[i,i+1,i+na+1,i+na],c.reshape(-1,3),M,False)
range_(4300,900 if shot!='matin' else 640,2000,50,srgb('#5b6d98'),srgb('#ffffff'),330)
range_(2600,270,900,61,srgb('#5f7a78'),srgb('#7f958c'),900)

# ---------- plants
def quads(c,u,v,col,mat,name,tip=1.):
    """leaf cards: centre c, half axes u,v ; tip<1 tapers the top"""
    n=len(c); V=np.empty((n,4,3)); V[:,0]=c-u-v; V[:,1]=c+u-v; V[:,2]=c+u*tip+v; V[:,3]=c-u*tip+v
    mesh(name,V.reshape(-1,3),np.arange(n*4).reshape(n,4),np.repeat(col,4,0),mat)
def unit(a): return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
LC=[];LU=[];LV=[];LK=[];LB=[]; ROOT=(0.,1.,1.)
def bend(z): z0,hh,dist=ROOT; return np.repeat((np.clip((z-z0)/hh,0,1)**1.4*math.sqrt(hh/dist))[:,None],3,1)   # none at the foot, most at the top; a far tree bends less
def foliage(centre,rad,n,size,c1,c2,up=0.):
    """leaves over the surface of an ellipsoid, darker low and inside"""
    d=unit(rng.normal(size=(n,3))); r=.72+.34*rng.random((n,1))**.6; bump=1+.22*(fbm(d[:,0]*3+centre[0],d[:,2]*3+d[:,1]*2+centre[1],3,77)[:,None]-.5)*2
    p=centre+d*rad*r*bump; nn=unit(d/np.asarray(rad)+.55*rng.normal(size=(n,3))*1/np.mean(rad))
    a=unit(np.cross(nn,rng.normal(size=(n,3)))+np.array([0,0,up])); bb=unit(np.cross(nn,a)); s=size*(.6+.8*rng.random((n,1)))
    k=np.clip(.45+.4*d[:,2]+.55*(r[:,0]-.85)+.28*rng.normal(size=n),0,1)
    LB.append(bend(p[:,2]));LC.append(p);LU.append(bb*s*.5);LV.append(a*s);LK.append(mixc(c1,c2,k))
def tree(x,y,hh,kind='round',n=2600):
    z=float(height(x,y)); dist=math.hypot(x-cam[0],y-cam[1]); size=max(.11,dist*.0052); n=int(n)
    global ROOT; ROOT=(z,hh,dist)
    if globals().get('view') and dist<17: return   # not in front of the lens
    if kind=='cypress':
        c1,c2=srgb('#16301f'),srgb('#5d7a35'); m=9
        for j in range(m):
            f=(j+.5)/m; rad=hh*.105*(math.sin(math.pi*min(1,(f*.86+.14)))**.75)+.05
            foliage(np.array([x+rng.normal()*.05*hh*.12,y,z+hh*(.04+f*.95)]),np.array([rad,rad,hh*.1]),n//m,size,c1,c2,2.2)
        trunk(x,y,z,hh*.15,hh*.014)
    else:
        c1,c2=(srgb('#2c4a1e'),srgb('#9fae3c')) if kind=='round' else (srgb('#5a6b4a'),srgb('#c2c79a'))
        m=8
        for j in range(m):
            a=j*2.4; q=.0 if j==0 else .27*hh
            foliage(np.array([x+q*math.cos(a),y+q*math.sin(a),z+hh*(.62+.17*math.sin(j*1.7))]),np.array([1,1,.82])*hh*(.27 if j else .34),n//m,size,c1,c2)
        trunk(x,y,z,hh*.5,hh*.03)
def trunk(x,y,z,h,r):
    a=np.linspace(0,2*np.pi,7)[:-1]; b=np.c_[x+r*np.cos(a),y+r*np.sin(a),np.full(6,z-.3)]; t_=np.c_[x+r*.6*np.cos(a),y+r*.6*np.sin(a),np.full(6,z+h)]
    i=np.arange(6); v=np.r_[b,t_]; mesh('trunk',v,np.c_[i,(i+1)%6,(i+1)%6+6,i+6],bend(v[:,2]) if WIND else np.tile(srgb('#5b4632'),(12,1)),M)

# left cypresses, close: the frame of the picture
if comp=='matin':
    for x,y,hh in ((-17.2,20,12.5),(-19.9,23,9.6),(-14.6,24.5,8.4),(-22.4,21,11)): tree(x,y,hh,'cypress',9000)
    tree(-11.6,25,3.0,'round',5000); tree(-19.2,16.5,2.8,'olive',5000)
if comp=='soir':
    tree(-9.5,30,10.5,'cypress',9000); tree(-12.3,32,8.6,'cypress',9000); tree(-7.2,33,7.4,'cypress',7000)
if comp=='nuit':
    for x,y,hh in ((-3.5,24,11.5),(-6.4,27,9.2),(-.9,28,8.0),(44,25,10.5),(47,27,8.2)): tree(x,y,hh,'cypress',9000)
# the farm's own
FX,FY=84,140
for dx,dy,hh in ((-21,-5,13),(-25.5,-2,10.5),(23,-8,14),(27.5,-6,12),(32,-4,14.5),(37,-3,11)): tree(FX+dx,FY+dy,hh,'cypress',1500)
for dx,dy,hh in ((-13,9,9),(15,10,10),(-34,-8,6),(43,2,8),(-42,-14,5)): tree(FX+dx,FY+dy,hh,'round',1500)
for k in range(26):  # olive row and bushes down the slope
    x=46+k*2.9+rng.normal(); y=96+3*math.sin(k*.7)-.12*k; tree(x,y-7,2.6+rng.random()*1.2,'olive' if k%3 else 'round',420)
for k in range(70):  # shore woods
    x=rng.uniform(-190,60); y=rng.uniform(74,90)
    if height(x,y)>LAKE+.6: tree(x,y,rng.uniform(3,7),'round',420)
for k in range(150):
    x=rng.uniform(-420,460); y=rng.uniform(300,520)
    if height(x,y)>LAKE+1: tree(x,y,rng.uniform(7,14),'round' if k%5 else 'cypress',130)
for k in range(26):
    x=rng.uniform(-150,-60); y=rng.uniform(88,150)
    if height(x,y)>LAKE+.6: tree(x,y,rng.uniform(5,9),'round',420)
LC=np.concatenate(LC);LU=np.concatenate(LU);LV=np.concatenate(LV);LK=np.concatenate(LK)
quads(LC,LU,LV,np.concatenate(LB) if WIND else LK,ML,'leaves',.3)

# ---------- meadow: blades, denser near
def meadow(n,y0,y1,hmul,wmul,c0,c1,name,lean=.35):
    u=rng.random(n); y=cam[1]+ y0*(y1/y0)**u; x=cam[0]+(y-cam[1]+1.5)*rng.uniform(-1.25,1.45,n)
    z=height(x,y); d=y-cam[1]; hh=hmul*(.5+rng.random(n))*(.7+.8*fbm(x/3,y/3,2,15)); wd=np.maximum(.006,d*.0011)*wmul
    a=rng.uniform(0,2*np.pi,n); lx=lean*hh*(.5+rng.normal(size=n)*.6); 
    c=np.c_[x,y,z]; side=np.c_[np.cos(a)*wd,np.sin(a)*wd*.4,0*a]; top=np.c_[lx,rng.normal(size=n)*.2*hh,hh]; mid=top*.55; mid[:,0]*=.6
    V=np.stack([c-side,c+side,c+mid+side*.8,c+mid-side*.8,c+top+side*.15,c+top-side*.15],1)
    i=np.arange(n)[:,None]*6; F=np.r_[i+np.array([0,1,2,3]),i+np.array([3,2,4,5])]
    k=np.clip(fbm(x/7,y/7,3,19)*1.6-.3+.22*rng.normal(size=n),0,1); col=mixc(c0,c1,k); cc=np.repeat(col,6,0)*np.tile([.42,.42,.85,.85,1.15,1.15],n)[:,None]
    mesh(name,V.reshape(-1,3),F,cc,ML); 
g0,g1=srgb('#4f7a24'),srgb('#d2bd4e')
low=comp=='soir'
meadow(150000,1.0,60,.42 if not low else .4,1.2,g0,g1,'grass')
meadow(26000,1.2,40,.62,1.0,srgb('#c9b04a'),srgb('#f0dc8c'),'hay')

# ---------- flowers
def flowers(n,y0,y1,size,stem,kind,name,xr=(-1.2,1.4),clump=.5,seed=0,big=False):
    m=n*4; u=rng.random(m); y=cam[1]+y0*(y1/y0)**u; x=cam[0]+(y-cam[1]+1)*rng.uniform(*xr,m)
    keep=fbm(x/5,y/5,3,seed+60)>clump; x=x[keep][:n]; y=y[keep][:n]; n=len(x)
    place(np.c_[x,y,height(x,y)],size*(.75+.5*rng.random(n)),stem*(.7+.6*rng.random(n)),kind,name)
def place(base,size,stem,kind,name):
    n=len(base); d=np.linalg.norm(base-cam,axis=1); size=np.maximum(size,d*.0022)
    lean=rng.normal(size=(n,2))*(.12 if n>60 else .0)*stem[:,None]; c=base+np.c_[lean,stem]
    # stems
    wd=np.maximum(.004,d*.0007)[:,None]*np.array([1,0,0]); V=np.stack([base-wd,base+wd,c+wd,c-wd],1)
    mesh(name+'_s',V.reshape(-1,3),np.arange(n*4).reshape(n,4),np.tile(srgb('#557a2c'),(n*4,1)),ML)
    # head frame: facing up and a little to us
    toc=unit(cam-c); up=unit(toc*np.array([.75,.75,0])+np.array([0,0,.75])+rng.normal(size=(n,3))*.33)
    e1=unit(np.cross(up,np.tile([0.,0.,1.],(n,1))+rng.normal(size=(n,3))*.2)); e2=np.cross(up,e1)
    def petals(k,r0,r1,cup,wid,c_in,c_out,ruffle,off=0.,phase=0.):
        # each petal a 5x4 patch
        nu,nv=(6,5) if n>60 else (14,10); uu,vv=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); uu=uu.ravel();vv=vv.ravel()
        VV=[];CC=[];FF=[];q=np.arange((nv-1)*nu).reshape(nv-1,nu)[:,:-1].ravel(); q=np.c_[q,q+1,q+nu+1,q+nu]
        for j in range(k):
            a0=2*np.pi*j/k+phase+rng.normal(size=(n,1))*.12; spread=wid*np.sin(np.pi*(.18+.62*vv))[None]
            a=a0+uu[None]*spread; rr=(r0+(r1-r0)*vv)[None]*(1-.16*uu[None]**2)*(1+ruffle*rng.normal(size=(n,len(vv)))*vv[None]*.5)
            z=cup*vv[None]**1.6+ruffle*.6*rng.normal(size=(n,len(vv)))*vv[None]+off+(.10 if j%2 else 0)
            s=size[:,None]
            p=c[:,None]+e1[:,None]*(rr*np.cos(a)*s)[...,None]+e2[:,None]*(rr*np.sin(a)*s)[...,None]+up[:,None]*(z*s)[...,None]
            VV.append(p.reshape(-1,3)); col=mixc(c_in,c_out,ss(.05,.5,vv))[None]*(.78+.44*rng.random((n,1,1))); CC.append(np.broadcast_to(col,(n,len(vv),3)).reshape(-1,3))
        o=np.arange(n*k)[:,None,None]*(nu*nv)+q[None]
        mesh(name+'_p',np.concatenate(VV),o.reshape(-1,4),np.concatenate(CC),MP,True)
    def heart(r,col,off): 
        a=np.linspace(0,2*np.pi,9)[:-1]; p=c[:,None]+(e1[:,None]*np.cos(a)[None,:,None]+e2[:,None]*np.sin(a)[None,:,None])*(size*r)[:,None,None]+up[:,None]*(size*off)[:,None,None]
        mid=c+up*(size*(off+r*.7))[:,None]; V=np.concatenate([p,mid[:,None]],1); i=np.arange(8); f=np.c_[i,(i+1)%8,np.full(8,8)]
        mesh(name+'_h',V.reshape(-1,3),(np.arange(n)[:,None,None]*9+f[None]).reshape(-1,3),np.tile(col,(n*9,1)),M)
    if kind=='poppy':
        petals(2,.05,1.0,.42,1.25,srgb('#2a0808'),srgb('#e8321a'),.07,0,.3); petals(2,.05,.92,.62,1.2,srgb('#2a0808'),srgb('#f4492a'),.08,.02,.3+np.pi/2); heart(.17,srgb('#1d2417'),.1)
    if kind=='corn':
        petals(9,.12,1.,.35,.36,srgb('#2a2a9a'),srgb('#3f5fe0'),.16); petals(6,.02,.5,.6,.4,srgb('#4a2a9a'),srgb('#6a55d8'),.15,.1); 
    if kind=='daisy':
        petals(11,.15,1.,.06,.24,srgb('#f4f1e2'),srgb('#ffffff'),.04); heart(.27,srgb('#f0b21a'),.05)
    if kind=='sun':
        petals(15,.36,1.,.10,.17,srgb('#e8701a'),srgb('#ffb21f'),.08); petals(13,.34,.86,.2,.16,srgb('#d95f12'),srgb('#ffc53a'),.08,.05,.2); heart(.44,srgb('#3a2012'),.02)
    if kind=='yellow':
        petals(5,.05,1.,.35,.6,srgb('#d98a10'),srgb('#f9d02a'),.05); heart(.2,srgb('#b86a10'),.08)
if comp=='tournesols':
    # rows of big ones up to the farm
    n=5200; y=cam[1]+1.6*(60/1.6)**rng.random(n); x=cam[0]+(y-cam[1]+2)*rng.uniform(-1.1,1.3,n); r=np.round((x*1.6+y*.35)/(2*np.pi)*2.2)/2.2*2*np.pi; x=(r-y*.35)/1.6+rng.normal(size=n)*.12
    place(np.c_[x,y,height(x,y)],.21*(.75+.5*rng.random(n)),1.45*(.8+.35*rng.random(n)),'sun','sunf')
elif comp=='soir':
    flowers(420,2.4,38,.075,.62,'poppy','pop',clump=.45,seed=1); flowers(220,2.4,30,.05,.5,'corn','corn',clump=.5,seed=2); flowers(380,2.2,30,.042,.42,'daisy','dai',clump=.45,seed=3); flowers(260,2.4,40,.04,.5,'yellow','yel',clump=.4,seed=4)
    B=[(-1.35,1.25,.17,.95,'poppy'),(-.78,1.7,.15,1.22,'poppy'),(-1.9,2.0,.17,.80,'poppy'),(1.55,1.35,.16,.78,'poppy'),(2.15,1.9,.17,1.08,'poppy'),(.35,1.6,.12,.42,'poppy'),(-1.1,1.0,.09,.56,'corn'),(1.2,1.1,.09,.52,'corn'),(2.5,1.5,.1,.62,'corn'),(-2.5,1.6,.1,1.05,'corn'),(-.35,1.25,.075,.42,'daisy'),(.85,1.35,.075,.52,'daisy'),(-1.65,1.5,.075,.5,'daisy'),(1.85,1.35,.075,.4,'daisy'),(3.1,2.2,.17,.9,'poppy'),(-3.0,2.3,.17,1.15,'poppy')]
else:
    k=.8 if night else 1
    near=2.6 if view=='fin' else 5
    flowers(900,near,60,.085,.55,'poppy','pop',clump=.5,seed=1); flowers(420,near-.4,40,.06,.5,'corn','corn',clump=.52,seed=2); flowers(700,near-.4,36,.05,.45,'daisy','dai',clump=.5,seed=3); flowers(900,near,60,.05,.5,'yellow','yel',clump=.42,seed=4)
    B=[(-3.3,3.4,.30,1.45,'poppy'),(-2.35,3.0,.24,.98,'poppy'),(-3.9,4.2,.25,1.95,'poppy'),(-2.75,2.6,.14,.75,'corn'),(-1.75,3.2,.15,.95,'corn'),(-3.6,3.0,.15,1.15,'corn'),(-1.35,3.6,.12,.72,'daisy'),(-2.1,4.1,.12,1.12,'daisy'),
       (3.5,3.3,.30,1.35,'poppy'),(4.15,4.1,.26,1.75,'poppy'),(2.75,3.5,.22,.92,'poppy'),(3.0,2.8,.15,.85,'corn'),(2.2,3.3,.14,.82,'corn'),(4.0,3.2,.15,1.2,'corn'),(1.6,3.5,.11,.62,'daisy'),(2.5,4.3,.12,1.02,'daisy'),(-.5,3.6,.1,.5,'yellow'),(.7,3.5,.1,.48,'daisy')]
    if night: B=[(a,b_,c_*.85,d_*1.05,e_) for a,b_,c_,d_,e_ in B]
F=unit(look-cam); Rt=unit(np.cross(F,[0,0,1.])); Up=np.cross(Rt,F); tw=(18/P['lens']) if not portrait else (14.4/P['lens'])*W/H; th=tw*(H/W if portrait else 9/16)
BIG={'matin':[(.085,.80,2.6,.30,'poppy'),(.035,.93,2.2,.26,'poppy'),(.155,.93,2.7,.20,'poppy'),(.02,.72,3.2,.17,'corn'),(.125,.70,3.4,.13,'corn'),(.225,.90,3.0,.14,'corn'),(.185,.80,3.6,.11,'daisy'),(.26,.97,2.8,.12,'daisy'),
   (.915,.80,2.6,.31,'poppy'),(.975,.90,2.3,.26,'poppy'),(.845,.92,2.8,.20,'poppy'),(.975,.71,3.3,.16,'corn'),(.875,.715,3.6,.12,'corn'),(.79,.90,3.0,.15,'corn'),(.82,.81,3.6,.11,'daisy'),(.74,.97,2.8,.12,'daisy'),(.67,.95,3.3,.10,'yellow'),(.30,.955,3.2,.10,'yellow'),(.93,.97,2.4,.14,'corn'),(.075,.985,2.3,.15,'corn')],
 'fin':[(.04,1.30,3.2,.26,'poppy'),(.10,1.44,2.9,.22,'poppy'),(.015,1.47,2.7,.20,'poppy'),(.075,1.13,4.0,.15,'corn'),(.15,1.27,3.7,.12,'daisy'),(.17,1.45,3.0,.13,'corn'),(.25,1.42,3.2,.11,'daisy'),(.96,1.28,3.2,.27,'poppy'),(.90,1.42,2.9,.22,'poppy'),(.985,1.46,2.7,.21,'poppy'),(.92,1.12,4.0,.15,'corn'),(.86,1.28,3.7,.12,'daisy'),(.83,1.45,3.0,.13,'corn'),(.74,1.42,3.2,.11,'daisy'),(.40,1.44,3.2,.10,'yellow'),(.60,1.45,3.2,.10,'yellow')],
 'soir':[(.055,.555,2.0,.18,'poppy'),(.185,.60,2.2,.17,'poppy'),(.02,.72,1.8,.15,'poppy'),(.255,.60,2.6,.13,'poppy'),(.12,.80,1.8,.10,'corn'),(.30,.79,2.2,.08,'daisy'),(.21,.86,1.9,.08,'daisy'),(.40,.70,2.8,.10,'poppy'),(.52,.80,2.4,.08,'corn'),
   (.435,.505,2.5,.15,'poppy'),(.60,.62,2.7,.15,'poppy'),(.70,.76,2.2,.14,'poppy'),(.775,.50,2.3,.18,'poppy'),(.905,.64,2.0,.19,'poppy'),(.97,.47,2.2,.17,'poppy'),(.85,.80,1.9,.09,'corn'),(.76,.88,1.8,.08,'daisy'),(.955,.83,1.8,.09,'daisy'),(.645,.90,2.0,.08,'yellow'),(.46,.90,2.0,.08,'yellow')],
 'nuit':[(.055,.82,2.6,.27,'poppy'),(.13,.94,2.5,.20,'poppy'),(.015,.95,2.3,.22,'poppy'),(.10,.72,3.4,.13,'corn'),(.18,.85,3.1,.13,'corn'),(.22,.95,2.9,.11,'daisy'),(.93,.84,2.6,.28,'poppy'),(.985,.75,3.0,.2,'poppy'),(.86,.95,2.6,.2,'poppy'),(.88,.78,3.4,.13,'corn'),(.80,.91,3.0,.13,'corn'),(.76,.97,2.9,.11,'daisy')]}.get(comp,[])
if view=='accueil': BIG=[b for b in BIG if b[:2]!=(.22,.95)]   # a daisy, right under the title
if portrait: BIG=[(u if u<.3 else 1-(1-u) if u>.7 else u,.5+(v-.5)*1.0,d,s_*.62,k_) for u,v,d,s_,k_ in BIG]
B=[]
for u,v,d,s_,k_ in BIG:
    s_=s_*(.84 if shot=='matin' else 1); p=cam+d*(F+Rt*(2*u-1)*tw+Up*(1-2*v)*th); B.append((p[0]-cam[0],p[1]-cam[1],s_,max(.2,p[2]-float(height(p[0],p[1]))),k_))
for kind in ('poppy','corn','daisy','yellow'):
    q=[b for b in B if b[4]==kind]
    if q:
        a=np.array([b[:4] for b in q]); x=cam[0]+a[:,0]; y=cam[1]+a[:,1]; place(np.c_[x,y,height(x,y)],a[:,2],a[:,3],kind,'big'+kind)

# ---------- the farm: long brick house, dovecote, pastel-blue shutters
def box(x0,x1,y0,y1,z0,z1,col,mat=M):
    v=np.array([(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)],float); f=np.array([(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6),(4,5,7,6),(0,2,3,1)]); return mesh('box',v,f,np.tile(col,(8,1)),mat)
def roof(x0,x1,y0,y1,z,h,col,hip=0.):
    ym=(y0+y1)/2; v=np.array([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),(x0+hip,ym,z+h),(x1-hip,ym,z+h)],float)
    mesh('roof',v,np.array([(0,1,5,4),(2,3,4,5),(1,2,5,5),(3,0,4,4)][:2]),np.tile(col,(6,1)),M); mesh('gable',v,np.array([(1,2,5),(3,0,4)]),np.tile(col if hip else WALL,(6,1)),M)
WALL=srgb('#f3dcb8'); BRICK=srgb('#d9a081'); TILE=srgb('#b9623f'); BLUE=srgb('#6fa3c8')
WIN=material('win',emit=2.2 if night else (1.8 if shot=='soir' else .0)) if shot!='matin' else M; WC=srgb('#ff9c38') if shot!='matin' else srgb('#3a4250')
z=float(height(FX,FY-5)); z0=z-5
box(FX-12,FX+8,FY-4,FY+5,z0,z+6.2,WALL); box(FX-12.05,FX+8.05,FY-4.1,FY+5,z0,z+1.0,BRICK); roof(FX-12.8,FX+8.8,FY-5,FY+6,z+6.2,2.9,TILE)
box(FX+8,FX+17,FY-2.6,FY+4,z0,z+4.1,BRICK); roof(FX+7.8,FX+17.8,FY-3.6,FY+5,z+4.1,2.1,TILE)
box(FX-17.5,FX-12,FY-4.6,FY+1,z0,z+9.6,BRICK); roof(FX-18.2,FX-11.3,FY-5.3,FY+1.7,z+9.6,3.2,TILE,3.3)
box(FX-3,FX-1.9,FY-.2,FY+.9,z+7,z+10.2,BRICK)
for wx in (-10,-6.6,-3.2,.2,3.6): 
    box(FX+wx,FX+wx+1.25,FY-4.16,FY-3.9,z+3.7,z+5.5,WC,WIN)
    for s in (-.85,1.3): box(FX+wx+s,FX+wx+s+.75,FY-4.22,FY-3.9,z+3.6,z+5.6,BLUE)
for wx in (-10,-6.6,3.6): 
    box(FX+wx,FX+wx+1.25,FY-4.2,FY-3.9,z+.9,z+2.9,WC,WIN)
    for s in (-.85,1.3): box(FX+wx+s,FX+wx+s+.75,FY-4.24,FY-3.9,z+.8,z+3.0,BLUE)
box(FX-2.6,FX-.9,FY-4.2,FY-3.9,z-.2,z+2.9,WC,WIN); box(FX+10.2,FX+13.6,FY-2.75,FY-2.5,z-.3,z+2.9,WC*.6,WIN); box(FX-15.5,FX-14.1,FY-4.75,FY-4.5,z+6.6,z+8.2,WC,WIN)
# ---------- sails
for x,y,s in ((-38,178,1.),(-20,215,1.),(12,160,1.2),(30,232,1.),(-74,240,1.1)) if not night else ((20,170,1.),):
    c=srgb('#ffffff'); mesh('sail',np.array([(x,y,LAKE+.9),(x+3.6*s,y+.5,LAKE+1),(x+.2,y,LAKE+8.6*s),(x-.3,y,LAKE+1.1),(x-2.2*s,y-.4,LAKE+1),(x,y,LAKE+7.2*s)]),np.array([(0,1,2),(3,4,5)]),np.tile(c,(6,1)),MP); box(x-2.4*s,x+3*s,y-.5,y+.5,LAKE,LAKE+.8,srgb('#f3e6d0'))

# ---------- Alexy, sitting in the grass with the laptop, seen from behind
def ball(c,r,col,mat=M,rot=None):
    u,v=np.meshgrid(np.linspace(0,2*np.pi,21),np.linspace(0,np.pi,13)); p=np.stack([np.cos(u)*np.sin(v),np.sin(u)*np.sin(v),np.cos(v)],-1).reshape(-1,3)*np.asarray(r)
    if rot is not None: p=p@np.array(rot.to_matrix()).T
    i=np.arange(12*21).reshape(12,21)[:,:-1].ravel(); mesh('ball',p+np.asarray(c),np.c_[i,i+21,i+22,i+1],np.tile(col,(len(p),1)),mat,True)
def limb(a,b,r,col):
    a=np.array(a,float);b=np.array(b,float); d=Vector(b-a); ball((a+b)/2,(r,r,d.length/2+r*.6),col,M,d.to_track_quat('Z','Y'))
def person(x,y,s):
    z=float(height(x,y))+.12; o=np.array([x,y,z]); q=lambda *p:o+np.array(p)*s
    shirt=srgb('#f6f1e6'); skin=srgb('#c98d68'); hair=srgb('#2b1c14'); pants=srgb('#3d4a66')
    ball(q(0,0,.22),np.array([.21,.17,.2])*s,pants); ball(q(.01,.03,.50),np.array([.215,.15,.30])*s,shirt); ball(q(.01,.05,.70),np.array([.235,.12,.13])*s,shirt)
    ball(q(.03,.07,.86),np.array([.06,.06,.09])*s,skin); ball(q(.045,.10,1.03),np.array([.105,.12,.135])*s,skin); ball(q(.04,.07,1.07),np.array([.122,.128,.128])*s,hair); ball(q(.06,.10,1.11),np.array([.12,.13,.10])*s,hair); ball(q(.02,.02,1.03),np.array([.10,.08,.10])*s,hair)
    limb(q(-.2,.04,.72),q(-.27,.16,.45),.062*s,shirt); limb(q(-.27,.16,.45),q(-.05,.40,.42),.048*s,shirt); limb(q(.22,.04,.72),q(.31,.17,.46),.062*s,shirt); limb(q(.31,.17,.46),q(.2,.42,.42),.048*s,shirt)
    limb(q(-.1,.08,.2),q(-.3,.48,.40),.088*s,pants); limb(q(-.3,.48,.40),q(-.12,.75,.06),.07*s,pants); limb(q(.12,.08,.2),q(.40,.44,.38),.088*s,pants); limb(q(.40,.44,.38),q(.5,.78,.06),.07*s,pants)
    # laptop, turned so that the screen shows
    c=q(.24,.50,.46); ax=unit(np.array([.8,-.6,0.]))*.19*s; dp=unit(np.array([.6,.8,0.]))*.13*s; upv=unit(np.array([.3,.4,1.]))*.25*s
    V=np.array([c-ax-dp,c+ax-dp,c+ax+dp,c-ax+dp,c-ax+dp+upv,c+ax+dp+upv]); mesh('lap',V,np.array([(0,1,2,3),(3,2,5,4)]),np.tile(srgb('#dfe3e8'),(6,1)),M)
    inn=np.array([c-ax*.9+dp*.94+upv*.08,c+ax*.9+dp*.94+upv*.08,c+ax*.9+dp*.94+upv*.94,c-ax*.9+dp*.94+upv*.94]); mesh('screen',inn,np.array([(0,1,2,3)]),np.tile(srgb('#a9d4ff'),(4,1)),material('scr',emit=1.6 if not night else 3.5))
def ground(u,v):
    d=F+Rt*(2*u-1)*tw+Up*(1-2*v)*th; t=np.linspace(2,60,4000); p=cam+t[:,None]*d; i=int(np.argmax(p[:,2]<height(p[:,0],p[:,1]))); return p[i]
if view=='fin':   # just under the crest, against the lake
    p=next(q for q in (ground(.60,v) for v in np.linspace(.9,1.25,120)) if q[1]-cam[1]<24); person(p[0],p[1],1.5)
elif not view and shot=='matin': p=ground(*((.40,.975) if not portrait else (.36,.80))); person(p[0],p[1],1.3)
if not view and shot=='nuit': p=ground(*((.40,.955) if not portrait else (.34,.86))); person(p[0],p[1],1.3)
if shot!='matin':
    for dx in (-8,-1.5,5,12):
        ld=bpy.data.lights.new('l','POINT'); ld.energy=1500 if night else 900; ld.color=(1,.55,.2); ld.shadow_soft_size=.6; lo=bpy.data.objects.new('l',ld); lo.location=(FX+dx,FY-7.5,z+2.2); sc.collection.objects.link(lo)
# ---------- light, camera
sd=bpy.data.lights.new('sun','SUN'); so=bpy.data.objects.new('sun',sd); sc.collection.objects.link(so)
el,az=map(math.radians,P['sun']); d=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el))); 
if shot=='matin': d=Vector((-.62,-.18,.70)).normalized()
so.rotation_euler=d.to_track_quat('Z','Y').to_euler(); sd.energy=P['sune']; sd.color=P['sunc']; sd.angle=math.radians(1.2)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=(*P['sky'],1); bg.inputs[1].default_value=P['skye']
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; co.location=cam; cd.lens=P['lens']; cd.sensor_fit='VERTICAL' if portrait else 'HORIZONTAL'
if portrait: cd.sensor_height=36*.80*TALL/H; cd.shift_y=-(TALL-H)/2/TALL
# fin: the 16:9 frame a little lower at its top, and drawn down to the size asked
up0=(-.042-(H/W-9/16+.042))/2 if view=='fin' else 0.
if not portrait: cd.shift_y=up0
cd.clip_end=9000; co.rotation_euler=Vector(look-cam).to_track_quat('-Z','Y').to_euler()
r=sc.render; r.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for dv in pr.devices: dv.use=dv.type=='METAL'
sc.cycles.device='GPU'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.use_adaptive_sampling=True
r.resolution_x=W; r.resolution_y=TALL; r.film_transparent=True; vl=sc.view_layers[0]; vl.use_pass_z=True
sc.view_settings.view_transform='Raw'; r.image_settings.media_type='MULTI_LAYER_IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='32'
r.filepath=f'{shot}{"-p" if portrait else "-"+view if view else ""}{"-wind" if WIND else ""}.exr'; r.use_file_extension=False
if WIND:   # the trees glow with their bend, all the rest is black in front of them or behind
    sway=material('sway',emit=1.); dark=bpy.data.materials.new('dark'); dark.use_nodes=True; t=dark.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=0; t.links.new(e.outputs[0],t.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    for o in sc.objects:
        if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(sway if o.name.startswith(('leaves','trunk')) else dark)
    bg.inputs[1].default_value=0; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0
np.savez(r.filepath[:-4]+'.npz',cam=cam,F=F,R=Rt,U=Up,tw=tw,th=th*TALL/H if portrait else tw*H/W,up0=th*(1-TALL/H) if portrait else 2*up0*tw,lake=LAKE)
bpy.ops.render.render(write_still=True)
