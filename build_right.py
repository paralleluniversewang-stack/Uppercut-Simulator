"""Rebuild the right gauntlet. blender -b --factory-startup -P build_right.py -- --preview"""
import bpy, bmesh, sys, math
from mathutils import Vector as V, Matrix, Euler
from math import pi,sin,cos,sqrt
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parent
scene=bpy.context.scene

def material(name,rgb,metal=.4,rough=.3,emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    c=[(i/255)**2.2 for i in bytes.fromhex(rgb)]+[1]
    p['Base Color'].default_value=c
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=rough
    m.diffuse_color=c
    if emission:
        p['Emission Color'].default_value=c
        p['Emission Strength'].default_value=emission
    return m
gold=material('Sunset','E6A443',.68,.275)
rim=material('Gilded','FFCE72',.76,.214)
bronze=material('Burnished','86501E',.72,.34)
copper=material('Copper','C87D50',.72,.28)
gun=material('Manganese','403941',.63,.335)
tung=material('Temper','302A32',.71,.29)
chrome=material('Bright','C7C6C7',.79,.235)
steel=material('Nickel','777076',.74,.34)
leather=material('Seal','201A21',.14,.59)
black=material('Ink','0F0C14',.25,.42)
led=material('Pulse','EE111B',.18,.29,1.4)
mats=[gold,rim,bronze,copper,gun,tung,chrome,steel,leather,black,led]
verts=[]; faces=[]; slots=[]
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
# A closed loft between an arbitrary number of profiles, with optional
# per-ring trim finishes. All source coordinates are camera-space mm.
def loft(mat,rows,trim={},hollow=False):
    n=len(rows[0]);base=len(verts)
    for row in rows:
        assert len(row)==n
        verts.extend([(x/1000,-z/1000,y/1000) for x,y,z in row])
    for j in range(len(rows) if hollow else len(rows)-1):
        a=base+n*j;b=base+n*((j+1)%len(rows))
        slot=mats.index(trim.get(j,mat))
        for i in range(n):
            k=(i+1)%n
            faces.append((a+i,a+k,b+k,b+i)); slots.append(slot)
    if not hollow:
        a=base+n*(len(rows)-1)
        faces.extend([tuple(range(base+n-1,base-1,-1)),tuple(range(a,a+n))])
        slots.extend([mats.index(mat)]*2)

def profile(n,exponent):
    def pw(v):return math.copysign(abs(v)**(2/exponent),v)
    return [(pw(cos(i*2*pi/n)),pw(sin(i*2*pi/n))) for i in range(n)]
def frame(w,u):
    w=V(w).normalized()
    if abs(w.dot(u))>.95: u=Y
    v=w.cross(u).normalized()
    return v.cross(w),v,w

def form(mat,origin,axis,seq,power=2,n=24,trim={},ref=X):
    u,v,w=frame(axis,ref)
    ring=profile(n,power); origin=V(origin)
    rows=[]
    for row in seq:
        d,dx,dy,rx,ry=row
        p=origin+w*d+dx*u+dy*v
        rows.append([p+x*rx*u+y*ry*v for x,y in ring])
    loft(mat,rows,trim)
def lathe(mat,p,w,seq,n=24,trim={}):
    form(mat,p,w,[(l,0,0,r,r) for l,r in seq],2,n,trim)
def disk(mat,p,w,r,h,b=1.2,n=24,trim={}):
    b=min(r*.35,h*.38,b)
    lathe(mat,p,w,[(0,r-b),(b*.36,r-.29*b),(b,r),(h-b,r),(h-.3*b,r-.3*b),(h,r-b),(h+.035,r-b*1.6)],n,trim)
def fastener(p,w,r=4):
    p=V(p); w=V(w).normalized()
    disk(black,p,w,r*1.25,1.6,.4,16)
    lathe(steel,p,w,[(1,r*.9),(2,r),(2.6,r*.78),(2.7,r*.51)],16,{1:chrome})
    disk(black,p+w*2.45,w,r*.49,.48,.09,6)
def cable(m,pts,r,n=8):
    rows=[];d=V(pts[-1])-V(pts[0]); u=d.orthogonal().normalized()
    for i,p in enumerate(pts):
        d=V(pts[min(i+1,len(pts)-1)])-V(pts[max(0,i-1)])
        u,v,w=frame(d,u)
        rows.append([V(p)+r*(x*u+y*v) for x,y in profile(n,2)])
    loft(m,rows)
def arc(m,p,w,r,a,b,thickness,steps=10):
    u,v,w=frame(w,X)
    cable(m,[V(p)+r*(u*cos(a+(b-a)*i/steps)+v*sin(a+(b-a)*i/steps)) for i in range(steps+1)],thickness)
def outline(points,cut=.23):
    poly=[]
    for i,p in enumerate(points):
        p=V(p); a=p.lerp(V(points[i-1]),cut); b=p.lerp(V(points[(i+1)%len(points)]),cut)
        for j in range(5):
            t=j/4
            poly.append((1-t)**2*a+2*t*(1-t)*p+t*t*b)
    return poly

# Double curvature over the knuckles. Use offset contours to keep the roulade
# of the bright rim, the sharp highlight and the edge shadow separate.
def crown(mat,poly,levels,surface,trim={},cut=.24,hollow=False):
    poly=outline(poly,cut)
    center=sum(poly,V((0,0)))/len(poly)
    loft(mat,[[surface(*(center+(p-center)*k),h) for p in poly] for k,h in levels],trim,hollow)
def dorsal(x,z,h):
    return x,h-.00155*x*x-.00089*(z-55)**2-.047*(z-42),z
def side(s):
    return lambda z,y,h: (s*(h-.00145*(z-67)**2-.0025*(y-5)**2),y,z)
def fillet(h,t,margin=.05):
    return [(1-margin,h),(1,h+t*.23),(1,h+t*.61),(1-margin*.22,h+t*.81),(1-margin*.62,h+t*.96),(1-margin,h+t),(1-margin*1.6,h+t+.2),(.62,h+t+.72),(.26,h+t+1.16),(.075,h+t+1.32)]

def knuckles():
    # Padded palm indexes against each of the four finger pivots.
    form(leather,(0,0,0),Z,[(-37,0,3,84,41),(-19,0,3,110,62),(39,-2,-2,118,76),(84,0,-7,111,81),(130,0,-5,98,76),(159,0,-7,76,67)],3.2,36)
    for i,(x,y,z,w) in enumerate([(-88,34,-14,30),(-29,41,-23,29),(31,37,-13,29),(86,29,2,26)]):
        # Main gold flanges over a resilient graphite underglove.
        stem=(x,y,z)
        form(gun,stem,(0,.91,.35),[(-76,0,9,w*.72,21),(-47,0,0,w,28),(-31,0,0,w*.87,26),(20,0,0,w,32),(40,0,-5,w*.83,27)],3.3,20)
        form(gold,stem,(0,.92,.39),[(-17,0,-7,w-7,28),(-16,0,-6,w-4,33),(-12,0,-5,w-2,37),(3,0,-6,w,38),(24,0,-7,w,39),(33,0,-7,w-3,36),(39,0,-11,w-7,30),(42,0,-12,w-11,23),(43,0,-12,9,12)],3.65,28,{0:bronze,1:rim,5:rim})
        for j in [0,1]:
            form(black if not j else bronze,(x,y-15-j*6,z-6),(0,.92,.39),[(0,0,0,w-2,33),(1,0,0,w-.5,34),(3,0,0,w-1,33),(4,0,0,w-4,30)],3.6,20)
        form(gold,(x,y-43,z-23),(0,.98,-.2),[(-30,0,-9,w-6,22),(-20,0,-6,w-1,26),(-6,0,-4,w,29),(4,0,-5,w,31),(12,0,-4,w-2,30),(15,0,-3,w-5,27),(15.5,0,-3,w-8,23)],3.44,24,{0:bronze,4:rim})
        form(gun,(x,y-95,z+13),(0,-.49,.94),[(-47,0,-4,w*.76,21),(-30,0,0,w-1,25),(4,0,0,w-1,24),(39,0,10,w-4,21),(63,0,24,w-6,20),(72,0,27,w-10,13)],3.05,20)
        form(gold,(x,y-96,z-8),(0,-.44,.95),[(-33,0,-2,w-8,16),(-28,0,-1,w-4,23),(-17,0,0,w,27),(8,0,0,w,29),(21,0,0,w-3,28),(25,0,1,w-6,25)],3.22,24,{1:rim,4:bronze})
        if i in (0,3):
            s=-1 if i==0 else 1
            for py,pz,r in [(-19,-1,16),(-63,-13,12),(-93,19,11)]:
                origin=V((x+s*(w-6),y+py,z+pz))
                disk(black,origin,s*X,r,7,2)
                lathe(steel,origin,s*X,[(6,r*.89),(8,r*.92),(10,r*.75),(11,r*.55)],20,{2:chrome})
                fastener(origin+s*X*10,s*X,r*.38)
    # Backplate sits on top of a deep insulating gasket. Front silhouette
    # follows the skewed row of metacarpals, with the pinky set back.
    pad=[(-112,-32),(-51,-47),(73,-37),(126,-9),(143,60),(111,139),(68,178),(-64,175),(-110,145),(-144,83),(-143,3)]
    crown(tung,pad,fillet(27,53,.08),dorsal,{3:gun,4:steel})
    crown(black,pad,fillet(71,15,.045),dorsal)
    crown(gold,pad,fillet(81,23,.043),dorsal,{0:bronze,1:bronze,2:rim,4:rim})
    inner=[(-115,-24),(-35,-38),(75,-26),(118,0),(123,79),(88,128),(29,151),(-69,133),(-124,94),(-132,6)]
    crown(black,inner,fillet(102,9,.024),dorsal,{3:copper})
    crown(gold,inner,fillet(110,16,.055),dorsal,{0:bronze,2:rim,4:rim})
    crown(bronze,inner,[(.81,126.3),(.814,127.2),(.797,127.2),(.792,126.3)],dorsal,{1:bronze,2:rim},hollow=True)
    for x,z in [(-108,12),(97,14),(-96,87),(92,88),(-26,131)]:
        fastener(dorsal(x,z,123.85),Y,3.7)
    for n,(x,z) in enumerate([(-78,26),(-4,45),(74,58)]):
        p=V(dorsal(x,z,121))
        d=V((.0019*x,1,-.055+.035*n)).normalized()
        disk(black,p,d,33,7,2.2,40)
        lathe(bronze,p,d,[(5,30),(6,32),(8,32),(10,30),(10.9,25)],40,{1:rim,2:gold,3:rim})
        lathe(steel,p,d,[(7,26),(12,29),(14,27),(15,23)],40,{2:chrome})
        lathe(gun,p,d,[(13,25),(15,25),(20,21),(33,13.8),(48,6.6),(60,1.45),(61,.52)],40,{0:tung})
        for a in [0,pi*.5,pi,1.5*pi]:
            arc(black,p+d*10,d,28.4,a+.12,a+1.44,.75,9)

def palm():
    for s in [-1,1]:
        sidewalls=side(s)
        border=[(-21,23),(-6,52),(25,66),(91,64),(152,29),(151,-26),(117,-61),(24,-61),(-15,-39)]
        crown(black,border,fillet(94,36,.056),sidewalls,{2:gun})
        crown(gun,border,fillet(124,14,.048),sidewalls,{2:steel,4:tung})
        channel=[(5,18),(13,41),(28,51),(94,49),(133,20),(126,8),(88,6),(28,2),(11,-5)]
        crown(black,channel,fillet(137,6,.055),sidewalls,{2:steel})
        crown(tung,channel,[(.86,143),(.838,144.5),(.767,144.7),(.76,143)],sidewalls,{1:steel,2:chrome},hollow=True)
        core=[(23,20),(27,29),(34,33),(88,32),(105,22),(86,23),(32,20),(23,13)]
        crown(led,core,fillet(143,1.3,.055),sidewalls)
        # Slotted vents under the charging panel.
        for j in range(7):
            z=36+j*8
            a=V(sidewalls(z,35,144.5));b=V(sidewalls(z+3,38,144.5))
            cable(tung,[a,b],1.2)
        for pt in [(117,-13),(11,1),(108,43)]:
            fastener(sidewalls(*pt,137.8),s*X,4.5)
        p=V((s*114,-14,134));w=s*X
        disk(tung,p,w,39,14,3,32)
        lathe(steel,p,w,[(13,35),(15,37),(17,36),(18,32),(18.3,30)],36,{2:chrome})
        disk(black,p+w*17,w,29,4,1.7,32)
        disk(gun,p+w*20,w,24,5,1.4,32,{2:steel})
        disk(black,p+w*24,w,16,2,1,24)
        fastener(p+w*26,w,10)
        for j in range(6):
            arc(bronze,p+w*21,w,26,j*pi/3+.13,j*pi/3+.96,1.45)
        for j in range(3):
            cable(tung,[sidewalls(21,57+j*4,136),sidewalls(85,57+j*4,136),sidewalls(103,50+j*4,136)],1.4)
def thumb():
    # Thumb coils from thenar base to the folded gold cap. Its long flex
    # housing is backed with ribs and a captive pivot on the outer side.
    p=V((-137,-40,44))
    d=V((-.25,.33,.96)).normalized()
    form(black,p,d,[(-79,29,-24,15,19),(-63,9,-12,24,27),(-41,0,-6,34,38),(-22,0,0,38,43),(26,9,0,25,35),(57,20,0,22,26),(77,33,0,27,25)],2.9,28)
    form(gun,p,d,[(-27,0,-3,32,35),(-25,-2,-1,37,39),(-18,-4,0,39,42),(-10,-3,0,42,43),(18,0,0,41,45),(34,4,0,38,42),(49,11,-2,36,37),(60,21,-5,31,29),(63,26,-5,24,19)],3.34,32,{1:steel,2:chrome,6:steel})
    for j in [-43,-38,-33]:
        form(tung,p,d,[(j,0,-4,34,37),(j+1,-2,-4,36,39),(j+2.5,-2,-4,36,39),(j+3.8,0,-4,34,37)],2.8,24,{1:steel})
    face=[(15,-37),(29,-16),(71,-9),(92,-21),(94,-51),(67,-72),(42,-76),(16,-61)]
    def outer(z,y,h):
        return -h-.15*(z-42)+.003*(z-36)**2+.003*(y+47)**2,y,z
    # Set a chamfered crest into the curved shell rather than a flat band.
    crown(black,face,fillet(162,21,.07),outer,{3:steel})
    crown(gun,face,fillet(181,4,.08),outer,{2:steel,4:tung})
    crown(tung,face,[(.89,185),(.86,186.2),(.83,186.5),(.81,184)],outer,{1:steel},hollow=True)
    for j in range(3):
        a=outer(68+j*5,-61+j*2.5,186.2)
        b=outer(80+j*4,-46+j*3,186.2)
        cable(black,[a,b],1.3)
    for z,y in [(28,-53),(80,-29)]:
        fastener(outer(z,y,185),-X,3.5)
    p2=V((-187,-40,52))
    direction=V((-.986,.067,-.13)).normalized()
    disk(black,p2+X*12,direction,23,16,2,32)
    lathe(steel,p2,direction,[(3,20),(5,22),(8,22),(9,19),(9.5,15)],32,{1:tung,2:chrome})
    disk(tung,p2+direction*9,direction,15,3,1,28)
    fastener(p2+direction*12,direction,7)
    for j in range(3):
        arc(bronze,p2+direction*9.7,direction,17.4,j*2*pi/3+.1,j*2*pi/3+1.94,1.1)
    # Gold collar and the terminal plate
    p=V((-142,-66,-13)); d=V((-.27,.46,.88)).normalized()
    form(gold,p,d,[(-52,29,-16,24,23),(-33,6,-10,35,31),(-23,1,-3,37,38),(-8,-1,-1,40,39),(12,0,0,38,38),(18,0,0,37,37),(20,0,0,34,34),(21,0,0,30,30)],3,36,{0:bronze,2:rim,5:rim,6:bronze})
    form(steel,p,d,[(19,0,0,29,33),(20,0,0,33,35),(25,0,0,34,34),(28,0,0,30,32)],3.1,28,{1:chrome})
    surf=lambda z,y,h: (-h+.006*(z+15)**2+.005*(y+66)**2,y,z)
    shape=[(-30,-75),(-19,-89),(2,-75),(1,-49),(-20,-47)]
    crown(bronze,shape,fillet(170,15,.09),surf,{2:rim})
    crown(tung,[(-27,-74),(-19,-85),(-1,-75),(-3,-53),(-17,-52)],fillet(184,3,.09),surf)
    fastener((-188,-67,-15),-X,4)
    p=V((-90,-105,-52));d=V((.91,-.23,-.31)).normalized()
    form(tung,p,d,[(-63,0,0,22,20),(-32,0,0,32,35),(28,0,0,29,33),(42,0,0,22,25)],2.8,24,ref=Y)
    form(gold,p,d,[(-55,-2,0,25,29),(-53,-2,0,28,32),(-49,-2,0,31,35),(-40,-2,0,35,37),(-11,-3,0,36,39),(10,-2,1,31,35),(26,-2,0,27,34),(37,1,-3,24,28),(43,3,-5,18,21),(47,6,-9,11,13),(48,7,-10,6,6)],2.9,28,{1:rim,2:bronze,6:rim},ref=Y)

def sleeve():
    # Articulated wrist with separated black bellows, metal hoops and
    # narrow strips of luminous material.
    center=V((0,-13,0))
    form(leather,center,Z,[(123,0,0,60,62),(180,0,0,82,80),(250,0,0,95,90),(421,0,-6,99,94),(570,0,-7,96,91)],2.2,32)
    for z,r,h,c,b in [(145,89,16,tung,3),(161,90,9,black,3),(170,95,8,steel,3),(178,102,9,gun,2),(187,107,9,steel,3),(195,110,27,tung,4),(222,109,6,led,2),(228,112,28,gun,4),(256,114,10,steel,2)]:
        disk(c,center+Z*z,Z,r,h,b,48,{4:chrome} if c==steel else {})
    for j in range(14):
        a=j*pi/7; w=V((sin(a),cos(a),0))
        p=center+w*111+244*Z
        form(black,p,w,[(-3,0,0,8,12),(0,0,0,9,12),(2,0,0,8,10)],3.5,12,ref=Z)
        form(led,p,w,[(1,0,0,6,4),(3,0,0,5,3)],3,12,ref=Z)
        fastener(center+206*Z+w*109,w,3.5)
    form(gold,center,Z,[(262,0,0,106,101),(265,0,0,113,109),(279,0,0,124,118),(305,0,0,134,127),(349,0,-3,139,130),(394,0,-5,136,126),(419,0,-7,129,119),(437,0,-7,118,110),(442,0,-7,112,105)],2.48,48,{0:bronze,1:rim,6:rim,7:bronze})
    shield=[(-67,287),(-36,263),(40,263),(72,291),(69,368),(17,418),(-17,418),(-70,368)]
    surf=lambda x,z,h:(x,h-.003*x*x-.0022*(z-330)**2,z)
    crown(bronze,shield,fillet(95,20,.065),surf,{4:rim})
    crown(gold,shield,fillet(112,11,.075),surf,{3:rim})
    for s in (-1,1):
        rib=[(223,18),(276,65),(381,64),(479,21),(491,-13),(463,-56),(271,-53),(239,-32)]
        surf=lambda z,y,h:(s*(h-.0016*(z-353)**2-.002*(y+6)**2),y,z)
        crown(tung,rib,fillet(87,63,.05),surf,{2:steel})
        crown(gold,[(248,26),(290,71),(378,71),(466,32),(413,15),(307,16)],fillet(114,43,.061),surf,{2:rim})
        cable(steel,[(s*130,-2,251),(s*151,-2,313),(s*155,-2,363),(s*138,-2,433)],8,16)
        p=V((s*128,-17,430));w=s*X
        disk(black,p,w,35,17,4,32)
        disk(steel,p+w*13,w,32,11,3,32,{4:chrome})
        disk(tung,p+w*22,w,24,5,2)
        disk(led,p+w*25,w,15,4,2)
    for z,r,h,c in [(437,113,23,gun),(460,111,19,steel),(479,109,10,black),(489,115,44,gold),(532,110,29,tung),(558,105,21,steel)]:
        disk(c,center+Z*z,Z,r,h,3.7,40)

knuckles();palm();thumb();sleeve()
mesh=bpy.data.meshes.new('Articulated plates')
mesh.from_pydata(verts,[],faces)
for m in mats: mesh.materials.append(m)
mesh.polygons.foreach_set('material_index',slots)
mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
mesh.update()
ob=bpy.data.objects.new('Right',mesh)
scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
print('Vertices',len(mesh.vertices),'faces',len(mesh.polygons),flush=True)

def preview():
    axis=Matrix.Rotation(pi/2,4,'X')
    def pose(p,r):
        ob.matrix_world=axis @ Matrix.Translation(p) @ Euler(r,'ZXY').to_matrix().to_4x4() @ axis.inverted()
    pose((.436,-.235,-.65),(.28,.54,-.39))
    bpy.ops.object.camera_add(location=(0,0,0),rotation=(pi/2,0,0))
    scene.camera=bpy.context.object
    scene.camera.data.sensor_fit='VERTICAL'
    scene.camera.data.lens=scene.camera.data.sensor_height/(2*math.tan(math.radians(35)))
    scene.camera.data.clip_start=.01
    scene.camera.data.display_size=.05
    scene.world=bpy.data.worlds.new('Overcast')
    scene.world.use_nodes=True
    tree=scene.world.node_tree
    bg=tree.nodes['Background']
    bg.inputs['Color'].default_value=(.41,.51,.63,1)
    img=Path(bpy.utils.resource_path('LOCAL'))/'datafiles/studiolights/world/courtyard.exr'
    if img.exists():
        env=tree.nodes.new('ShaderNodeTexEnvironment')
        env.image=bpy.data.images.load(str(img))
        tree.links.new(env.outputs['Color'],bg.inputs['Color'])
        bg.inputs['Strength'].default_value=1.2
    bpy.ops.object.light_add(type='SUN',rotation=(.65,-.75,-.4))
    bpy.context.object.data.energy=3.2
    scene.render.engine='CYCLES';scene.cycles.samples=5
    scene.render.resolution_x=1920;scene.render.resolution_y=1080
    scene.render.use_border=True;scene.render.use_crop_to_border=True
    scene.render.border_min_x=.58;scene.render.border_max_x=1
    scene.render.border_min_y=0;scene.render.border_max_y=.65
    scene.render.filepath=str(out.parent/'tmp'/'right_idle.png')
    bpy.ops.render.render(write_still=True)
    pose((.49,-.02,-.50),(-.29,.18,-.2))
    scene.render.border_min_y=.15;scene.render.border_max_y=.94
    scene.render.filepath=str(out.parent/'tmp'/'right_open.png')
    bpy.ops.render.render(write_still=True)

def occlusion(samples=22):
    from mathutils.bvhtree import BVHTree
    from random import Random
    random=Random(333)
    tree=BVHTree.FromPolygons(verts,faces)
    values=[]
    rays=[(sqrt((i+.5)/samples),sqrt(1-(i+.5)/samples),i*2.399963) for i in range(samples)]
    for vert in mesh.vertices:
        n=vert.normal
        u=n.orthogonal().normalized()
        v=n.cross(u)
        start=vert.co+n*.00032
        acc=0
        rot=random.random()*6.283
        for r,z,angle in rays:
            d=n*z+u*(r*cos(angle+rot))+v*(r*sin(angle+rot))
            dist=tree.ray_cast(start,d,.034)[3]
            if dist is not None: acc+=1-dist/.034
        values.append(max(.16,1-acc*1.16/samples))
    adjacency=[[] for v in mesh.vertices]
    for e in mesh.edges:
        a,b=e.vertices
        if (mesh.vertices[a].co-mesh.vertices[b].co).length<.018:
            adjacency[a].append(b);adjacency[b].append(a)
    colors=mesh.color_attributes.new(name='Shade',type='BYTE_COLOR',domain='POINT')
    for i,links in enumerate(adjacency):
        value=(values[i]*4+sum(values[j] for j in links))/(4+len(links))
        colors.data[i].color=(value,value,value,1.)
    print('Contact shading complete',flush=True)

if '--fast' not in sys.argv:
    occlusion()
    for m in mats:
        tree=m.node_tree
        color=tree.nodes.new('ShaderNodeVertexColor');color.layer_name='Shade'
        color.location=(-670,270)
        p=tree.nodes.get('Principled BSDF').inputs
        mix=tree.nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        mix.inputs[1].default_value=p['Base Color'].default_value
        mix.location=(-365,290)
        tree.links.new(color.outputs['Color'],mix.inputs[2])
        tree.links.new(mix.outputs['Color'],p['Base Color'])
    bpy.ops.export_scene.gltf(filepath=str(out/'right.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False)
    bpy.context.preferences.filepaths.save_version=0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active
                sp.shading.color_type='MATERIAL'
                sp.overlay.show_overlays=False
                sp.region_3d.view_distance=1.04
                sp.region_3d.view_location=(0,-.18,0)
                sp.region_3d.view_rotation=Euler((1.08,0,-2.16)).to_quaternion()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'right.blend'),compress=True)
if '--preview' in sys.argv: preview()
