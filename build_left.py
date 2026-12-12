"""Make an editable pair of arms from the supplied game capture. blender -b -P build_left.py -- --preview"""
import bpy, bmesh, math, sys
from mathutils import Vector as V, Euler
from math import pi, sin, cos
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).parent
sc=bpy.context.scene

def mat(name, hx, metal=.15, rough=.36, glow=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    col=[(c/255)**2.2 for c in bytes.fromhex(hx)]+[1.]
    p['Base Color'].default_value=col
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=rough
    if glow:
        p['Emission Color'].default_value=col
        p['Emission Strength'].default_value=glow
    m.diffuse_color=col
    return m
# Build in millimetres in camera axes. Join components per arm after beveling.
def mesh(col,verts,faces,b=1,seg=2):
    f=bmesh.new()
    v=[f.verts.new((side*x*size,-z*size,y*size)) for x,y,z in verts]
    for face in faces: f.faces.new([v[i] for i in face])
    bmesh.ops.recalc_face_normals(f,faces=list(f.faces))
    if b:
        bmesh.ops.bevel(f,geom=list(f.edges),offset=b*size,segments=seg,affect='EDGES',clamp_overlap=True)
    for face in f.faces:
        face.material_index=mats.index(col); face.smooth=True
    for edge in f.edges:
        if edge.calc_face_angle(0)>.92: edge.smooth=False
    dat=bpy.data.meshes.new('piece'); f.to_mesh(dat); f.free()
    merged.from_mesh(dat); bpy.data.meshes.remove(dat)

def slab(col,rows,b=1,seg=2):
    n=len(rows[0]); cap=(len(rows)-1)*n
    faces=[list(range(n)),list(range(cap,cap+n))]
    for k in range(0,cap,n):
        for i in range(n):
            a=k+i; c=k+(i+1)%n
            faces.append([a,a+n,c+n,c])
    mesh(col,sum(rows,[]),faces,b,seg)

def box(col,p,s,b=2,r=(0,0,0),seg=2):
    m=Euler(r).to_matrix()
    x,y,z=[i*.5 for i in s]
    slab(col,[[V(p)+m@V((i,j,k)) for i,j in [(-x,-y),(x,-y),(x,y),(-x,y)]] for k in [-z,z]],b,seg)

def tube(col,p,axis,r,h,b=1,n=16):
    w=V(axis).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    circle=[V(p)+r*(u*cos(2*pi*i/n)+v*sin(2*pi*i/n)) for i in range(n)]
    slab(col,[[x+w*d for x in circle] for d in [-h/2,h/2]],b,1)

def rod(col,a,c,r):
    tube(col,(V(a)+V(c))/2,V(c)-V(a),r,(V(a)-V(c)).length,.7,10)
def body(col,profiles,b=2):
    outline=[(-.70,1),(.70,1),(1,.55),(1,-.54),(.66,-1),(-.66,-1),(-1,-.54),(-1,.55)]
    slab(col,[[(x+a*w,y+d*h,z) for a,d in outline] for z,x,y,w,h in profiles],b)
def plate(col,outline,y,h,b=2):
    slab(col,[[(x,j,z) for x,z in outline] for j in [y,y+h]],b)
Y=(0,1,0); X=(1,0,0); Z=(0,0,1)

# Palette sampled from the warm light in the capture, converted to albedo.
gold=mat('Sunset','E3A044',.55,.26)
glint=mat('Gilded','FFD379',.53,.225)
brass=mat('Burnished','915022',.48,.32)
rub=mat('Seal','15121B',.24,.49)
black=mat('Manganese','342E35',.51,.31)
steel=mat('Nickel','726A6C',.62,.28)
silver=mat('Bright','CBC4B0',.64,.23)
pulse=mat('Pulse','E71422',.08,.24,1.2)
red=mat('Signal','FF1325',.08,.28,1.5)
skin=mat('Umber','47241C',.01,.52)
nail=mat('Onyx','271E20',.29,.35)
tape=mat('Binding','ECE0C7',.04,.46)
wrap=mat('Crimson','971927',.06,.58)
seam=mat('Vermilion','520D1A',.06,.55)
mats=[gold,glint,brass,rub,black,steel,silver,pulse,red,skin,nail,tape,wrap,seam]

def rings(col,profile,n=20,b=0):
    slab(col,[[(x+w*cos(i*2*pi/n),y+h*sin(i*2*pi/n),z) for i in range(n)] for z,x,y,w,h in profile],b)
def cone(col,p,sections,n=18):
    x,y,z=p
    slab(col,[[(x+r*cos(i*2*pi/n),y+h,z+r*sin(i*2*pi/n)) for i in range(n)] for h,r in sections])
def bolt(s,x,y,z,r):
    tube(rub,(s*x,y,z),X,r,5,.75,12)
    tube(steel,(s*(x+3),y,z),X,r*.74,4,.7,12)
    tube(black,(s*(x+5),y,z),X,r*.42,1,.2,6)
def sideplate(col,outline,s,x,thick,b=2):
    slab(col,[[(s*q,y,z) for z,y in outline] for q in [x,x+thick]],b)

import mathutils
from mathutils.bvhtree import BVHTree
from math import exp, sqrt

size=.00067
side=-1

def cat(pts,n=3):
    outlist=[]
    for i in range(len(pts)-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        for j in range(n):
            u=j/n
            outlist.append(tuple(y+.5*u*((z-x)+u*(2*x-5*y+4*z-w+u*(-x+3*y-3*z+w))) for x,y,z,w in zip(a,b,c,d)))
    return outlist+[tuple(pts[-1])]

def sweep(col,pts,axis=X,n=16,flatten=1):
    rows=[]
    pts=cat(pts,2)
    for i,(x,y,z,r) in enumerate(pts):
        d=(V(pts[min(i+1,len(pts)-1)][:3])-V(pts[max(i-1,0)][:3])).normalized()
        v=d.cross(V(axis)).normalized(); u=v.cross(d)
        rows.append([V((x,y,z))+r*(u*cos(j*2*pi/n)+v*sin(j*2*pi/n)*flatten) for j in range(n)])
    slab(col,rows,0)

# Axial profiles are used both to shape the arm and to drape each wrap.
profile=[(-24,0,9,52,20),(-5,0,7,78,33),(14,0,7,97,40),(35,0,7,100,44),
  (66,-4,4,96,46),(99,-5,2,85,46),(128,-2,1,73,47),(150,0,0,69,50),
  (170,2,-3,68,51),(192,2,-3,70,54),(214,3,-3,74,58),(250,4,-4,80,65),
  (298,4,-8,92,72),(376,2,-12,103,83),(432,-4,-15,108,93),
  (483,-10,-15,103,91),(540,-11,-16,95,84),(710,-6,-20,85,74)]
smooth=cat(profile,4)
def section(z):
    for i,p in enumerate(smooth[1:]):
        if p[0]>=z:
            t=(z-smooth[i][0])/(p[0]-smooth[i][0])
            return tuple(a+(b-a)*t for a,b in zip(smooth[i][1:],p[1:]))
    return profile[-1][1:]
def exp2(x): return exp(-x*x)
def contour(t,z,expand=0):
    cx,cy,rx,ry=section(z)
    rv=3.8*exp2((z-280)/146)*cos(t*3+z*.005)+1.6*sin(4*t+.018*z)
    x=cx+(rx+expand+rv)*cos(t)
    y=cy+(ry+expand+rv)*sin(t)
    if y>0 and 0<=z<340:
        for x1 in [-70,-21,29,73]:
            path=x1*(.88-.0036*z)+2.8*sin(.03*z+x1)
            y+=4*exp2((x-path)/9)*exp2((z-58)/88)
        y+=3.8*exp2((x+24-.055*z)/7)*exp2((z-192)/82)
        y+=3*exp2((x-34+.095*z)/7)*exp2((z-190)/72)
        y+=3.2*exp2((x+56-.065*z)/9)*exp2((z-255)/72)
    return (x,y,z)
def finger_data(opened):
    data=[(-70,22,0,26,166),(-20,27,-8,25,177),(28,24,-1,23,159),(71,15,15,20,129)]
    for i,(x,y,z,r,length) in enumerate(data):
        spread=[-40,-13,13,39][i]
        if opened:
            points=[]
            for a,b,c in [(-.28,-6,.86),(-.06,1,1),(.04,0,1),(.16,2,.89),(.30,5,.84),(.42,7,.89),(.455,7,.95),(.49,7,.88),(.57,6,.81),(.66,4,.77),(.715,2,.84),(.755,0,.78),(.807,-1,.73),(.87,-3,.72),(.925,-6,.7),(.976,-8,.54),(1,-9,.28),(1.01,-9,.07)]:
                points.append((x+spread*a+.018*length*sin(pi*a),y+b-10*a*a*i/3,z-length*a,r*c))
        else:
            points=[(x+dx*r,y+dy*r,z+dz*r,r*c) for dx,dy,dz,c in [(0,-.04,1.89,.81),(0,.03,.42,1),(0,0,-.13,1),(0,-.28,-.55,.96),(.05,-1.35,-1.34,.91),(.08,-1.96,-1.71,.95),(.1,-2.35,-1.67,.91),(.16,-2.93,-1.17,.82),(.19,-3.35,-.52,.81),(.18,-3.36,-.06,.84),(.2,-3.22,.48,.74),(.18,-2.9,1.12,.72),(.15,-2.76,1.35,.45),(.14,-2.68,1.4,.13)]]
        yield i,x,y,z,r,length,spread,points

def flesh(opened):
    # Slightly arched metacarpals; partially opposing thumb meets index.
    slab(skin,[[contour(j*2*pi/76,z) for j in range(76)] for z in range(-24,640,4)],0)
    for i,x,y,z,r,length,spread,points in finger_data(opened):
        sweep(skin,points,flatten=.92)
    if opened:
        thumb=[(-34,-6,117,22),(-56,-8,88,35),(-81,-11,66,35),(-102,-16,50,31),(-128,-15,36,27),(-140,-13,30,27.8),(-154,-11,21,24),(-169,-10,12,23),(-182,-9,7,22),(-193,-9,4,17),(-199,-10,3,10),(-201,-11,3,4)]
    else:
        thumb=[(-37,-5,121,19),(-55,-14,94,35),(-74,-21,69,41),(-91,-30,42,37),(-107,-37,15,31),(-111,-40,-4,32),(-105,-45,-26,28),(-96,-52,-47,25),(-79,-56,-64,25),(-55,-59,-73,23),(-42,-59,-76,17),(-35,-60,-77,11),(-32,-60,-78,5)]
    sweep(skin,thumb,Y,22)
    # Flexor and extensor masses define a distinct ball of the thumb.
    sweep(skin,[(-22,-15,124,15),(-45,-25,91,30),(-68,-33,59,36),(-81,-40,27,29),(-83,-41,18,12)],Y)
    sweep(skin,[(-30,14,99,5),(-55,16,76,18),(-74,19,50,22),(-80,14,19,15),(-78,10,14,4)],X)
    sweep(skin,[(40,-11,127,13),(50,-27,84,25),(59,-32,45,31),(63,-21,18,17)],X)

def nodemesh(name):
    dat=bpy.data.meshes.new(name+' mesh')
    merged.to_mesh(dat);merged.free()
    for m in mats: dat.materials.append(m)
    ob=bpy.data.objects.new(name,dat)
    sc.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); bpy.context.view_layer.objects.active=ob
    return ob

def finish_skin(ob,opened):
    dat=ob.data
    dat.remesh_voxel_size=size*2.35
    dat.remesh_voxel_adaptivity=0
    bpy.ops.object.voxel_remesh()
    mod=ob.modifiers.new('Carve hand','SMOOTH')
    mod.factor=.68;mod.iterations=6
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for poly in dat.polygons: poly.use_smooth=True;poly.material_index=0
    dat.materials.clear();dat.materials.append(skin)
    for v in dat.vertices:
        x,z,y=v.co/size;x=-x;z=-z
        if z< -27 and y>0 and opened:
            dy=0
            for i,x1,y1,z1,r,l,s,pts in fingers:
                a=(z1-z)/l
                local=(x-x1-a*s)/r
                if abs(local)>1.12:continue
                for q in [.421,.48,.702,.748]:
                    gap=(a-q)*l+2.9*local*local
                    dy+=1.9*exp2(gap/1.65)*exp2(local/.87)
            v.co.z-=size*dy
        if 90<z<184 and y<0:
            v.co.z+=size*sum(1.2*exp2((z-zz-.12*x-3*sin(x*.04))/1.9) for zz in (134,141,154))
    dat.update()
    # Keep the surface smooth without exporting redundant voxels.
    mod=ob.modifiers.new('Economy','DECIMATE')
    mod.ratio=.32
    bpy.ops.object.modifier_apply(modifier=mod.name)

def wrap_band(z0,length,thick,skew,i,cloth):
    count=64
    color=wrap if cloth else tape
    layers=[]
    for q,d in [(0,-5),(0,.1),(.04,.66),(.10,.9),(.2,.82),(.35,1.08),(.51,1.12),(.65,.94),(.8,.99),(.89,.84),(.945,1),(.99,.79),(1,.42),(1,-3)]:
        pts=[]
        for j in range(count):
            t=2*pi*j/count
            z=z0+q*length+skew*cos(t+.32*i)+3.1*sin(t*2+i*.66)
            ripple=sin(8*t+.45*i+q)*cos(3*t+q*3)
            off=2+thick*d+(1.08 if cloth else .39)*ripple
            pts.append(contour(t,z,off))
        layers.append(pts)
    # Make an annular solid with separate rim and lining.
    vertices=sum(layers,[]);faces=[]
    for row in range(len(layers)):
        a=row*count;b=(row+1)*count%len(vertices)
        for j in range(count):
            k=(j+1)%count
            faces.append((a+j,a+k,b+k,b+j))
    mesh(color,vertices,faces,0)
    if cloth and i<8:
        slab(seam,[[contour(t,zz+skew*cos(t+.32*i)+3.1*sin(t*2+i*.66),3.4) for t in [j*pi/32 for j in range(64)]] for zz in [z0-3,z0+length+3]],0)

def nailbed(cx,cy,cz,w,d,tilt,turn,roll=0):
    m=Euler((tilt,turn,roll),'YXZ').to_matrix()
    pts=[]
    for f,dw,dy in [(-1,.68,-2),(-.84,.98,-.6),(-.58,1,0),(.02,.97,.5),(.7,.9,.1),(.9,.67,-.4),(1,.22,-1.1)]:
        pts.append([V((cx,cy,cz))+m@V((w*dw*x,dy+h,d*f)) for x,h in [(-1,-5),(-1,-2.6),(-.86,-1.2),(-.54,-.25),(0,.4),(.54,-.25),(.86,-1.2),(1,-2.6),(1,-5),(.2,-7),(-.2,-7)]])
    slab(nail,pts,.42,2)

def trim(opened):
    for i,x,y,z,r,length,spread,points in fingers:
        # Layered housings aligned with the curved knuckle. The separation
        # between casing and shell catches a fine line of shadow.
        ty=[48,56,53,36][i]
        end=x*.69
        w=r*.84
        def cap(c,h,u,lengthscale,ww):
            profile=[(-18,.66,-8),(-10,.98,-3),(3,1,.8),(21,.97,1),(40,.76,-.7),(53,.58,-3),(64,.29,-6)]
            rows=[]
            for along,f,up in profile:
                p=along/70
                cx=x*(1-p)+end*p;cy=ty+up+h
                wid=ww*f
                if i in [0,3]:cy+=p*6
                pts=[(1,-u*.64),(1,-u*.06),(.79,u*.53),(.48,u*.82),(0,u),(-.48,u*.82),(-.79,u*.53),(-1,-u*.06),(-1,-u*.64),(-.68,-u),(.68,-u)]
                rows.append([(cx+dx*wid,cy+dy,z+along*lengthscale) for dx,dy in pts])
            slab(c,rows,1.5,3)
        cap(rub,-3,8,1.11,w*1.13)
        cap(brass,2,7,1.05,w*1.02)
        cap(gold,6.1,6.8,.953,w)
        cap(glint,12,1.7,.77,w*.45)
        # Brushed shell ridges and black recesses interrupt the cap's broad highlight.
        for s in [-1,1]:
            tx=x+s*w*.49
            az=(end-x)/70-s*.066
            sweep(brass,[(tx-az*5,ty+12.5,z-5,.78),(tx+az*7,ty+13.2,z+7,1.1),(tx+az*20,ty+13.3,z+20,1),(tx+az*36,ty+11.8+(2 if i in [0,3] else 0),z+36,.79)],n=8)
        for sign in [-1,1]:
            tube(black,(x+sign*w*.695,ty+11,z+10),Y,3.1,2.8,.45,12)
            tube(gold,(x+sign*w*.695,ty+12.7,z+10),Y,1.8,.9,.37,6)
        height=[49,52,49,40][i]
        slope=(end-x)/70
        body(rub,[(z+41,x+slope*41,ty-2,9,8),(z+65,x+slope*65,(ty+height)/2,8,7),(z+97,x+slope*97,height-1,5,4)],2)
        body(red,[(z+60,x+slope*60,(ty+height)/2+6.3,3,1.45),(z+87,x+slope*87,height+4.2,2.5,1.2),(z+92,x+slope*92,height+3.8,1.5,1)],.4)
        if opened:
            angle=-math.atan(spread/length)
            cx=x+spread*.9+1.1
            y0=y-5-8*i/3+.65*r
            nailbed(cx,y0+.7,z-length*.9,r*.50,r*.61,-.215,angle)
    if opened:
        nailbed(-178,12.5,9,12,14,.09,1.1)
        center=V((-139,-13,30));axis=V((1,-.094,.55)).normalized()
    else:
        nailbed(-60,-59,-95,14,15,.02,-1.34,1.54)
        center=V((-111,-40,-6));axis=V((-.12,.27,1)).normalized()
    r=28.4 if opened else 32.1
    tube(rub,center,axis,r+1.2,19,1.3,32)
    tube(steel,center,axis,r+2.6,11,1.6,32)
    tube(black,center,axis,r+3.1,5,.7,32)
    for k in [-1,1]:tube(gold,center+axis*6.4*k,axis,r+2,1.8,.3,32)
    body(black,[(113,-34,39,5,4),(126,-33,44,10,6),(168,-30,43,10,6),(182,-29,41,5,4)],1.3)
    box(red,(-31,49,146),(8,3,43),1.35,(.02,.063,.27),3)
    for i,(z,span,skew) in enumerate([(194,15,-7),(232,20,8),(262,17,9)]):
        wrap_band(z,span,4.5,skew,i,False)
    for i in range(10):wrap_band(278+i*28,32,8+1.25*sin(i),11,i,True)
def shade(ob):
    mesh=ob.data
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
    ao=mesh.color_attributes.new(name='Contact',type='BYTE_COLOR',domain='POINT')
    dirs=[]
    n=14
    for j in range(n):
        h=sqrt((j+.3)/n);r=sqrt(1-h*h)
        dirs.append(V((r*cos(2.4*j),r*sin(2.4*j),h)))
    for v in mesh.vertices:
        normal=v.normal
        q=normal.to_track_quat('Z','Y')
        src=v.co+normal*size*.36
        amount=0
        for d in dirs:
            hit=tree.ray_cast(src,q@d,48*size)
            if hit[0] is not None:amount+=(1-hit[-1]/(48*size))
        x=1-.88*amount/n
        ao.data[v.index].color=(x**1.9,x**2.15,x**2.24,1)

for name in ['Left','LeftOpen']:
    opened=name=='LeftOpen'
    fingers=list(finger_data(opened))
    merged=bmesh.new();flesh(opened)
    ob=nodemesh(name)
    finish_skin(ob,opened)
    merged=bmesh.new();trim(opened)
    jewelry=nodemesh(name+' trim')
    mod=jewelry.modifiers.new('Surface','WEIGHTED_NORMAL');mod.keep_sharp=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.ops.object.join()
    print(name,len(ob.data.vertices),len(ob.data.polygons),flush=True)
    if '--fast' not in sys.argv:
        shade(ob)

bpy.ops.export_scene.gltf(filepath=str(out/'left.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_vertex_color='ACTIVE')
from mathutils import Matrix
axis=Matrix.Rotation(pi/2,4,'X')
def pose(name,p,r):
    ob=bpy.data.objects[name]
    ob.matrix_world=axis @ Matrix.Translation(p) @ Euler(r,'ZXY').to_matrix().to_4x4() @ axis.inverted()
    ob.scale*=1.18
pose('Left',(-.334,-.239,-.59),(.23,-.48,.50))
pose('LeftOpen',(-.207,-.197,-.652),(.26,-.41,-.26))
bpy.data.objects['LeftOpen'].hide_set(True)
bpy.data.objects['LeftOpen'].hide_render=True
bpy.ops.object.camera_add(location=(0,0,0),rotation=(pi/2,0,0))
sc.camera=bpy.context.object
sc.camera.data.sensor_fit='VERTICAL'
sc.camera.data.lens=sc.camera.data.sensor_height/(2*math.tan(math.radians(35)))
sc.camera.data.clip_start=.01
sc.camera.data.display_size=.05
sc.world=bpy.data.worlds.new('Cloud')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.41,.51,.63,1)
bpy.ops.object.light_add(type='SUN',rotation=(.65,-.75,-.4))
sun=bpy.context.object
sun.data.energy=3.5
sun.hide_set(True)
sc.render.engine='CYCLES'; sc.cycles.samples=5
sc.render.resolution_x=1920; sc.render.resolution_y=1080
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=bpy.data.objects['Left']
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.overlay.show_overlays=False
            space.region_3d.view_distance=1
            space.region_3d.view_location=(0,.45,-.2)
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=18
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'left.blend'),compress=True)
if '--preview' in sys.argv:
    sc.render.use_border=True;sc.render.use_crop_to_border=True
    sc.render.border_max_x=.54;sc.render.border_max_y=.54
    for n,r in enumerate([.5,-.17]):
        pose('Left',(-.334,-.239,-.59),(.23,-.48,r))
        sc.render.filepath=str(out.parent/'tmp'/('left_%s.png'%n))
        bpy.ops.render.render(write_still=True)
    bpy.data.objects['LeftOpen'].hide_render=False
    bpy.data.objects['Left'].hide_render=True
    sc.render.filepath=str(out.parent/'tmp'/'left_open.png')
    bpy.ops.render.render(write_still=True)
