"""Blender 5.3, run in background. Model units below are camera-space mm.
The two exported elbow pivots are at the origin, +Z toward the shoulder.
"""
from pathlib import Path
import bpy, bmesh
from math import pi, sin, cos, exp, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).parent
scene = bpy.context.scene
tau = 2*pi

def material(name, hexcol, metal, roughness, emissive=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    col = [(i/255.)**2.2 for i in bytes.fromhex(hexcol)]+[1.]
    mat.diffuse_color = col
    p = mat.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = col
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = roughness
    if emissive:
        p['Emission Color'].default_value = col
        p['Emission Strength'].default_value = emissive
    return mat

skin = material('Umber','47241C',.01,.52)
cloth = material('Crimson','971927',.06,.58)
hems = material('Vermilion','520D1A',.06,.55)
gold = material('Sunset','E6A443',.68,.275)
trim = material('Gilded','FFCE72',.76,.214)
copper = material('Burnished','86501E',.72,.34)
alloy = material('Nickel','777076',.74,.34)
seal = material('Seal','201A21',.14,.59)
steel = material('Temper','302A32',.71,.29)
dark = material('Ink','0F0C14',.25,.42)
light = material('Signal','F53412',.1,.23,1.9)

verts, faces, slots, mats = [], [], [], []
def loft(rows, color, edges=None, closed=False):
    """Loft round profiles, with an optional second closure for cuffs."""
    start = len(verts)
    n = len(rows[0])
    for row in rows:
        assert len(row)==n
        verts.extend((x*.001,-z*.001,y*.001) for x,y,z in row)
    for j in range(len(rows)-1+closed):
        a=start+j*n
        b=start+((j+1)%len(rows))*n
        mat = (edges or {}).get(j,color)
        if mat not in mats: mats.append(mat)
        for i in range(n):
            nxt=(i+1)%n
            faces.append((a+i,a+nxt,b+nxt,b+i))
            slots.append(mats.index(mat))
    if not closed:
        end=start+(len(rows)-1)*n
        faces.extend([tuple(range(start+n-1,start-1,-1)),tuple(range(end,end+n))])
        slots.extend([mats.index(color)]*2)

def emit(name):
    data = bpy.data.meshes.new(name+' mesh')
    data.from_pydata(verts,[],faces)
    for m in mats: data.materials.append(m)
    data.polygons.foreach_set('material_index',slots)
    data.polygons.foreach_set('use_smooth',[True]*len(faces))
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.update()
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    tree=BVHTree.FromPolygons(verts,faces)
    colors=data.color_attributes.new(name='Shade',type='BYTE_COLOR',domain='POINT')
    rays=[]
    for j in range(10):
        h=sqrt((j+.7)/10)
        r=sqrt(1-h*h)
        rays.append(Vector((cos(2.4*j)*r,sin(2.4*j)*r,h)))
    for v in data.vertices:
        pos = v.co + v.normal*.0005
        q = v.normal.to_track_quat('Z','Y')
        ao = 0
        for ray in rays:
            hit=tree.ray_cast(pos,q@ray,.034)
            if hit[0] is not None:
                ao += 1-hit[-1]/.034
        shade=(1-.062*ao)**1.65
        colors.data[v.index].color=(shade,shade,shade,1.)
    print(name,len(verts),'vertices',len(faces),'polygons',flush=True)
    verts.clear();faces.clear();slots.clear();mats.clear()
    return obj

def curve(rows,n=4):
    samples=[]
    for a in range(len(rows)-1):
        A=rows[max(0,a-1)]
        B,C=rows[a:a+2]
        D=rows[min(a+2,len(rows)-1)]
        for i in range(n):
            t=i/n
            samples.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+
                 (3*b-a-3*c+d)*t*t*t) for a,b,c,d in zip(A,B,C,D)))
    return samples+[rows[-1]]

def body(c,profile,left=False):
    rows=[]
    # Separate biceps, triceps and deltoid masses. The grooves fade out
    # toward the elbow and towards the rounded end of the shoulder.
    for z,rx,ry,y in curve(profile):
        row=[]
        for i in range(56):
            a=tau*i/56
            p=exp(-((z-171)/100)**2)
            q=exp(-((z-296)/65)**2)
            w=a+.25*sin(z*.012)
            lift=0
            if left:
                lift=p*(4.5*cos(w*3+.4)+1.3*sin(7*w)-6*exp(-(sin(w+.42)*5)**2))
                lift+=q*(5*cos(2*w)+2.4*cos(4*w))
                lift-=5*exp(-((z-245-27*cos(a))/14)**2)
            row.append(((rx+lift)*cos(a),y+(ry+lift)*sin(a),z))
        rows.append(row)
    loft(rows,c)

def collar(c,z,r,h,b=2,edge=None,detail=48):
    loft([[(radius*cos(i*tau/detail),radius*sin(i*tau/detail),z+d) for i in range(detail)]
        for d,radius in [(0,r-2*b),(0,r-b),(.35*b,r-.28*b),(b,r),(h-b,r),
                          (h-.29*b,r-.3*b),(h,r-b),(h,r-2*b)]],c,edge)

def wrap(z0,w,r1,r2,skew,twist,c=cloth):
    rings=[]
    for t,p in [(0,-10),(.005,-2),(.045,0),(.14,1.25),(.35,.65),(.63,1.4),
                (.84,.7),(.95,.95),(.99,.1),(1,-1),(1,-11)]:
        row=[]
        for i in range(56):
            a=tau*i/56
            z=z0+w*t+skew*cos(a+twist)+1.35*sin(3*a+twist)
            r=r1*(1-t)+r2*t+p+.72*sin(5*a+.046*z)+.5*sin(10*a+.4*t)
            row.append((r*cos(a),r*sin(a),z))
        rings.append(row)
    loft(rings,c,{0:hems,8:hems,9:hems},True)

body(skin,[(-55,1,2,0),(-50,34,29,0),(-31,67,58,-2),(-4,80,76,-1),
    (22,78,73,0),(52,67,69,1),(77,67,73,2),(104,71,81,4),
    (146,81,95,6),(183,86,97,6),(223,84,90,8),(255,85,88,10),
    (297,91,96,10),(333,90,95,9),(362,78,83,8),(385,57,62,6),
    (396,32,33,5),(400,2,2,4)],True)
for j,(z,w,r1,r2) in enumerate([(-20,31,81,83),(3,27,84,80),(23,25,81,75),
    (41,25,76,76),(58,21,75,79),(72,19,78,82)]):
    wrap(z,w,r1,r2,6.8,j*.31)
for j in range(3):
    wrap(197+j*16,21,110-j*2.8,108-j*2.8,-10.5,.55+j*.24)
left=emit('UpperLeft')

body(seal,[(-75,2,2,0),(-70,29,28,0),(-54,71,68,0),(-31,93,91,0),
    (1,104,101,0),(21,102,98,0),(47,93,89,0),(69,84,81,0),
    (99,84,82,0),(149,97,90,1),(186,99,95,1),(221,95,93,0),
    (265,96,96,0),(310,105,105,0),(345,98,96,0),
    (377,74,71,0),(395,40,37,0),(400,2,2,0)])
# Recessed elbow joint with opposing captive pivot discs.
def pivot(c,s,z,x,r,h,b=1.5,n=36,edge=None,offset=0):
    loft([[(s*(x+d),offset+r0*sin(tau*i/n),z+r0*cos(tau*i/n)) for i in range(n)]
        for d,r0 in [(0,r-b),(.35*b,r-.2*b),(b,r),(h-b,r),
                     (h-.25*b,r-.28*b),(h,r-b),(h+.05,r-b*1.7)]],c,edge)
for side in (-1,1):
    pivot(dark,side,19,74,57,29,4)
    pivot(gold,side,19,97,54,12,3,48,{3:trim,0:copper})
    pivot(steel,side,19,105,43,9,2)
    pivot(alloy,side,19,110,31,6)
    pivot(dark,side,19,113,26,6)
    pivot(light,side,19,117,18,3,.8)
    pivot(steel,side,19,119,14,4,.95)
    pivot(dark,side,19,122,8,2,.4,6)
    for j in range(6):
        a=tau*j/6
        pivot(dark,side,19+47*sin(a),108,3.3,2,.4,8,None,47*cos(a))
for j in range(5):
    collar(steel,53+10*j,93-3*sin(pi*j/4),8,2)
collar(dark,90,98,20,3)
collar(alloy,95,99,5,1)
collar(gold,104,106,23,4,{1:copper,4:trim})
collar(steel,126,104,122,7)
# Rolled edges of the individually suspended biceps armor panels.
def panel(a0,a1,z0,z1,r,belly,c,slope):
    def ring(t,depth,width):
        z=z0+(z1-z0)*t
        radius=r+belly*sin(pi*t)+depth
        points=[]
        for j in range(17):
            a=a0+(a1-a0)*(.5+width*(j/16-.5))
            points.append((radius*cos(a),radius*sin(a),z+slope*(j/16-.5)))
        for j in range(16,-1,-1):
            a=a0+(a1-a0)*(.5+width*(j/16-.5))
            points.append(((r-14)*cos(a),(r-14)*sin(a),z+slope*(j/16-.5)))
        return points
    loft([ring(t,d,w) for t,d,w in [(0,-3,.86),(.012,-1,.932),(.044,0,.987),
          (.1,0,1),(.24,0,1),(.44,0,1),(.64,0,1),(.83,0,1),(.95,0,.99),(.99,-1,.95),(1,-3,.82)]],
          c,{0:copper,1:trim,8:trim,9:copper})

for j in range(8):
    a=j*pi/4
    panel(a-.355,a+.355,129,222,107,7,gold if j%2==0 else steel,(-1)**j*11)
    if j%2==0:
        panel(a-.082,a+.082,145,208,114,2,steel,4)
        panel(a-.035,a+.035,152,191,117,1,light,3)
collar(steel,220,108,14,3)
collar(alloy,231,110,8,2)
collar(gold,238,111,18,3,{1:trim,4:copper})
for j in range(4):
    collar(steel,255+8*j,103,7,2)
collar(dark,282,112,18,3)
collar(copper,288,115,9,2)
collar(gold,296,117,32,5,{1:trim,4:trim})
collar(steel,325,111,20,5)
right=emit('UpperRight')

assert abs(max(-v.co.y for v in left.data.vertices)-.4)<.00001
assert abs(max(-v.co.y for v in right.data.vertices)-.4)<.00001
bpy.ops.export_scene.gltf(filepath=str(out/'upperarms.glb'),export_format='GLB',
                          export_yup=True,export_vertex_color='ACTIVE',export_cameras=False)
left.location.x=-.17
right.location.x=.17
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.shading.color_type='MATERIAL'
            sp.overlay.show_overlays=False
            sp.region_3d.view_distance=1.02
            sp.region_3d.view_location=(0,-.16,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'upperarms.blend'),compress=True)
