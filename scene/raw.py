import OpenImageIO as o, numpy as np, sys
n=sys.argv[sys.argv.index('--')+1]
def L(p):
    i=o.ImageInput.open(p); s=i.spec(); return np.array(i.read_image(0,0,0,3,'uint8')).reshape(s.height,s.width,3)
for k in ('','-mask'): L(n+k+'.png').tofile(n+k+'.rgb')
