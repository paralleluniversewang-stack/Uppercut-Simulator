"""Atmospheric perspective beyond the playable city. Heightfields in metres."""
from math import tau
import bpy
import numpy as np
from import_set import make_mesh
from surfaces import Graph


def relief(rng, u, v):
    # Continuous periodic fBm, high frequency ridges catch the low sun.
    out = 0.
    for i in range(8):
        n = 18 * (2**i)
        key = rng.standard_normal((75,n))
        r, t = u*n, v*(2**i)*.54
        p, q = np.floor(r).astype(int), np.floor(t).astype(int)
        x, y = r-p, t-q
        x, y = x*x*(3.-2.*x), y*y*(3.-2.*y)
        line = lambda k: key[k%75,p%n]*(1-x) + key[k%75,(p+1)%n]*x
        noise = line(q)*(1-y) + line(q+1)*y
        out += (.41**i) * (noise + .52*(1-np.abs(noise)))
    return out


def horizon(stage):
    layer = bpy.data.collections.new('Beyond the city')
    stage.collection.children.link(layer)
    air = bpy.data.materials.new('Light | mountain haze')
    graph = Graph(air.node_tree)
    rgb = graph.node('VertexColor',-2)
    rgb.layer_name = 'Pigment'
    draw = graph.node('Emission',-1)
    graph.put(draw.inputs[0], rgb.outputs[0])
    graph.put(graph.node('OutputMaterial',0).inputs[0],draw.outputs[0])
    air.cycles.emission_sampling = 'NONE'
    rng = np.random.default_rng(1503)
    # Position is in Blender coordinates. A separate radial mesh for each
    # depth isolates the silhouettes from the moving aerial camera.
    rows, cols = 55, 2600
    u, v = np.meshgrid(np.arange(cols)/cols,np.linspace(0.,1.,rows))
    a = u*tau
    wrap = np.angle(np.exp((a+.17)*1j))
    ids = np.arange(rows*cols,dtype='i').reshape(rows,cols)[:-1]
    right = np.roll(ids,-1,axis=1)
    faces = np.stack([ids,ids+cols,right+cols,ids,right+cols,right],axis=-1).reshape((-1,3))
    for i,(d, hue) in enumerate([(121, (.135,.201,.318)),
                                 (177, (.231,.344,.553)),
                                 (263, (.338,.481,.74))]):
        ridge = relief(rng,u,v)
        radius = d*(.642 + .365*v)
        altitude = .044 + .037*i + (.037-.004*i)*ridge
        if i==2:
            foothills = np.clip(np.abs(wrap)/.429,0.,1.)
            angle = np.clip((foothills-.089)/.94,0.,1.)
            # A broad snowy volcanic summit, with channels radiating
            # from the rim to the snow line.
            fan = np.cos(89.*wrap + .53*np.sin(359*wrap) + .93*(1-v))
            strata = (.006*np.sin(wrap*311)+.012*fan+.005*np.sin(587*wrap))
            peak = .215*(1-angle)**2 + .049 + .021*ridge*foothills
            peak += strata*np.minimum(1.,angle*6) + .0023*np.sin(316*wrap)
            altitude = np.maximum(peak, altitude)
        elevation = 13. + d*(altitude - .24*(1-v)**1.45)
        elevation[0,:] = -66.
        coords = np.stack((radius*np.cos(a),radius*np.sin(a),elevation),axis=-1)
        radial = np.gradient(coords,axis=0)
        arc = np.roll(coords,-1,axis=1) - np.roll(coords,1,axis=1)
        n = np.cross(radial,arc)
        n /= np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-8)
        incident = np.clip(n@np.array((-.74,.47,.498)),0.,1.)
        scatter = np.clip((elevation-5)/d,-.125,.24)
        light = np.stack([.245*incident,.177*incident,.131*incident],axis=-1)
        color = np.array(hue)+light*.6 - scatter[:,:,None]*.36
        if i==2:
            summit = ((elevation-13.)/d - .173 + strata*.72 + ridge*.009)
            snow = np.clip(summit*95.,0.,1.)*np.clip(3.-foothills*6,0.,1.)
            color += snow[:,:,None]*(.105 + light*4.61)
        color = np.column_stack([color.reshape((-1,3)),np.ones(rows*cols)])
        obj = make_mesh('Distant ridge %02d' % i, coords.reshape((-1,3)),
                        faces, color, collection=layer)
        obj.data.materials.append(air)
        obj.visible_diffuse = obj.visible_shadow = obj.visible_volume_scatter = False
        obj.visible_transmission = False
