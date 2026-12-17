# The keys of the site (src/components/Cap.tsx), modelled after a video, as keys.json lists them: each rendered alone, its
# neighbours (where they never change) out of sight but shading it -> <board>-<width>.png, and their geometry in shapes.json. Run by keys.sh
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import convex_hull_2d

here, *only = sys.argv[sys.argv.index('--') + 1:]
conf = json.load(open(f'{here}/keys.json'))
LOGOS = [k for k in conf['colors'] if k not in conf['noLogo']]
H = conf['height']
# Half sizes of a key one step wide, at its foot and at its top; how hollow its top is, how round its edge
BASE, TOP, DISH, BEVEL = 0.494, 0.415, 0.05, 0.05
COLS, SHEET = 5, math.ceil(len(LOGOS) / 5)

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def ring(hx, hy, r, n=24):
    pts = []
    for q in range(4):
        cx, cy = [(1, 1), (-1, 1), (-1, -1), (1, -1)][q]
        for i in range(n):
            a = math.pi / 2 * (q + i / (n - 1))
            pts.append((cx * (hx - r) + r * math.cos(a), cy * (hy - r) + r * math.sin(a)))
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
    return me

def cap(units):
    more = (units - 1) / 2  # a wide key: the same one, stretched in its middle
    rings = []
    dish = lambda x, y, k=1: -DISH * k * (1 - ((x / (TOP + more)) ** 2 + (y / TOP) ** 2) / 2)
    wall = H - BEVEL
    for i in range(25):  # walls: flared at the foot, almost straight above
        t = i / 24
        half = TOP + BEVEL * 0.35 + (BASE - TOP - BEVEL * 0.35) * (1 - t) ** 1.3
        r = 0.115 + 0.035 * t
        rings.append([(x, y, t * wall + dish(x, y, t ** 4)) for x, y in ring(half + more, half, r)])
    for i in range(1, 11):  # rounded edge
        a = math.pi / 2 * i / 10
        half = TOP + BEVEL * 0.35 - BEVEL * (1 - math.cos(a))
        rings.append([(x, y, wall + BEVEL * math.sin(a) + dish(x, y)) for x, y in ring(half + more, half, 0.15 - 0.3 * BEVEL * i / 10)])
    last = rings[-1]
    for i in range(1, 24):  # dished top
        k = 1 - i / 24.5
        rings.append([(x * k, y * k, H + dish(x * k, y * k)) for x, y, _ in last])
    return loft('cap', rings)

sheet = bpy.data.images.load(f'{os.getcwd()}/logos.png'); sheet.alpha_mode = 'CHANNEL_PACKED'

def plastic(color, logo=None, dark=False):
    m = bpy.data.materials.new('plastic'); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['IOR'].default_value = 1.49
    b.inputs['Roughness'].default_value = 0.4; b.inputs['Specular IOR Level'].default_value = 0.32
    b.inputs['Subsurface Weight'].default_value = 0.12; b.inputs['Subsurface Radius'].default_value = (1, 1, 1)
    b.inputs['Subsurface Scale'].default_value = 0.05
    if logo is not None:  # the logo printed on it, seen from above
        co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); tx = N.new('ShaderNodeTexImage')
        tx.image = sheet; tx.extension = 'CLIP'; tx.interpolation = 'Cubic'
        size, c, r = 0.46, logo % COLS, logo // COLS
        mp.inputs['Scale'].default_value = (1 / size / COLS, 1 / size / SHEET, 1)
        mp.inputs['Location'].default_value = ((c + 0.5) / COLS, (SHEET - 1 - r + 0.5) / SHEET, 0)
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

KEY = {k: plastic(lin(c), LOGOS.index(k) if k in LOGOS else None, k in conf['darkLogo']) for k, c in conf['colors'].items()}
PLAIN = {k: plastic(lin(c)) for k, c in conf['colors'].items()}  # a wide key carries its name, written by the page
BLACK = plastic(lin('#121110'))

import addon_utils; addon_utils.enable('cycles', default_set=True)
prefs = bpy.context.preferences.addons['cycles'].preferences
sc.render.engine = 'CYCLES'
prefs.compute_device_type = 'METAL'; prefs.get_devices()
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.88, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.1
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'

shapes = json.load(open('shapes.json')) if only else {}
for name, spec in conf['boards'].items():
    if only and name not in only: continue
    turn, tilt, em = math.radians(spec['turn']), math.radians(spec['tilt']), spec['em']
    # Seen without perspective, so that every key has the same outline
    right = Vector((math.cos(turn), -math.sin(turn), 0))
    up = Vector((math.sin(turn) * math.cos(tilt), math.cos(turn) * math.cos(tilt), math.sin(tilt)))
    R = Matrix((right, up, right.cross(up))).transposed()
    project = lambda p: (p.dot(right), p.dot(up))
    things = []
    def put(mesh, mat, x=0, y=0):
        ob = bpy.data.objects.new('o', mesh.copy()); ob.data.materials.clear(); ob.data.materials.append(mat)
        ob.location = (x, y, 0); sc.collection.objects.link(ob); things.append(ob); return ob
    # Lights, placed from the eye: a large one in front on the left, one behind for the edges, one on the right. Far and
    # large: the same light from one end of a board to the other
    for x, y, z, size, power, sy in ((-7, 1, 11, 6, 1750, 6), (2, 11, 3, 8, 160, 4), (8, -2, 9, 4, 330, 4)):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = size * 5; l.size_y = sy * 5; l.energy = power * 25
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); things.append(o)
        p = R @ Vector((x, y, z)) * 5; o.matrix_world = Matrix.Translation(p) @ p.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    put(loft('board', [[(x, y, z) for x, y in ring(6, 6, 0.3)] for z in (-0.3, 0)]), BLACK).visible_camera = False
    stay = len(things)
    shapes[name] = {'turn': spec['turn'], 'tilt': spec['tilt'], 'row': spec.get('row', 1), 'height': H * math.sin(tilt), 'caps': []}

    for units, keys in [(1, spec.get('keys', []))] + [(float(u), k) for u, k in spec.get('wide', {}).items()]:
        if not keys: continue
        mesh = cap(units)
        P = np.array([project(v.co) for v in mesh.vertices]); lo, hi = P.min(0), P.max(0)
        pw, ph = [int(math.ceil(v * em * 1.02)) + 2 for v in hi - lo]
        fw, fh = pw / em, ph / em
        cx, cy = [float(v) for v in (lo + hi) / 2]
        cols = spec.get('cols', COLS) if units == 1 else 1
        rows = math.ceil(len(keys) / cols)
        A = np.zeros((rows * ph, cols * pw, 4), np.float32)
        for i, k in enumerate(keys):
            if name == 'tools':  # among its real neighbours
                all_ = [put(mesh, KEY[o], j % cols - (cols - 1) / 2, (rows - 1) / 2 - j // cols) for j, o in enumerate(keys)]; me_ = all_[i]
            elif name == 'bilan':  # a row of its own: its neighbours are behind and in front, dark
                row = {'dark': 2, 'dark-last': 5}.get(k, i)
                all_ = [put(mesh, PLAIN[k if j == row else 'dark'], 0, (2.5 - j) * spec['row']) for j in range(6)]; me_ = all_[row]
            else:  # alone: its neighbours change from one board to the next, and the first of a row has none on its left
                me_ = put(mesh, (KEY if units == 1 else PLAIN)[k]); all_ = [me_]
            for o in all_: o.visible_camera = o is me_
            x, y = project(me_.location)
            cam.matrix_world = Matrix.Translation(R @ Vector((x + cx, y + cy, 20))) @ R.to_4x4()
            sc.render.resolution_x, sc.render.resolution_y = pw, ph
            cam.data.ortho_scale = max(fw, fh); sc.render.filepath = f'{os.getcwd()}/key.png'
            bpy.ops.render.render(write_still=True)
            im = bpy.data.images.load(sc.render.filepath, check_existing=False); im.colorspace_settings.name = 'Non-Color'
            a = np.empty(pw * ph * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
            r, c = rows - 1 - i // cols, i % cols
            A[r * ph:(r + 1) * ph, c * pw:(c + 1) * pw] = a.reshape(ph, pw, 4)
            for o in all_: things.remove(o); bpy.data.objects.remove(o)
        im = bpy.data.images.new('keys', cols * pw, rows * ph, alpha=True); im.colorspace_settings.name = 'Non-Color'
        im.pixels.foreach_set(A.ravel()); im.filepath_raw = f'{os.getcwd()}/{name}-{units:g}.png'; im.file_format = 'PNG'; im.save()
        # The outline of a key at rest: what sinks below it is inside the board
        hull = [P[i] for i in convex_hull_2d([tuple(p) for p in P])]; hull = hull[::max(1, len(hull) // 48)]
        clip = ', '.join(f'{(p[0] - cx) / fw * 100 + 50:.2f}% {50 - (p[1] - cy) / fh * 100:.2f}%' for p in hull)
        shapes[name]['caps'].append({'units': units, 'w': fw, 'h': fh, 'cx': cx, 'cy': cy, 'cols': cols, 'rows': rows, 'clip': f'polygon({clip})', 'keys': keys,
                                     'blank': [k for k in keys if units != 1 or k not in LOGOS]})
    for o in things: bpy.data.objects.remove(o)
json.dump(shapes, open('shapes.json', 'w'))
