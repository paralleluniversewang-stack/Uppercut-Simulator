"""Keyframed production cameras, blossom motion and the particles in the light."""
from math import sin, cos, tau
from random import Random
from mathutils import Vector
import bpy

from import_set import xyz
from photography import SHOTS, position, optics

UP = Vector((0., 0., 1.))


def animate_branch(joint, end, fps):
    origin = joint.location.copy()
    for f in range(-9, end + 12, 3):
        t = (f-1)/fps
        a = sin(3.01*t-.64) + .27*sin(8.17*t+.7)
        b = cos(2.18*t+.46) + .22*cos(6.61*t)
        joint.location = origin + Vector((.00124*a, .00151*b, .00118*a))
        joint.rotation_euler = (.019*b, .021*a, -.019*b+.023*a)
        joint.keyframe_insert(data_path='location', frame=f)
        joint.keyframe_insert(data_path='rotation_euler', frame=f)


def pollen():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.5)
    grain = bpy.context.object
    grain.name = 'Airborne pollen'
    grain.hide_render = grain.hide_viewport = True
    gold = bpy.data.materials.new('Light | suspended pollen')
    shader = gold.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.74, .48, .22, 1.)
    shader.inputs['Emission Color'].default_value = (1., .58, .26, 1.)
    shader.inputs['Emission Strength'].default_value = 1.18
    gold.cycles.emission_sampling = 'NONE'
    grain.data.materials.append(gold)
    return grain


# Count, near and far distribution in the camera frustum, minimum height,
# particle diameter. Petals flutter at terminal velocity in a small crosswind.
DRIFT = {
    'hero': (183, 1.73, 8.2, .92, .024),
    'eaves': (54, 1.37, 3.28, 1., .018),
    'paving': (72, 1.4, 4.8, .92, .019),
    'zenith': (67, 3.3, 11., 1., .024),
    'gallery': (32, 3.1, 12., 5.79, .019),
    'statue': (87, 1.63, 8.4, 5.88, .024),
    'bell': (68, .86, 2.11, .15, .0022),
    'night': (43, .93, 2.7, 2., .0023),
    'screen': (134, 1.6, 10.21, 2., .004),
}


def scatter(stage, name, first, fps, layer, seed, dust):
    if name not in DRIFT:
        return
    n, near, far, base, size = DRIFT[name]
    frames = SHOTS[name][0]
    mid = first + (frames - 1) * .5
    cam = position(stage, name, frames*.5)
    r = cam.rotation_quaternion
    loc = cam.location.copy()
    axis = r @ Vector((0, 0, -1))
    right = r @ Vector((1, 0, 0))
    vertical = r @ Vector((0, 1, 0))
    width = cam.data.sensor_width / cam.data.lens
    tiny = size < .01
    template = dust if tiny else seed
    group = bpy.data.collections.new('Breeze | ' + name)
    layer.children.link(group)
    rng = Random('spring-24-' + name)

    for i in range(n):
        depth = rng.uniform(near, far)
        span = depth*width
        point = loc + axis*depth + right*rng.uniform(-.74,.74)*span
        point += vertical*rng.uniform(-.394,.424)*span
        if point.z < base-.52:
            continue
        radius = size*rng.uniform(.61, 1.28)
        a, b, c = (rng.random()*tau for _ in range(3))
        speed = rng.uniform(.38,.86)
        flutter = rng.uniform(4.2,8.71)
        turn = rng.uniform(-4.1,4.1)
        scale = rng.uniform(.75,1.24)
        p = bpy.data.objects.new('Mote' if tiny else 'Petal', template.data)
        group.objects.link(p)
        p.scale = (radius*scale,radius,radius)
        # Only evaluate for this shot. Handles outside the cut allow a
        # continuous shutter even on the first and last exposed frame.
        for f, hidden in ((first-3,True), (first-2,False),
                          (first+frames+1,False), (first+frames+2,True)):
            p.hide_render = p.hide_viewport = hidden
            p.keyframe_insert(data_path='hide_render', frame=f)
            p.keyframe_insert(data_path='hide_viewport', frame=f)
        for k in range(-6,frames+8,3 if not tiny else 6):
            t = (first+k-mid)/fps
            if tiny:
                v = right*(.089*t+.063*sin(t*1.62+a)) + UP*(.028*t+.042*cos(2.1*t+b))
            else:
                v = right*(speed*.74*t+.087*sin(t*flutter+a)+.19*sin(1.75*t))
                v -= UP*(speed*t+.049*cos(t*flutter+b))
                v += axis*(.135*sin(2.45*t+c)+.05*t)
                p.rotation_euler = (a+1.18*sin(t*flutter+b), b+turn*t, c+turn*.5*t+.48*cos(t*flutter))
                p.keyframe_insert(data_path='rotation_euler',frame=first+k)
            p.location = point+v
            p.location.z = max(p.location.z,base+.002)
            p.keyframe_insert(data_path='location',frame=first+k)


def timeline(s, shots, layer, branch, seed):
    fps = s.render.fps
    seed.hide_viewport = seed.hide_render = True
    dust = pollen()
    now = 1
    board = []
    for name in shots:
        length = SHOTS[name][0]
        cam = optics(s)
        cam.name = 'Camera | ' + name
        cam.data.name = name
        previous = None
        for f in sorted({*range(-5, length+9, 4), 1, length}):
            position(s, name, f)
            if previous and previous.dot(cam.rotation_quaternion) < 0:
                cam.rotation_quaternion.negate()
            previous = cam.rotation_quaternion.copy()
            cam.keyframe_insert(data_path='location', frame=now+f-1)
            cam.keyframe_insert(data_path='rotation_quaternion', frame=now+f-1)
            cam.data.keyframe_insert(data_path='dof.focus_distance',frame=now+f-1)
        for f in (now, now+length-1):
            s.view_settings.keyframe_insert(data_path='exposure',frame=f)
        scatter(s, name, now, fps, layer, seed, dust)
        board.append(dict(name=name, first=now, frames=length, camera=cam.name))
        now += length
    for cut in board:
        marker = s.timeline_markers.new(cut['name'], frame=cut['first'])
        marker.camera = bpy.data.objects[cut['camera']]
    s.frame_start, s.frame_end = 1, now-1
    animate_branch(branch, now, fps)
    s.frame_set(1)
    return board
