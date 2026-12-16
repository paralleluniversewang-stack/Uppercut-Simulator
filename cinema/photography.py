"""Optics, practical lighting and camera moves. Shot coordinates are Y-up metres."""
import math
from math import radians, sqrt
import bpy
from mathutils import Vector
from import_set import xyz
from surfaces import Graph, ROOT


def keep(x, y, z):
    q = math.sqrt(.5)
    return (50.3 + (x - 60 + z - 2) * q, y, 17.5 + (z - 26 - (x - 53)) * q)


def light(name, kind, at, power, color, size, towards=None, collection=None):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = power, color
    if kind == 'SUN':
        data.angle = radians(size)
    elif kind == 'AREA':
        data.shape = 'DISK'
        data.size = size
    else:
        data.shadow_soft_size = size
    obj = bpy.data.objects.new(name, data)
    (collection or bpy.context.scene.collection).objects.link(obj)
    obj.location = xyz(at)
    if towards:
        obj.rotation_euler = (xyz(towards) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


def lighting(s, model):
    world = s.world = bpy.data.worlds.new('Spring sky')
    g = Graph(world.node_tree)
    env = g.node('TexEnvironment', -2)
    env.image = bpy.data.images.load(str(ROOT / 'sky.hdr'), check_existing=True)
    coord = g.node('TexCoord', -4)
    mapping = g.node('Mapping', -3)
    g.put(mapping.inputs[0], coord.outputs['Generated'])
    mapping.inputs['Rotation'].default_value[2] = 1.8
    g.put(env.inputs[0], mapping.outputs[0])
    backdrop = g.node('Background', -1)
    cool = g.mix('MULTIPLY', env.outputs[0], (.69, .896, 1.37, 1.), x=-1)
    g.put(backdrop.inputs[0], cool)
    backdrop.inputs[1].default_value = 1.12
    result = g.node('OutputWorld', 0)
    g.put(result.inputs['Surface'], backdrop.outputs[0])
    rig = bpy.data.collections.new('Lighting')
    s.collection.children.link(rig)
    light('Morning sun', 'SUN', (-16., 11., -10.), 7.54, (1, .776, .528),
          2.9, (0, 0, 0), rig)
    light('Bell rim', 'AREA', (-4.1, 4.45, -3.24), 106, (1, .74, .42), 2.6, (-2.7, 2.7, -5.1), rig)
    light('Bell fill', 'AREA', (-.16, 2.25, -5.72), 118, (.34, .63, 1), 2., (-2.7, 2.9, -5.1), rig)
    light('Blossom rim', 'AREA', (26.53, 2.82, 1.62), 2.45, (1., .67, .383), .217,
          (26.045, 2.53, 1.446), rig)
    for x, y, z, height, radius in model['lamps']:
        light('Paper', 'POINT', (x, y, z), 14 * height ** 2,
              (1., .477, .176), .48 * height, collection=rig)
    for x, y, z, r, green, b, size, strength in model['emitters']:
        if min(math.dist((x, y, z), pos[:3]) for pos in model['lamps']) < 1.15:
            continue
        light('Sconce', 'POINT', (x, y, z), min(21., size * strength * 12.),
              (r, green, b), size * .23, collection=rig)
    light('Shoji daylight', 'AREA', keep(58.83, 9.66, 1.5), 980, (.4, .672, 1.), 6.2,
          keep(67.49, 3.5, 2), rig)
    light('High window', 'AREA', keep(67., 10.3, 8.5), 395, (1., .75, .42), 4.1,
          keep(70., 5., 2), rig)
    light('Screen', 'AREA', keep(69., 10.86, 2), 165, (1., .62, .28), 6.,
          keep(73.63, 9., 2), rig)


def atmosphere(s):
    bpy.ops.mesh.primitive_cube_add(size=2., location=xyz((28, 10, 18)))
    obj = bpy.context.object
    obj.name = 'Cool air'
    obj.scale = (64, 78, 20)
    mat = bpy.data.materials.new('Haze')
    g = Graph(mat.node_tree)
    out = g.node('OutputMaterial', 1)
    mist = g.node('VolumeScatter', 0)
    mist.inputs['Color'].default_value = (.71, .839, 1., 1.)
    mist.inputs['Density'].default_value = .0033
    mist.inputs['Anisotropy'].default_value = .32
    g.put(out.inputs['Volume'], mist.outputs[0])
    obj.data.materials.append(mat)
    obj.display_type = 'WIRE'


def optics(s):
    cam = bpy.data.cameras.new('Vista')
    cam.sensor_fit = 'HORIZONTAL'
    cam.sensor_width = 36.
    cam.clip_start = .035
    cam.clip_end = 750
    cam.dof.use_dof = True
    cam.dof.aperture_blades = 9
    cam.dof.aperture_ratio = 1.23
    s.camera = bpy.data.objects.new('Dolly', cam)
    s.collection.objects.link(s.camera)
    return s.camera


# id, frame count, initial/final camera and aim, focal length, aperture, EV.
SHOTS = {
    'flower': (90, (25.527, 2.497, 1.312), (25.561, 2.488, 1.564), (26.045, 2.533, 1.427), (26.045, 2.533, 1.469), 78., 5.8, .17),
    'eaves': (63, (27.18, 3.86, 3.58), (27.85, 4.28, 5.06), (31.14, 4.66, 3.31), (31.05, 4.67, 3.26), 39., 2.2, -.14),
    'hero': (93, (23.29, 1.53, 4.93), (24.6, 1.94, 4.16), (34.8, 4.27, 3.13), (34.2, 4.31, 3.73), 17.8, 3.5, 0.),
    'paving': (66, (25.24, 1.57, 3.6), (26.48, 1.66, 3.), (27.81, 1.87, 5.35), (28.34, 1.67, 5.59), 45, 2.4, -.22),
    'zenith': (66, (9.52, 15.96, 4.23), (7.34, 11.32, 6.48), (-2.9, 5.98, -4.75), (-2.86, 4.9, -5.), 29., 3.5, -.20),
    'bell': (78, (-.91, 2.12, -2.57), (-3.35, 2.42, -2.18), (-2.7, 2.53, -5.06), (-2.73, 2.77, -5.), 41, 1.8, .12),
    'gallery': (78, (31.54, 6.9, 15.23), (34.19, 7.07, 14.27), (47.1, 7.17, 14.55), (49.8, 7.21, 14.14), 36, 2.3, -.05),
    'statue': (78, keep(52.94, 7.47, 21.26), keep(53.64, 7.96, 19.26), keep(49., 8.07, 16.4), keep(49., 8.16, 16.4), 31, 2., .14),
    'night': (60, keep(85.46, 6.44, -1.128), keep(85.74, 6.5, -2.45), keep(83.75, 6.44, 2.33), keep(83.75, 6.51, .41), 46, 2., -.83),
    'screen': (90, keep(56.09, 5.48, 2.), keep(60.91, 5.4, 2.), keep(73.58, 6.81, 2.), keep(73.58, 7.91, 2.), 21, 2., .1),
    'tower': (102, (13.6, 16.53, 15.49), (18.49, 18.81, 10.64), (45., 14.31, 1.28), (50.1, 18.44, 0.13), 20.65, 5.6, -.31),
}


def position(s, name, frame):
    frames, start, end, target, last, lens, aperture, exposure = SHOTS[name]
    u = (frame - 1) / (frames - 1)
    t = u + .35 * u * (1-u) * (2*u-1)
    cam = s.camera
    cam.location = xyz(start).lerp(xyz(end), t)
    focus = xyz(target).lerp(xyz(last), t)
    direction = focus - cam.location
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = direction.to_track_quat('-Z', 'Y')
    cam.data.lens = lens
    cam.data.dof.focus_distance = direction.length
    if name == 'flower':
        cam.data.dof.focus_distance = (xyz((26.041, 2.534, 1.446))-cam.location).length
        cam.data.dof.focus_distance += .021 * max(0., 1.-u*3.25)**2
    if name == 'night':
        cam.data.dof.focus_distance *= .957
    if name == 'bell':
        cam.data.dof.focus_distance -= .705
    if name == 'statue':
        cam.data.dof.focus_distance -= .18
    if name == 'gallery':
        cam.data.dof.focus_distance *= (.51+.46*t)
    cam.data.dof.aperture_fstop = aperture
    s.view_settings.exposure = exposure
    return cam
