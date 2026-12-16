"""Binary mesh reader. Resolve Three instances and a right-handed Y-up basis once."""
from pathlib import Path
import json
import bpy
import numpy as np
from mathutils import Vector
from surfaces import material

DTYPES = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Float32Array': '<f4',
          'Int16Array': '<i2', 'Uint8Array': 'u1', 'Float64Array': '<f8'}
BASIS = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], dtype='f')


def xyz(p):
    return Vector((p[0], -p[2], p[1]))


def transform(m):
    return np.array(m, 'f').reshape((4, 4)).T


def make_mesh(name, v, triangles, pigment=None, uv=None, normals=None, collection=None):
    m = bpy.data.meshes.new(name)
    m.vertices.add(len(v))
    m.vertices.foreach_set('co', np.asarray(v, dtype='f', order='C').ravel())
    m.loops.add(triangles.size)
    m.loops.foreach_set('vertex_index', np.asarray(triangles, dtype='i', order='C').ravel())
    m.polygons.add(triangles.size // 3)
    m.polygons.foreach_set('loop_start', np.arange(0, triangles.size, 3, dtype='i'))
    m.update(calc_edges=True)
    if uv is not None:
        layer = m.uv_layers.new(name='Surface', do_init=False)
        layer.uv.foreach_set('vector', np.asarray(uv[triangles], dtype='f', order='C').ravel())
    if pigment is not None:
        attr = m.color_attributes.new(name='Pigment', type='FLOAT_COLOR', domain='POINT')
        attr.data.foreach_set('color', np.asarray(pigment, dtype='f', order='C').ravel())
    if normals is not None:
        m.polygons.foreach_set('use_smooth', np.ones(len(triangles), dtype=bool))
        m.normals_split_custom_set_from_vertices(np.ascontiguousarray(normals, dtype='f'))
    obj = bpy.data.objects.new(name, m)
    (collection or bpy.context.scene.collection).objects.link(obj)
    return obj


def import_stage(folder):
    folder = Path(folder).resolve()
    model = json.loads((folder / 'scene.json').read_text('utf8'))
    data = np.memmap(folder / 'data.bin', mode='r', dtype='u1')
    if data.size != model['length']:
        raise RuntimeError('Incomplete scene export')
    materials, districts = {}, {}
    for item in model['meshes']:
        desc = model['materials'][item['mat']]
        name = item['name']
        # Suppress fake light pools, additive glows and soft shadows. The
        # actual geometry and source positions generate them in the render.
        if desc['opacity'] < .99 or name in ('灌木投影', 'Shingle contact on gravel'):
            continue
        if name not in districts:
            bucket = bpy.data.collections.new(name)
            bpy.context.scene.collection.children.link(bucket)
            districts[name] = bucket
        if item['mat'] not in materials:
            materials[item['mat']] = material(desc, item, folder, model['finishes'])

        def read(key):
            offset, size, dtype, channels = item[key]
            x = np.frombuffer(data, DTYPES[dtype], size, offset).reshape((-1, channels))
            if dtype == 'Int16Array':
                x = x.astype('f') / 32767.
            return x

        points = read('position')
        uv = read('uv').copy() if 'uv' in item else None
        if uv is not None and desc.get('map'):
            m = np.array(desc['map']['matrix'], 'f').reshape(3, 3)
            uv = uv @ m[:2, :2] + m[2, :2]
            if not desc['map']['flip']:
                uv[:, 1] = 1. - uv[:, 1]
        faces = (read('index').astype('i') if 'index' in item else np.arange(len(points), dtype='i')).reshape(-1, 3)
        local = transform(item['matrix'])
        copies = item.get('copies')
        if copies:
            instance = np.array(copies, 'f')
            matrices = local @ instance[:, :16].reshape(-1, 4, 4).transpose(0, 2, 1)
        else:
            matrices = local[None]
        colors = None
        if copies or 'color' in item:
            colors = np.ones((len(matrices), len(points), 4), 'f')
            if 'color' in item:
                c = read('color')
                colors[:, :, :c.shape[1]] = c
            if copies:
                colors[:, :, :3] *= instance[:, None, 16:19]
            colors = colors.reshape(-1, 4)
        rotation = BASIS @ matrices[:, :3, :3]
        translation = (BASIS @ matrices[:, :3, 3:4]).transpose(0, 2, 1)
        v = (points @ rotation.transpose(0, 2, 1) + translation).reshape(-1, 3)
        normals = None
        if 'normal' in item:
            normals = (read('normal') @ np.linalg.pinv(rotation)).reshape(-1, 3)
            normals /= np.maximum(1e-7, np.linalg.norm(normals, axis=1, keepdims=True))
        if copies:
            if uv is not None:
                uv = np.tile(uv, (len(matrices), 1))
            faces = (faces[None] + np.arange(len(matrices), dtype='i')[:, None, None] * len(points)).reshape(-1, 3)
        obj = make_mesh(name, v, faces, colors, uv, normals, districts[name])
        obj.data.materials.append(materials[item['mat']])
        if desc['name'] == 'washi':
            obj.visible_shadow = False
        if name == '樱花':
            obj.visible_diffuse = False
    print('SET:', len(districts), 'collections,', len(materials), 'shaders', flush=True)
    return model
