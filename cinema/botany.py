"""Procedural Prunus clusters, detailed macro branch and wind-driven petals."""
from math import sin, cos, pi, sqrt, tau
from random import Random
import bpy
from mathutils import Vector, Euler
import numpy as np
from import_set import make_mesh, xyz
from surfaces import Graph

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def basis(axis):
    a = axis.normalized()
    u = a.orthogonal().normalized()
    return u, a.cross(u).normalized(), a


class Parts:
    def __init__(self):
        self.v, self.f, self.color = [], [], []

    def pt(self, p, col):
        self.v.append(tuple(p))
        self.color.append((*col, 1.))
        return len(self.v) - 1

    def quad(self, a, b, c, d):
        self.f.extend([(a, b, c), (c, d, a)])

    def tube(self, start, end, r, tip, col, n=6):
        u, v, _ = basis(end - start)
        off = len(self.v)
        for i in range(n):
            radial = cos(i*tau/n)*u + sin(i*tau/n)*v
            self.pt(start + r*radial, col)
            self.pt(end + tip*radial, col)
            a = off + 2*i
            b = off + 2*((i+1) % n)
            self.quad(a, b, b+1, a+1)

    def oval(self, p, axis, length, width, col, sides=8, rings=5):
        u, v, n = basis(axis)
        offset = len(self.v)
        for j in range(rings + 1):
            phi = pi*(j/rings - .5)
            for i in range(sides):
                a = tau*i/sides
                radial = u*cos(a) + v*sin(a)
                self.pt(p + n*(length*sin(phi)) + radial*(width*cos(phi)), col)
                if j:
                    k = offset + j*sides + i
                    l = offset + j*sides + (i+1) % sides
                    self.quad(k-sides, l-sides, l, k)

    def bake(self, name, mat, collection, shade=True):
        if not self.v:
            return None
        ob = make_mesh(name, np.array(self.v, 'f'), np.array(self.f, 'i'),
                       np.array(self.color, 'f'), collection=collection)
        ob.data.materials.append(mat)
        if shade:
            ob.data.polygons.foreach_set('use_smooth', np.ones(len(self.f), dtype=bool))
        return ob


def living_material(name, translucence, micro, sheen=.08):
    mat = bpy.data.materials.new(name)
    g = Graph(mat.node_tree)
    out = g.node('OutputMaterial', 2)
    color = g.node('VertexColor', -5)
    color.layer_name = 'Pigment'
    rgb = color.outputs[0]
    leaf = g.node('BsdfPrincipled', 0)
    g.put(leaf.inputs['Base Color'], rgb)
    leaf.inputs['Roughness'].default_value = .53
    leaf.inputs['Sheen Weight'].default_value = sheen
    leaf.inputs['Specular IOR Level'].default_value = .31
    if micro:
        local = g.node('TexCoord', -8).outputs['Object']
        noise = g.noise(1040. if translucence else 219., 3., .67, local)
        bump = g.node('Bump', -2)
        g.put(bump.inputs['Height'], noise)
        bump.inputs['Distance'].default_value = .000083 if translucence else .00165
        bump.inputs['Strength'].default_value = .39
        g.put(leaf.inputs['Normal'], bump.outputs[0])
        if not translucence:
            patina = g.ramp(noise, [(.22, .45), (.46, .78), (.72, 1.56)])
            g.put(leaf.inputs['Base Color'], g.mix('MULTIPLY', rgb, patina))
    light = leaf.outputs[0]
    if translucence:
        thin = g.node('BsdfTranslucent', 0)
        g.put(thin.inputs[0], rgb)
        mix = g.node('MixShader', 1)
        g.put(mix.inputs[0], translucence)
        g.put(mix.inputs[1], light)
        g.put(mix.inputs[2], thin.outputs[0])
        light = mix.outputs[0]
    g.put(out.inputs[0], light)
    return mat


def blossom(parts, twig, point, axis, radius, rng, pale, detailed=False, near=False):
    u, v, n = basis(axis)
    phase = rng.uniform(0, tau)
    shade = rng.uniform(.88, 1.18)
    cup = rng.uniform(.076, .41)
    root = Vector((.6, .034, .087))
    cream = Vector((.991, .786, .754)).lerp(Vector((1., .19, .34)), 1.-pale)
    if detailed:
        root = Vector((.86, .075, .185))
    steps, rows = (32, 19) if detailed else ((8, 6) if near else (2, 2))
    for i in range(5):
        a = phase + tau*i/5. + rng.uniform(-.082, .082)
        radial, tangent = u*cos(a)+v*sin(a), v*cos(a)-u*sin(a)
        r = radius*rng.uniform(.91, 1.08)
        w = rng.uniform(.49, .61)
        bias = rng.uniform(-.19, .16)
        lip = rng.uniform(-.18, .076)
        origin = len(parts.v)
        for j in range(rows + 1):
            t = j / rows
            for k in range(steps + 1):
                q = k*2 / steps - 1
                dent = .113*max(0., 1.-abs(q)*4.3)*(t ** 5)
                span = (sin((.946*t + .021)*pi) ** .58) * w * (.64+.68*t)
                if not (near or detailed):
                    span = (.042, .55, .32)[j]
                x = .074 + t*(.951-.109*q*q*t) - dent
                y = q*span + .035*sin(t*5+a)
                z = (cup+bias)*t + lip*t*t*t + q*q*t*.139 + q*t*.093
                z += .024*t*sin(q*8+i+4*t)
                if detailed:
                    z += .0042*sin(26*q+2*t)*t
                    vein = max(cos(26.*q + 1.3*sin(3.*t+i) + .48*sin(q*13.)),0.)**4
                    z += .0032*vein*t
                p = point + r*(x*radial+y*tangent+z*n)
                tone = root.lerp(cream, min(1., (.047+t)**.55)) * shade
                tone *= 1. + .056*sin(13*q+2*t) + .051*q*q
                if detailed:
                    tone.y *= 1.-.142*vein*(1.-t**3)
                    tone.z *= 1.-.087*vein*(1.-t**3)
                parts.pt(p, tone)
                if k and j:
                    idx = origin+j*(steps+1)+k
                    parts.quad(idx-steps-2, idx-steps-1, idx, idx-1)
    if near:
        for j in range(9):
            a = phase+j*tau/9.
            radial = u*cos(a)+v*sin(a)
            tip = point+radius*(n*(.31+.12*sin(j*7.))+radial*.22)
            twig.tube(point,tip,radius*.013,radius*.009,(.974,.633,.265),4)
            twig.oval(tip,radial,radius*.038,radius*.023,(1.,.61,.036),4,2)
    if detailed:
        # Sunken pink cup, narrow filaments and paired ochre anthers.
        twig.oval(point, n, radius*.115, radius*.214, (.565, .038, .05), 14)
        for j in range(29):
            a, length = j*2.4, rng.uniform(.215, .446)
            radial = u*cos(a)+v*sin(a)
            tilt = rng.uniform(.091, .356)
            foot = point + radial*(.055*radius)
            mid = point + (n*(length*.65)+radial*tilt*.5)*radius
            end = point + (n*length+radial*tilt)*radius
            twig.tube(foot, mid, radius*.0076, radius*.0068, (.93, .284, .23))
            twig.tube(mid, end, radius*.0068, radius*.0052, (.98, .733, .492))
            twig.oval(end, radial, radius*.033, radius*.018, (1.03, .487, .042), 6, 4)
        for j in range(5):
            a = phase+j*tau/5.
            radial = u*cos(a)+v*sin(a)
            twig.tube(point-radius*n*.125, point+radial*radius*.35,
                      radius*.043, radius*.0012, (.232, .165, .033), 5)


def spray(collection, petals, stems, rng, index, near=False):
    flowers, twigs = Parts(), Parts()
    pale = rng.uniform(.23, .96)
    hub = Vector((0., 0., -.047))
    shade = (.126, .043, .025)
    for j in range(6):
        a = tau*j/6 + rng.uniform(-.35, .35)
        tip = Vector((cos(a), sin(a), rng.uniform(-.25, .66))) * rng.uniform(.066, .181)
        twigs.tube(hub, tip, .0038, .0019, shade, 4)
        for i in range(rng.randrange(3, 6)):
            direction = Vector((rng.uniform(-1., 1.), rng.uniform(-1., 1.),
                                rng.uniform(-.34, 1.))).normalized()
            start = tip.lerp(hub, i*.104)
            p = start + direction*rng.uniform(.017, .068)
            twigs.tube(start, p, .00162, .00108, (.34, .08, .061), 3)
            blossom(flowers, twigs, p, direction, rng.uniform(.028, .048), rng, pale, near=near)
    # One multi-material prototype, many instances. The inherited crown
    # centres keep the branches and the paths through them unchanged.
    count = len(flowers.f)
    off = len(flowers.v)
    flowers.v.extend(twigs.v)
    flowers.color.extend(twigs.color)
    flowers.f.extend((a+off,b+off,c+off) for a,b,c in twigs.f)
    ob = flowers.bake(f'Spray {index:02}', petals, collection)
    ob.data.materials.append(stems)
    indices = np.zeros(len(flowers.f), 'i')
    indices[count:] = 1
    ob.data.polygons.foreach_set('material_index', indices)


def instance_scatter(points, rotation, size, variants, layer, label):
    m = bpy.data.meshes.new(label)
    m.vertices.add(len(points))
    m.vertices.foreach_set('co', np.array(points, 'f').ravel())
    for key, values in [('tilt', rotation), ('extent', size)]:
        field = m.attributes.new(key, 'FLOAT_VECTOR', 'POINT')
        field.data.foreach_set('vector', np.array(values, 'f').ravel())
    obj = bpy.data.objects.new(label, m)
    layer.objects.link(obj)
    tree = bpy.data.node_groups.new(label, 'GeometryNodeTree')
    tree.interface.new_socket(name='Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    tree.interface.new_socket(name='Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    nodes = tree.nodes
    wire = tree.links.new
    coords, dest = nodes.new('NodeGroupInput'), nodes.new('NodeGroupOutput')
    coords.location = (-650, 330)
    dest.location = (290, 100)
    inst = nodes.new('GeometryNodeInstanceOnPoints')
    inst.location = (0, 100)
    coll = nodes.new('GeometryNodeCollectionInfo')
    coll.location = (-520, 80)
    coll.inputs[0].default_value = variants
    coll.inputs['Separate Children'].default_value = True
    coll.inputs['Reset Children'].default_value = True
    wire(coll.outputs[0], inst.inputs['Instance'])
    wire(coords.outputs[0], inst.inputs['Points'])
    inst.inputs['Pick Instance'].default_value = True
    idx = nodes.new('GeometryNodeInputIndex')
    idx.location = (-265, -10)
    wire(idx.outputs[0], inst.inputs['Instance Index'])
    for i,(key, target) in enumerate([('tilt', 'Rotation'), ('extent', 'Scale')]):
        attr = nodes.new('GeometryNodeInputNamedAttribute')
        attr.location = (-280, -140 - i*165)
        attr.data_type = 'FLOAT_VECTOR'
        attr.inputs[0].default_value = key
        wire(attr.outputs[0], inst.inputs[target])
    wire(inst.outputs[0], dest.inputs[0])
    obj.modifiers.new(label, 'NODES').node_group = tree
    return obj


def crowns(layer, twigs, petals):
    rng = Random(33428)
    variants = bpy.data.collections.new('Cherry sprays')
    for i in range(14):
        spray(variants, petals, twigs, rng, i)
    close = bpy.data.collections.new('Cherry sprays | foreground')
    for i in range(6):
        spray(close, petals, twigs, Random(501+i), i, near=True)
    points, rotations, sizes = [], [], []
    near, tilt, span = [], [], []
    for ob in list(bpy.data.collections['樱花'].objects):
        m = ob.data
        src = np.empty(len(m.vertices)*3, 'f')
        m.vertices.foreach_get('co', src)
        quads = src.reshape((-1,4,3))
        centers = quads.mean(axis=1)
        # Distant trees keep their cheap cutouts. Replace individual cards
        # along the camera path with full three-dimensional sprays.
        if centers[:, 1].mean() < -25.:
            continue
        ob.hide_render = True
        ob.hide_viewport = True
        for center, quad in zip(centers, quads):
            angles = (rng.uniform(-2.,2.),rng.uniform(-2.,2.),rng.random()*tau)
            factor = np.linalg.norm(quad[1]-quad[0])*2.42
            if abs(center[0]-30.39)<1.8 and abs(center[1]+4.38)<1.6 and abs(center[2]-5.12)<1.66:
                near.append(center)
                tilt.append(angles)
                span.append([factor]*3)
            else:
                points.append(center)
                rotations.append(angles)
                sizes.append([factor]*3)
    print('STAGE sprays', len(points), 'foreground', len(near), flush=True)
    if near:
        instance_scatter(near, tilt, span, close, layer, 'Eaves | blossom clusters')
    return instance_scatter(points, rotations, sizes, variants, layer, 'Flowering crowns')


MACRO = Vector((26.045, 2.533, 1.446))


def hero_branch(layer, wood, pink):
    petals, twig, rng = Parts(), Parts(), Random(5271)
    anchor = xyz(MACRO)
    joint = bpy.data.objects.new('Spur | breeze', None)
    layer.objects.link(joint)
    joint.location = anchor
    joint.empty_display_size = .028

    def p(x, y, depth=0):
        return Vector((depth, -x, y))

    bark = (.135, .041, .016)
    crimson = (.517, .067, .075)
    bud = (.958, .294, .41)
    trunk = [p(-1., .27, .36), p(-.51, .236, .279), p(-.26, .11, .094),
             p(-.145, .105, .067), p(-.079, .037, .016), p(-.021, .024, .034),
             p(.018, .034, .063), p(.089, .061, .123), p(.165, .02, .17)]
    for j, (a, b) in enumerate(zip(trunk, trunk[1:])):
        r = .016*.789**j
        twig.tube(a, b, r, r*.787, bark, 12)
        twig.oval(a, b - a, r*1.95, r*1.22, (.141, .06, .039), 13, 9)
        twig.tube(a, a+p(-.004, .012, -.003), r*.37, r*.14, (.184, .06, .01), 8)
        for i in range(17):
            spot = a.lerp(b, rng.random())
            u, v, w = basis(b - a)
            rot = rng.random()*tau
            spot += (u*cos(rot)+v*sin(rot))*r*.91
            twig.oval(spot, u*sin(rot)-v*cos(rot), r*.27, r*.053,
                      (.32, .235, .18), 6, 3)
    flowers = [
        (5, p(0., 0., 0.), p(-.07, .21, -1), .0246, .89),
        (4, p(-.039, .009, .008), p(-.52, .29, -.85), .0212, .69),
        (5, p(-.028, -.024, .014), p(.13, -.81, -.6), .02, .86),
        (6, p(.032, -.021, .025), p(.62, -.57, -.73), .021, .91),
        (6, p(.051, .006, .043), p(.79, .24, -.49), .0188, .79),
        (6, p(.021, .021, .018), p(.39, .75, -.73), .0234, .74),
        (4, p(-.071, -.018, -.005), p(.07, -.99, -.41), .019, .82),
        (4, p(-.092, .026, -.02), p(-.1, .48, -1), .024, .89),
        (4, p(-.056, .043, -.015), p(.68, 1., -.29), .0188, .71),
        (7, p(.102, .006, .071), p(-.14, -.24, -1), .0244, .92),
        (7, p(.129, .026, .093), p(.82, .24, -.06), .0215, .79),
        (7, p(.07, .038, .08), p(-.62, .17, -.73), .0242, .59)]
    for src, flower, axis, radius, pale in flowers:
        a = trunk[src]
        b = flower - axis.normalized()*.004
        elbow = a.lerp(b, .52) + p(.003, .004)
        twig.tube(a, elbow, .00112, .00079, crimson, 9)
        twig.tube(elbow, b, .00079, .00091, (.287, .14, .038), 9)
        twig.oval(b, axis, .0049, .003, crimson, 12)
        blossom(petals, twig, flower, axis, radius, rng, pale, True)
    for i, tip in enumerate([p(.056,-.028,-.01), p(-.05,-.017,-.004), p(-.063,-.029,.014),
                              p(.031,-.034,.013), p(.072,.01,.004), p(-.088,.007,-.01)]):
        a = trunk[4 if tip.y>0 else 6]
        n = (tip-a).normalized()
        r = rng.uniform(.004,.0071)
        twig.tube(a,tip,.001,.0008,(.352,.12,.021),9)
        twig.oval(tip, n,r*1.29,r*.81,crimson,14,9)
        petals.oval(tip+n*r*.93,n,r*1.26,r,bud,25,16)
        u,v,_ = basis(n)
        for j in range(5):
            theta = j*tau*.2+i
            d = u*cos(theta)+v*sin(theta)
            side = v*cos(theta)-u*sin(theta)
            elbow = tip+r*(d*.91+n*.84)
            top = tip+r*(d*.73+n*(1.69+.21*sin(theta*5+i)))
            twig.tube(tip-n*.58*r,elbow,r*.325,r*.167,crimson,7)
            twig.tube(elbow,top,r*.166,r*.011,(.339,.136,.043),6)
            petals.oval(tip+r*(n*1.37+d*.51),n,.89*r,.508*r,(.84,.233,.307),16,10)
    for obj in (petals.bake('Sakura | corollas',pink,layer),
                twig.bake('Sakura | stamens, buds and bark',wood,layer)):
        obj.parent = joint
    return joint


def meadow(layer, mat):
    # Green cushions around the original stone lanterns and exposed roots.
    rng = np.random.default_rng(199)
    blades = Parts()
    for x,z,r in [(29.83,6.49,1.64),(29.21,10.161,1.06),(28.81,6.19,.84),
                  (26.19,1.71,.63),(27.121,-1.179,1.45),(29.53,-1.72,.92),
                  (37.,8.83,1.12),(37.47,4.49,.8),(37.3,-3.35,1.34)]:
        for j in range(280):
            a, length = rng.uniform(0,tau), sqrt(rng.random())*r
            base = xyz((x+cos(a)*length,.853,z+sin(a)*length))
            height = rng.uniform(.055,.197)
            tint = Vector((.20,.26,.065))*rng.uniform(.57,1.42)
            for i in range(7):
                rot, h = rng.uniform(0,tau), height*rng.uniform(.56,1.27)
                u = Vector((cos(rot),sin(rot),0))
                w = Vector((-sin(rot),cos(rot),0))*rng.uniform(.002,.007)
                a0 = base+u*rng.uniform(.002,.052)
                mid = a0+u*h*.38+Z*(.68*h)
                end = a0+u*h*.85+Z*h*rng.uniform(.29,1.076)
                k = blades.pt(a0-w, tint*.24)
                blades.pt(a0+w, tint*.24)
                blades.pt(mid+w*.85, tint*.89)
                blades.pt(mid-w*.85, tint*.89)
                blades.pt(end, tint*1.26)
                blades.quad(k,k+1,k+2,k+3)
                blades.f.append((k+3,k+2,k+4))
    blades.bake('Sweet flag | understorey', mat, layer)


def petal(layer, mat):
    geo = Parts()
    for j in range(7):
        y = j/6
        for i in range(9):
            x = i/4-1.
            w = sin(pi*(.03+.94*y))**.61 * (.44+.17*y)
            tip = y - max(0.,1.-abs(x)*3.72)*.102*y**6 - .081*x*x*y
            geo.pt(Vector((x*w,tip-.5,.141*x*x+.171*y*y+.057*sin(4*y)*x)),
                   (.988,.143+y*.527,.295+y*.41))
            if i and j:
                k = j*9+i
                geo.quad(k-10,k-9,k,k-1)
    return geo.bake('Falling petal',mat,layer)


def landscape(scene):
    layer = bpy.data.collections.new('Hanami')
    scene.collection.children.link(layer)
    bark = living_material('Twigs | copper red', 0., True)
    pink = living_material('Petals | silk', .41, True, .14)
    blush = living_material('Petals | distant', .33, False, .083)
    green = living_material('Grass | spring leaf', .24, False)
    crowns(layer, bark, blush)
    joint = hero_branch(layer, bark, pink)
    meadow(layer, green)
    seed = petal(layer, blush)
    return layer, joint, seed
