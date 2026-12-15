# The keyboard of Mes outils (src/components/Keyboard.tsx): its keys, modelled after a video, each rendered alone among the
# others (their shadows and their colours fall on it), and its board. Run by keys.sh
import bpy, bmesh, json, math, os
import numpy as np
from mathutils import Matrix, Vector

# Angle of the board, pixels of a key's picture, samples
turn, tilt, px, spp = math.radians(24), math.radians(38), 320, 64
out = os.getcwd()
COLS, ROWS = 5, 4
# The tools in the order of content.ts, in their brands' colours (index.css), a little stronger: the lights soften them
KEYS = [('sqldeveloper', '#e0261b'), ('powerbi', '#f5bd00'), ('sharepoint', '#028a8f'), ('neo4j', '#3a7ccb'), ('html5', '#ea4420'),
        ('css3', '#1470c0'), ('javascript', '#f7d60a'), ('typescript', '#2a72cc'), ('php', '#6f70bd'), ('react', '#2fc9ee'),
        ('vue', '#2fb377'), ('nodejs', '#4a9a38'), ('express', '#1d1c1b'), ('java', '#ee6a00'), ('python', '#2f70ab'),
        ('godot', '#3d8ac6'), ('powerapps', '#7a2080'), ('powerautomate', '#0a5cff'), ('git', '#f0452a'), ('claude', '#de6f4c')]
DARK = {'powerbi', 'javascript'}
H, BASE, TOP, DISH, BEVEL = 0.72, 0.494, 0.415, 0.05, 0.05

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def ring(half, r, n=24):
    pts = []
    for q in range(4):
        cx, cy = [(1, 1), (-1, 1), (-1, -1), (1, -1)][q]
        for i in range(n):
            a = math.pi / 2 * (q + i / (n - 1))
            pts.append((cx * (half - r) + r * math.cos(a), cy * (half - r) + r * math.sin(a)))
    return pts

def loft(name, rings):
    bm = bmesh.new()
    rows = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rows[-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    return ob

def cap_rings():
    rings = []
    dish = lambda x, y, k=1: -DISH * k * (1 - (x * x + y * y) / (2 * TOP * TOP))
    wall = H - BEVEL
    for i in range(25):  # walls: flared at the foot, almost straight above
        t = i / 24
        half = TOP + BEVEL * 0.35 + (BASE - TOP - BEVEL * 0.35) * (1 - t) ** 1.3
        r = 0.115 + 0.035 * t
        rings.append([(x, y, t * wall + dish(x, y, t ** 4)) for x, y in ring(half, r)])
    for i in range(1, 11):  # rounded edge
        a = math.pi / 2 * i / 10
        half = TOP + BEVEL * 0.35 - BEVEL * (1 - math.cos(a))
        rings.append([(x, y, wall + BEVEL * math.sin(a) + dish(x, y)) for x, y in ring(half, 0.15 - 0.3 * BEVEL * i / 10)])
    last = rings[-1]
    for i in range(1, 24):  # dished top
        k = 1 - i / 24.5
        rings.append([(x * k, y * k, H + dish(x * k, y * k)) for x, y, _ in last])
    return rings

cap = loft('cap', cap_rings())
sheet = bpy.data.images.load('logos.png'); sheet.alpha_mode = 'CHANNEL_PACKED'

def plastic(name, color, idx=None, dark=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['IOR'].default_value = 1.49
    b.inputs['Roughness'].default_value = 0.4; b.inputs['Specular IOR Level'].default_value = 0.32
    b.inputs['Subsurface Weight'].default_value = 0.12; b.inputs['Subsurface Radius'].default_value = (1, 1, 1)
    b.inputs['Subsurface Scale'].default_value = 0.05
    if idx is not None:  # the logo printed on it, seen from above
        co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); tx = N.new('ShaderNodeTexImage')
        tx.image = sheet; tx.extension = 'CLIP'; tx.interpolation = 'Cubic'
        size, c, r = 0.46, idx % 5, idx // 5
        mp.inputs['Scale'].default_value = (1 / size / 5, 1 / size / 4, 1)
        mp.inputs['Location'].default_value = ((c + 0.5) / 5, (3 - r + 0.5) / 4, 0)
        L.new(co.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], tx.inputs['Vector'])
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'], sep.inputs['Vector'])
        fac = tx.outputs['Alpha']
        for ax in ('X', 'Y'):  # nothing out of its cell
            ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sep.outputs[ax], ab.inputs[0])
            lt = N.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = size / 2 * 0.998; L.new(ab.outputs[0], lt.inputs[0])
            mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(fac, mu.inputs[0]); L.new(lt.outputs[0], mu.inputs[1]); fac = mu.outputs[0]
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        L.new(fac, mix.inputs['Factor'])
        mix.inputs[6].default_value = color; mix.inputs[7].default_value = (0.012, 0.011, 0.01, 1) if dark else (0.93, 0.93, 0.93, 1)
        L.new(mix.outputs[2], b.inputs['Base Color'])
    return m

keys = []
for i, (k, c) in enumerate(KEYS):
    ob = cap if i == 0 else bpy.data.objects.new(k, cap.data.copy())
    if i: sc.collection.objects.link(ob); ob.data.materials.clear()
    ob.location = (i % COLS - (COLS - 1) / 2, (ROWS - 1) / 2 - i // COLS, 0)
    ob.data.materials.append(plastic(k, lin(c), i, k in DARK))
    keys.append(ob)

# The board: black, satin, round edges
M, D = 0.17, 0.3
def slab(inset, z): return [(math.copysign(1, x) * (COLS / 2 - 0.5) + x, math.copysign(1, y) * (ROWS / 2 - 0.5) + y, z) for x, y in ring(0.5 + M - inset, 0.3 - inset)]
board = loft('board', [slab(0.05, -D), slab(0, -D + 0.05)] + [slab(0.05 * (1 - math.cos(a)), -0.05 + 0.05 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 9)])
bm = plastic('board', lin('#121110'))
bm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.5
board.data.materials.append(bm)

# Seen without perspective, so that every key has the same outline; same angle as the other boards (.key-board in index.css)
right = Vector((math.cos(turn), -math.sin(turn), 0))
up = Vector((math.sin(turn) * math.cos(tilt), math.cos(turn) * math.cos(tilt), math.sin(tilt)))
back = right.cross(up)
R = Matrix((right, up, back)).transposed()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'
project = lambda p: (p.dot(right), p.dot(up))

# Lights, placed from the eye: a large one in front on the left, one behind for the edges, one on the right
def area(x, y, z, size, power, sy=None):
    # Far and large: the same light from one end of the board to the other
    x, y, z, size, power = x * 5, y * 5, z * 5, size * 5, power * 25; sy = sy and sy * 5
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = sy or size; l.energy = power
    o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    p = R @ Vector((x, y, z)); o.matrix_world = Matrix.Translation(p) @ p.to_track_quat('Z', 'Y').to_matrix().to_4x4()
area(-7, 1, 11, 6, 1750)
area(2, 11, 3, 8, 160, 4)
area(8, -2, 9, 4, 330)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.88, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.1

prefs = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
if not prefs:
    import addon_utils; addon_utils.enable('cycles', default_set=True); prefs = bpy.context.preferences.addons['cycles'].preferences
sc.render.engine = 'CYCLES'
prefs.compute_device_type = 'METAL'; prefs.get_devices()
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.use_persistent_data = True

# The frame of a key, square, the same for all
P = np.array([project(v.co) for v in cap.data.vertices])
lo, hi = P.min(0), P.max(0)
S = float(max(hi - lo)) * 1.03
cx, cy = float((lo + hi)[0] / 2), float((lo + hi)[1] / 2)

def shoot(path, x, y, w, h, scale):
    cam.matrix_world = Matrix.Translation(R @ Vector((x, y, 20))) @ R.to_4x4()
    sc.render.resolution_x, sc.render.resolution_y = round(w * scale), round(h * scale)
    cam.data.ortho_scale = max(w, h); sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

for i, ob in enumerate(keys):
    for o in keys: o.visible_camera = o is ob
    board.visible_camera = False
    x, y = project(ob.location)
    shoot(f'{out}/{i:02d}.png', x + cx, y + cy, S, S, px / S)

B = np.array([project(v.co) for v in board.data.vertices]); blo, bhi = B.min(0), B.max(0)
bw, bh = [float(v) for v in (bhi - blo) * 1.02]
for o in keys: o.visible_camera = False
board.visible_camera = True
shoot(f'{out}/board.png', float((blo + bhi)[0] / 2), float((blo + bhi)[1] / 2), bw, bh, 1800 / bw)

# The outline of a key at rest: what sinks below it is inside the board
from mathutils.geometry import convex_hull_2d
hull = [P[i] for i in convex_hull_2d([tuple(p) for p in P])]
hull = hull[::max(1, len(hull) // 48)]
clip = ' , '.join(f'{(p[0] - cx) / S * 100 + 50:.2f}% {50 - (p[1] - cy) / S * 100:.2f}%' for p in hull).replace(' ,', ',')
json.dump({'size': S, 'cx': cx, 'cy': cy, 'turn': math.degrees(turn), 'tilt': math.degrees(tilt), 'height': H * math.sin(tilt), 'clip': f'polygon({clip})',
           'board': {'w': bw, 'h': bh, 'x': float((blo + bhi)[0] / 2), 'y': float((blo + bhi)[1] / 2)}, 'keys': [k for k, _ in KEYS]},
          open(f'{out}/shape.json', 'w'))

# All the keys in one picture, 5 x 4
A = np.zeros((ROWS * px, COLS * px, 4), np.float32)
for i in range(len(KEYS)):
    im = bpy.data.images.load(f'{out}/{i:02d}.png'); im.colorspace_settings.name = 'Non-Color'
    a = np.empty(px * px * 4, np.float32); im.pixels.foreach_get(a)
    r, c = ROWS - 1 - i // COLS, i % COLS
    A[r * px:(r + 1) * px, c * px:(c + 1) * px] = a.reshape(px, px, 4)
im = bpy.data.images.new('keys', COLS * px, ROWS * px, alpha=True); im.colorspace_settings.name = 'Non-Color'
im.pixels.foreach_set(A.ravel()); im.filepath_raw = f'{out}/keys.png'; im.file_format = 'PNG'; im.save()
