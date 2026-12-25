"""Renders the site's architecture and sculpture pictures with Blender (pip install bpy).

    python scripts/artwork/render.py OUT_DIR [scene ...] [--draft]

Every picture is an original model built in this file; no photographs are used.
Turn the PNGs into the site's images with scripts/artwork/finish.py.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = [a for a in sys.argv[1:] if not a.startswith("--")]
DRAFT = "--draft" in sys.argv
OUT = Path(args[0])


def reset(sun=(50, 0, 40), power=4.0, sky=0.25, colour=(1, 1, 1), size=0.3):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = 24 if DRAFT else 160
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 6
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - High Contrast"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*colour, 1)
    bg.inputs[1].default_value = sky
    if power:
        light = bpy.data.lights.new("sun", "SUN")
        light.energy = power
        light.angle = math.radians(size)
        o = bpy.data.objects.new("sun", light)
        o.rotation_euler = [math.radians(a) for a in sun]
        s.collection.objects.link(o)
    return s


def concrete(shade=0.55, boards=0.0, scale=1.0):
    m = bpy.data.materials.new("concrete")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    at = n.new("ShaderNodeTexCoord")
    big, fine = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 0.7 * scale
    big.inputs["Detail"].default_value = 8
    fine.inputs["Scale"].default_value = 34 * scale
    fine.inputs["Detail"].default_value = 4
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[1].position = 0.72
    for e, k in zip(ramp.color_ramp.elements, (0.72, 1.12)):
        e.color = (shade * k, shade * k, shade * k, 1)
    for t in (big, fine):
        l.new(at.outputs["Object"], t.inputs["Vector"])
    l.new(big.outputs["Fac"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.05
    l.new(fine.outputs["Fac"], bump.inputs["Height"])
    if boards:
        wave = n.new("ShaderNodeTexWave")
        wave.bands_direction = "Z"
        wave.wave_profile = "SAW"
        wave.inputs["Scale"].default_value = boards
        wave.inputs["Distortion"].default_value = 0.15
        l.new(at.outputs["Object"], wave.inputs["Vector"])
        b2 = n.new("ShaderNodeBump")
        b2.inputs["Strength"].default_value = 0.35
        b2.inputs["Distance"].default_value = 0.03
        l.new(wave.outputs["Fac"], b2.inputs["Height"])
        l.new(bump.outputs["Normal"], b2.inputs["Normal"])
        l.new(b2.outputs["Normal"], b.inputs["Normal"])
    else:
        l.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def plain(colour, rough=0.6, metal=0.0, **more):
    m = bpy.data.materials.new("plain")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k, v in more.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m


def mesh(name, verts, faces, mat, smooth=False):
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.update()
    o = bpy.data.objects.new(name, d)
    o.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    if smooth:
        for p in d.polygons:
            p.use_smooth = True
    return o


def box(x0, y0, z0, x1, y1, z1, mat):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return mesh("box", v, f, mat)


def cut(a, b):
    mod = a.modifiers.new("cut", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = b
    mod.solver = "EXACT"
    b.hide_render = True


def cylinder(r, depth, at, rot, mat, n=128):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=depth, location=at, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def shoot(name, at, to, lens=35, size=(1200, 1500), shift=(0, 0)):
    s = bpy.context.scene
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    c.shift_x, c.shift_y = shift
    o = bpy.data.objects.new("cam", c)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = size
    s.render.resolution_percentage = 35 if DRAFT else 100
    s.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def facade():
    """A residential block: deep loggias, thin slabs, raking sun."""
    reset(sun=(52, 0, 40), power=6, sky=0.12)
    c, dark, slab = concrete(0.6), plain((0.012, 0.012, 0.012), 0.25), concrete(0.72)
    w, h, d = 2.6, 2.05, 1.5
    random.seed(4)
    for i in range(9):
        for k in range(12):
            x, z = i * w, k * h
            box(x, 0, z, x + 0.16, d, z + h, c)  # party wall
            box(x, -0.12, z, x + w, d, z + 0.2, slab)  # floor slab
            box(x, d, z, x + w, d + 0.1, z + h, c)
            if (i + k) % 3 == 0:
                box(x + 0.16, d - 0.02, z + 0.2, x + w, d + 0.01, z + h, dark)
            else:
                box(x + 0.9, d - 0.02, z + 0.2, x + w - 0.3, d + 0.01, z + h - 0.25, dark)
            if (i * 5 + k * 3) % 4 != 1:
                box(x + 0.16, 0, z + 0.2, x + w, 0.1, z + 0.95, c)  # parapet
            else:
                for q in range(12):
                    box(x + 0.25 + q * 0.2, 0, z + 0.2, x + 0.29 + q * 0.2, 0.05, z + h, c)
    shoot("facade", (3.5, -21, 3.2), (9.6, 0, 12.4), lens=42)


def stair():
    """A spiral stair in a drum, seen from above."""
    reset(sun=(50, 0, 128), power=5.0, sky=0.07)
    c, light = concrete(0.5, scale=0.8), concrete(0.75)
    n, turns, r0, r1, rise = 30, 2.3, 1.5, 3.7, 0.19
    for k in range(int(n * turns)):
        a, b = k / n * math.tau, (k + 1.02) / n * math.tau
        z = -k * rise
        ring = [(r * math.cos(t), r * math.sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))]
        v = [(x, y, z) for x, y in ring] + [(x, y, z - rise - 0.24) for x, y in ring]
        f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        mesh("step", v, f, light)
    # solid balustrades that follow the climb
    for r, t, up in ((r0, 0.12, 0.85), (r1, 0.14, 0.95)):
        v, f, m = [], [], int(n * turns * 3)
        for k in range(m + 1):
            a, z = k / n / 3 * math.tau, -k / 3 * rise
            for rr in (r - t / 2, r + t / 2):
                for zz in (z - 0.5, z + up):
                    v.append((rr * math.cos(a), rr * math.sin(a), zz))
            if k:
                p, q = (k - 1) * 4, k * 4
                f += [(p, q, q + 1, p + 1), (p + 2, p + 3, q + 3, q + 2), (p + 1, q + 1, q + 3, p + 3)]
        mesh("rail", v, f, c, smooth=False)
    z = -n * turns * rise
    box(-14, -14, z - 0.5, 14, 14, z - 0.3, concrete(0.42))
    # a curved ramp around the outside
    v, f = [], []
    for k in range(121):
        a, zz = 0.5 + k / 120 * 5.2, -1.5 - k / 120 * 6
        for r, up in ((5.6, 0), (7.6, 0), (7.6, 0.9), (7.75, 0.9), (7.75, -0.35), (5.45, -0.35), (5.45, 0.9), (5.6, 0.9)):
            v.append((r * math.cos(a), r * math.sin(a), zz + up))
        if k:
            p, q = (k - 1) * 8, k * 8
            f += [(p + j, p + (j + 1) % 8, q + (j + 1) % 8, q + j) for j in range(8)]
    mesh("ramp", v, f, c)
    shoot("stair", (3.6, -4.6, 8.2), (0.35, 0.3, -4.6), lens=40)


def terraces():
    """Stacked blocks with outside stairs, looking up at them in hard sun."""
    reset(sun=(44, 0, -52), power=5, sky=0.1)
    c, light, dark = concrete(0.55), concrete(0.74), plain((0.012, 0.012, 0.012), 0.3)
    random.seed(11)
    h = 2.7
    for k in range(9):
        left, front = 0.9 * (k % 3) + 0.55 * k, 0.75 * k
        m = light if k % 2 else c
        z = k * h
        box(left - 6, front, z, left + 5.2, front + 9, z + h, m)
        box(left - 6, front - 0.02, z + h, left + 5.2, front + 0.16, z + h + 0.85, m)  # parapet of the terrace above
        for q in range(4):
            x = left - 4.6 + q * 2.6
            if (q + k) % 4 != 2:
                box(x, front - 0.03, z + 0.05, x + 1.05, front + 0.02, z + 2.1, dark)
        # a flight of steps climbing the face, alternating direction
        for q in range(15):
            t = q / 15
            x = left + (-3.6 + 7 * t if k % 2 else 3.4 - 7 * t)
            box(x, front - 1.5, z + t * h, x + 0.52, front, z + t * h + 0.62, light if k % 2 == 0 else c)
    box(-90, 40, -10, 90, 41, 140, plain((0.05, 0.05, 0.05), 1))
    shoot("terraces", (-7.5, -15, 1.2), (1.6, 2, 12.2), lens=40, size=(1100, 1650))


def steps():
    """A wide concrete stair cut by one hard diagonal shadow, with a terracotta block left on it."""
    reset(sun=(38, 0, 75), power=6.5, sky=0.16, size=0.25)
    c, light = concrete(0.4, boards=0.5), concrete(0.5)
    for k in range(16):
        box(-7, k * 0.95, k * 0.46 - 6, 7, 40, k * 0.46, light)
    box(-7, 15.2, -2, 7, 40, 7.36, light)
    box(-12, -8, -4, -3.4, 30, 15.5, c)  # the wall on the left
    box(3.9, -9, -4, 12, 30, 8.4, c)  # the low one on the right, whose shadow falls across
    box(-12, 17.5, 11.2, 4.6, 30, 17, c)  # a block reaching over the top
    box(-1.9, 4.8, 2.3, -0.3, 6.4, 3.9, plain((0.485, 0.07, 0.032), 0.85))
    shoot("steps", (-0.55, -9.5, 2.4), (0.3, 6, 5.2), lens=33, size=(1200, 1500))


SCENES = {f.__name__: f for f in (facade, stair, terraces, steps)}
for name in args[1:] or SCENES:
    SCENES[name]()
