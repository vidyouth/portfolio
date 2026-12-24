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


def oculus():
    """A concrete room lit through one round opening."""
    reset(sun=(47, 0, 14), power=22, sky=0.6)
    c = concrete(0.55, boards=0.45)
    roof = box(-4, -9, 7, 4, 5, 7.6, c)
    cut(roof, cylinder(1.7, 3, (0.2, -1.2, 7.3), (0, 0, 0), c))
    box(-4.5, -9, 0, -4, 5, 7.6, c)
    box(4, -9, 0, 4.5, 5, 7.6, c)
    box(-4.5, -9.5, 0, 4.5, -9, 7.6, c)
    back = box(-4, 5, 0, 4, 5.5, 7.6, c)
    cut(back, box(0.9, 4, -0.1, 1.5, 6, 7.7, c))
    box(-4.5, -9, -0.3, 4.5, 5.5, 0, concrete(0.4))
    for k in range(5):
        box(-4, 2.4 + k * 0.5, 0, -0.4, 5, 0.32 * (k + 1), c)
    shoot("oculus", (1.2, -8.4, 1.7), (-0.35, 5, 4.0), lens=24)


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


def sculpture():
    """Liquid metal on warm paper."""
    s = reset(sun=(38, 12, 30), power=3.2, sky=0.55, colour=(1.0, 0.95, 0.88), size=4)
    s.view_settings.look = "AgX - Medium High Contrast"
    ball = bpy.data.metaballs.new("m")
    ball.resolution = ball.render_resolution = 0.06 if DRAFT else 0.03
    ball.threshold = 0.35
    o = bpy.data.objects.new("m", ball)
    s.collection.objects.link(o)
    # a closed loop that swells and thins like a drawn-out drop
    for k in range(72):
        a = k / 72 * math.tau
        r = 1.5 + 0.34 * math.sin(2 * a + 0.6) + 0.16 * math.sin(3 * a)
        e = ball.elements.new()
        e.co = (r * math.cos(a) * 1.12, 0.7 * math.sin(2 * a + 0.4), r * math.sin(a))
        e.radius = 0.7 + 0.2 * math.sin(2 * a + 1.1) + 0.12 * math.sin(5 * a)
    ball.materials.append(plain((0.93, 0.90, 0.86), 0.04, 1.0))
    paper = plain((0.78, 0.68, 0.55), 0.9)
    box(-14, 3.2, -9, 14, 3.4, 12, paper)
    # a banded studio sky for the metal to reflect: floor, horizon, softbox, dark
    n, l = s.world.node_tree.nodes, s.world.node_tree.links
    at, split = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ")
    ramp, turn = n.new("ShaderNodeValToRGB"), n.new("ShaderNodeMapping")
    turn.inputs["Rotation"].default_value = (0, math.radians(24), 0)
    l.new(at.outputs["Generated"], turn.inputs["Vector"])
    l.new(turn.outputs["Vector"], split.inputs["Vector"])
    half = n.new("ShaderNodeMath")
    half.operation = "MULTIPLY_ADD"
    half.inputs[1].default_value = half.inputs[2].default_value = 0.5
    l.new(split.outputs["Z"], half.inputs[0])
    l.new(half.outputs[0], ramp.inputs["Fac"])
    stops = [(0.0, (0.02, 0.018, 0.015)), (0.3, (0.30, 0.07, 0.03)), (0.42, (0.9, 0.72, 0.52)), (0.5, (0.03, 0.028, 0.025)),
             (0.58, (0.35, 0.31, 0.26)), (0.66, (1.6, 1.5, 1.35)), (0.76, (0.12, 0.11, 0.1)), (0.9, (1.3, 1.25, 1.15))]
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for e, (p, col) in zip(ramp.color_ramp.elements, stops):
        e.position, e.color = p, (*col, 1)
    l.new(ramp.outputs["Color"], n["Background"].inputs[0])
    n["Background"].inputs[1].default_value = 1.0
    shoot("sculpture", (0.4, -11, 0.5), (0, 0, 0), lens=74, size=(1400, 1400))


SCENES = {f.__name__: f for f in (facade, stair, oculus, terraces, sculpture)}
for name in args[1:] or SCENES:
    SCENES[name]()
