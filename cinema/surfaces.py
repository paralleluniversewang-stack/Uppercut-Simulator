"""Build physically lit materials from the same scans, tints and sign atlases."""
import bpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class Graph:
    def __init__(self, tree):
        self.tree = tree
        self.nodes = tree.nodes
        self.nodes.clear()
        self.rows = {}

    def node(self, kind, x, label=''):
        n = self.nodes.new('ShaderNode' + kind)
        n.location = (x * 246, self.rows.get(x, 0))
        self.rows[x] = n.location.y - (440 if kind == 'TexImage' else 296)
        if label:
            n.label = label
        return n

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        elif value is not None:
            socket.default_value = value

    def mix(self, mode, a, b, factor=1., x=-2):
        n = self.node('MixRGB', x)
        n.blend_type = mode
        for i, v in enumerate([factor, a, b]):
            self.put(n.inputs[i], v)
        return n.outputs[0]

    def math(self, op, a, b, x=-2):
        n = self.node('Math', x)
        n.operation = op
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        return n.outputs[0]

    def noise(self, scale, detail, roughness=.62, vector=None, x=-6):
        node = self.node('TexNoise', x)
        self.put(node.inputs['Vector'], vector)
        node.inputs['Scale'].default_value = scale
        node.inputs['Detail'].default_value = detail
        node.inputs['Roughness'].default_value = roughness
        return node.outputs['Fac']

    def ramp(self, source, stops, x=-4):
        n = self.node('ValToRGB', x)
        r = n.color_ramp
        r.elements.remove(r.elements[1])
        for i, (pos, color) in enumerate(stops):
            e = r.elements.new(pos) if i else r.elements[0]
            e.position = pos
            if isinstance(color, (int, float)):
                color = [color] * 3
            e.color = (*color, 1.)
        self.put(n.inputs['Fac'], source)
        return n.outputs[0]

    def image(self, path, srgb=False, vector=None, box=False, x=-6):
        n = self.node('TexImage', x, path.stem)
        n.image = bpy.data.images.load(str(path), check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
        n.interpolation = 'Linear'
        if box:
            n.projection = 'BOX'
            n.projection_blend = .27
        self.put(n.inputs[0], vector)
        return n

    def normal(self, source, power):
        n = self.node('NormalMap', -2)
        n.inputs['Strength'].default_value = power
        self.put(n.inputs['Color'], source)
        return n.outputs[0]


def weather(g, kind, rgb, rough, normal, params, name):
    # World space irregularities run through adjacent faces without
    # stretching the UV timber grain. Distances are relative to one metre.
    point = g.node('NewGeometry', -8).outputs['Position']
    scale = {'metal': 6.8, 'stone': 1.36, 'tile': 2.5, 'wall': 1.8, 'bark': 3.2}.get(kind, 2.7)
    variation = g.noise(scale, 6., .665, point)
    fine = g.noise(107. if kind in ['metal', 'wood'] else 64., 3., .58, point)
    mottling = g.ramp(variation, [(.22, (.52, .45, .42)), (.44, .77), (.69, 1.33)])
    rgb = g.mix('MULTIPLY', rgb, mottling, .51)
    if kind == 'metal':
        stain = g.noise(29., 5., .73, point)
        ox = g.mix('MIX', variation, stain, .38)
        verdigris = g.ramp(ox, [(.35, .89), (.428, .42), (.492, 0.)])
        rgb = g.mix('MIX', rgb, (.066, .156, .128, 1.), verdigris)
        rough = g.ramp(ox, [(.315, .76), (.441, .49), (.60, .258), (.74, .42)])
    elif kind in ['paving', 'stone', 'tile', 'boards']:
        # Just after a shower, the stone joints and some planks are damp.
        wet = g.noise(.94, 6., .64, point)
        film = g.ramp(wet, [(.27, .97), (.457, .91), (.57, .11), (.68, .015)])
        weight = {'paving': .88, 'stone': .50, 'tile': .53, 'boards': .34}[kind]
        film = g.math('MULTIPLY', film, weight)
        rough = g.mix('MIX', rough, (.126, .126, .126, 1.), film)
        rgb = g.mix('MULTIPLY', rgb, (.51, .553, .59, 1.), film)
        g.put(params['Coat Weight'], film)
        params['Coat Roughness'].default_value = .146
    elif kind in ['wood', 'bark']:
        rough = g.mix('MIX', rough, variation, .36)
        rgb = g.mix('MULTIPLY', rgb, (.9, .921, .971, 1.))
    elif kind == 'wall':
        stains = g.ramp(variation, [(.33, .893), (.52, 1.), (.7, 1.069)])
        rgb = g.mix('MULTIPLY', rgb, stains)
    if kind in ['metal', 'wood', 'paving', 'tile', 'wall', 'boards']:
        bevel = g.node('Bevel', -1)
        bevel.samples = 3
        bevel.inputs[0].default_value = .005 if kind in ('metal', 'boards', 'tile') else .012
        g.put(bevel.inputs['Normal'], normal)
        normal = bevel.outputs[0]
    micro = g.node('Bump', -1)
    micro.inputs['Distance'].default_value = .0018 if kind in ['metal', 'wood'] else .0045
    micro.inputs['Strength'].default_value = .41 if kind != 'metal' else .28
    g.put(micro.inputs['Height'], fine)
    g.put(micro.inputs['Normal'], normal)
    return rgb, rough, micro.outputs[0]


def material(desc, mesh, folder, library):
    name = mesh['name']
    surface = desc.get('surface')
    surface = {'盘龙铜钟': 'metal', '朱漆撞木': 'wood', '钟绳': 'boards',
               'Veined garden boulders': 'stone'}.get(name, surface)
    kind = surface or desc.get('name') or name
    mat = bpy.data.materials.new(kind)
    g = Graph(mat.node_tree)
    out = g.node('OutputMaterial', 2)
    shader = g.node('BsdfPrincipled', 0)
    params = shader.inputs
    base = (*desc.get('base', [1., 1., 1.]), 1.)
    if name == 'Veined garden boulders':
        base = (.207, .194, .192, 1.)
    if 'color' in mesh or mesh.get('copies'):
        source = g.node('VertexColor', -5)
        source.layer_name = 'Pigment'
        rgb = source.outputs['Color']
        if base[:3] != (1., 1., 1.):
            rgb = g.mix('MULTIPLY', rgb, base, x=-4)
    else:
        rgb = base
    rough = desc.get('rough', .71)
    metal = desc.get('metal', 0.)
    emission = 0
    alpha = desc.get('opacity', 1.)
    normal = None
    if surface:
        spec = library[surface]
        rough, metal = spec['rough'], spec.get('metalness', 0.)
        if spec.get('id'):
            def scan(key):
                file = f"{spec['id']}_{key}.jpg"
                path = folder.parent / '2k' / file
                return path if path.is_file() else ROOT / 'surfaces' / file
            vector = None
            box = name == 'Veined garden boulders'
            if box:
                vector = g.node('TexCoord', -8).outputs['Object']
            tex = g.image(scan('Diffuse'), vector=vector, box=box)
            scale = tuple(255 / v for v in spec['mean']) + (1.,)
            pigment = g.mix('MULTIPLY', tex.outputs[0], scale, x=-5)
            rgb = g.mix('MULTIPLY', rgb, pigment, (.37 if surface=='wall' else spec['mix']), x=-3)
            orm = g.image(scan('arm'), vector=vector, box=box)
            channels = g.node('SeparateColor', -5)
            g.put(channels.inputs[0], orm.outputs[0])
            grain = channels.outputs[1]
            micro = g.math('MULTIPLY', grain, .72, x=-4)
            micro = g.math('ADD', micro, .42, x=-3)
            rough = g.math('MULTIPLY', rough, micro, x=-2)
            if not box:
                normal = g.normal(g.image(scan('nor_gl')).outputs[0], spec['normal']*(.47 if surface=='wall' else 1.))
            else:
                bump = g.node('Bump', -2)
                bump.inputs['Strength'].default_value = .55
                bump.inputs['Distance'].default_value = .052
                g.put(bump.inputs['Height'], tex.outputs[0])
                normal = bump.outputs[0]
            if surface in ('wood', 'boards', 'tile', 'metal'):
                params['Coat Weight'].default_value = {'tile': .25, 'wood': .24,
                                                         'boards': .1, 'metal': .18}[surface]
                params['Coat Roughness'].default_value = .28 if surface != 'boards' else .41
        if name == '盘龙铜钟':
            metal, rough = .8, .34
        rgb, rough, normal = weather(g, surface, rgb, rough, normal, params, name)
    else:
        if desc.get('map'):
            img = desc['map']
            tex = g.image(folder / 'maps' / f"{img['id']}.png", img['srgb'])
            rgb = g.mix('MULTIPLY', rgb, tex.outputs['Color'])
            if desc.get('transparent'):
                alpha = g.math('MULTIPLY', tex.outputs['Alpha'], alpha)
        if desc.get('normal'):
            tex = g.image(folder / 'maps' / f"{desc['normal']['id']}.png")
            normal = g.normal(tex.outputs[0], .79)
        if name == '花村城 · 天守阁与悬廊' and desc.get('map'):
            bump = g.node('Bump', -1)
            bump.inputs['Distance'].default_value = .112
            bump.inputs['Strength'].default_value = .66
            g.put(bump.inputs['Height'], tex.outputs[0])
            normal = bump.outputs[0]
            rough = .42
        if name == '樱花':
            image = g.image(folder / 'maps' / f"{desc['alpha']['id']}.png")
            alpha = g.math('GREATER_THAN', image.outputs[0], .37)
            # Pearlescent paper-thin petals in the backlight.
            rgb = g.mix('MIX', rgb, (1., .39, .49, 1.), .26, x=-3)
            params['Sheen Weight'].default_value = .18
            params['Specular IOR Level'].default_value = .22
        elif desc['type'] == 'MeshBasicMaterial':
            if kind == 'washi':
                emission = 2.55
                mat.cycles.emission_sampling = 'NONE'
                fibres = g.noise(174., 5., .72, g.node('TexCoord', -8).outputs['Object'])
                washi = g.ramp(fibres, [(.28, .57), (.63, 1.065)])
                rgb = g.mix('MULTIPLY', rgb, washi, .71)
            elif name == '双龙屏风':
                emission = .275
            elif name == '看板':
                emission = .15
            elif name == '街区灯箱与铺地':
                emission = .44
            elif name not in ('山麓街区', 'Fallen petals'):
                emission = 1.15
    for param, value in [('Base Color', rgb), ('Roughness', rough), ('Metallic', metal),
                         ('Alpha', alpha), ('Normal', normal)]:
        g.put(params[param], value)
    if emission:
        g.put(params['Emission Color'], rgb)
        params['Emission Strength'].default_value = emission
    output = shader.outputs[0]
    if name == '樱花':
        thin = g.node('BsdfTranslucent', 0)
        g.put(thin.inputs[0], rgb)
        inner = g.node('MixShader', 1)
        g.put(inner.inputs[0], alpha)
        g.put(inner.inputs[1], g.node('BsdfTransparent', 0).outputs[0])
        g.put(inner.inputs[2], thin.outputs[0])
        blend = g.node('MixShader', 1)
        g.put(blend.inputs[0], .35)
        g.put(blend.inputs[1], output)
        g.put(blend.inputs[2], inner.outputs[0])
        output = blend.outputs[0]
    g.put(out.inputs['Surface'], output)
    return mat
