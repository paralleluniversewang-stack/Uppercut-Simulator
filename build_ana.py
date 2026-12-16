"""Build locally from Blender. A separate Python interpreter with NumPy
generates the surface maps on Windows. Override it with ANA_TEXTURE_PYTHON.
blender -b --factory-startup -t 3 -P build_ana.py
"""
import json, struct, zlib, sys, os
from pathlib import Path
from random import Random
import numpy as np

def encode_png(rgb):
    h,w=rgb.shape[:2]
    px=np.ascontiguousarray(np.clip(rgb,0,255).astype(np.uint8))
    def chunk(name,data):
        return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data))
    return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))
            +chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in px),8))+chunk(b'IEND',b''))

def finish_materials(file):
    """Embed generated weave, grain and painted facial accents as ordinary
    glTF maps. No custom shader or external assets are needed at runtime."""
    raw=file.read_bytes()
    k=20+struct.unpack_from('<I',raw,12)[0]
    gltf=json.loads(raw[20:k])
    data=bytearray(raw[k+8:])
    gltf['images']=[];gltf['textures']=[]
    gltf['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497},
                      {'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
    def texture(name,arr,clamp=False):
        px=encode_png(arr);img=len(gltf['images'])
        gltf['images'].append(dict(name=name,mimeType='image/png',bufferView=len(gltf['bufferViews'])))
        gltf['textures'].append(dict(sampler=int(clamp),source=img))
        gltf['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(px)))
        data.extend(px);data.extend(b'\0'*(-len(data)%4))
        return dict(index=img)
    def mono(a):
        return np.stack((a,a,a),axis=2)
    def normal(a,amount):
        da=(np.roll(a,-1,1)-np.roll(a,1,1))*amount
        db=(np.roll(a,-1,0)-np.roll(a,1,0))*amount
        v=np.stack((-da,-db,np.ones_like(da)),axis=2)
        v=v/np.linalg.norm(v,axis=2)[...,None]
        return 127.5+127.5*v
    rng=Random(718)
    n=256
    ticks=np.arange(n)/n
    xx=ticks[None,:]+np.zeros((n,1));yy=xx.T
    def noise(period):
        x=xx*period;y=yy*period
        u=x.astype(int);v=y.astype(int)
        a=x-u;b=y-v
        grid=np.fromiter((rng.gauss(0.,1.) for _ in range(period**2)),float).reshape((period,period))
        return ((grid[v,u]*(1.-a)+grid[v,(u+1)%period]*a)*(1.-b)+
                (grid[(v+1)%period,u]*(1.-a)+grid[(v+1)%period,(u+1)%period]*a)*b)
    q=2*np.pi
    fibres=noise(241)
    warp=np.sin(q*(xx*73+yy*15)+.21*noise(30))
    fill=np.cos(q*(yy*79-xx*9)+.24*noise(39))
    herring=np.sin(q*(yy*22+abs(np.mod(xx*9,1)-.5)*4))
    cloth=warp*.54+fill*.62+herring*.31+fibres*.5+noise(9)*.31
    canvasMap=texture('Twill weave',mono(237+cloth*14+noise(21)*4))
    canvasBump=texture('Twill relief',normal(cloth,.28))
    grain=noise(119)*.83+fibres*.43+noise(32)*.4
    leatherMap=texture('Worn grain',mono(239+grain*11+noise(8)*7))
    leatherBump=texture('Leather grain',normal(grain,.25))
    etch=np.zeros((n,n))
    for i in range(130):
        x,y=rng.randrange(n),rng.randrange(n)
        t=np.arange(int(8+60*rng.random()**2))
        etch[(y+(t*rng.uniform(-.35,.35)).astype(int))%n,(x+t)%n]=rng.uniform(.12,.66)*np.sin(t*np.pi/len(t))
    brushed=noise(180)*.2+np.sin(q*yy*83+noise(48)*.19)*.38-etch*3.
    metalMap=texture('Satin finish',mono(245+brushed*17))
    metalBump=texture('Fine brushing',normal(brushed,.19))
    # This UV field is aligned to the sculpt. Accent colour and occlusion
    # follow the cheekbones, eyelids, side of the nose and lower lip.
    x=xx*192-96;z=(1-yy)*192+1435
    face=np.full((n,n,3),251.)
    def glaze(u,v,rx,rz,color,slope=0):
        w=np.exp(-((x-u)/rx)**2-((z-v-(x-u)*slope)/rz)**2)
        face[:]-=w[...,None]*np.array(color)
    for s in (-1,1):
        glaze(s*32,1549,25,17,(40,55,46),.18*s)
        glaze(s*39,1558,24,8,(26,30,20),.06*s)
        glaze(s*39,1534,25,7,(10,23,13),-.14*s)
        glaze(s*48,1519,19,12,(3,23,10))
        glaze(s*19,1509,6,9,(12,22,15))
        glaze(s*25,1495,4,10,(17,27,18),-s*1.5)
        glaze(s*6,1495,2.5,4,(14,20,15))
        glaze(s*12,1531,5,22,(18,24,13),.27*s)
        glaze(s*62,1505,19,33,(17,26,16))
        glaze(s*73,1558,21,38,(40,43,32))
        glaze(s*49,1546,15,1.3,(23,29,19),s*.07)
        for j in range(36):
            u=s*rng.uniform(21,61);v=rng.uniform(1507,1530)
            glaze(u,v,.37+rng.random()*.54,.47+rng.random()*.58,(24,28,18))
    glaze(0,1609,94,24,(51,60,40))
    glaze(0,1503,17,4,(42,50,36))
    glaze(0,1471,19,4,(22,34,27))
    glaze(-25,1526,21,15,(38,44,37))
    glaze(10,1528,4,13,(-4,9,8))
    glaze(32,1488,5,3,(27,33,30))
    glaze(-27,1481,5,3,(26,33,22))
    glaze(-4,1517,5,17,(-7,-16,-28))
    glaze(21,1521,9,5,(-5,-7,-10))
    faceTex=texture('Painted facial planes',face+mono(fibres*4.8+noise(69)*1.8),True)
    for mat in gltf['materials']:
        m=mat['pbrMetallicRoughness']
        if 'portrait' in mat['name']:
            m['baseColorTexture']=faceTex
            continue
        if 'trim' in mat['name']:
            color,bump=metalMap,metalBump
        elif 'leather' in mat['name']:
            color,bump=leatherMap,leatherBump
        else:
            color,bump=canvasMap,canvasBump
        m['baseColorTexture']=color;mat['normalTexture']=dict(**bump,scale=.35)
    gltf['buffers'][0]['byteLength']=len(data)
    js=json.dumps(gltf,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(js)+len(data)+28,len(js),b'JSON')+js+
                     struct.pack('<I4s',len(data),b'BIN\0')+data)

if __name__=='__main__' and '--maps-only' in sys.argv:
    finish_materials(Path(__file__).resolve().with_name('ana.glb'))
    sys.exit(0)

import bpy, bmesh, math
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V
from math import cos,sin,sqrt,pi,exp,atan2,copysign
from pathlib import Path

out = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
# Dimensions are in mm in a front elevation (+Y toward viewer).
ink=0x171621; basalt=0x272430; leather=0x403639; seam=0x281F26; walnut=0x604737
umber=0x835F40; brass=0xB58F59; tan=0xCCA971; bone=0xF4D99F; canvas=0xE2C18A
linen=0xF0DDB7; shade=0xA4825B; khaki=0x837451; coat=0xDAB882
steel=0x535868; slate=0x384152; chrome=0xA7B5C1; bright=0xE0E8EA
navy=0x192A53; blue=0x214991; cobalt=0x3270CD; sky=0x6499E0; ice=0x74DCFF; sun=0xFFB818
skin=0xDA935D; sunlit=0xDD975D; rust=0x9C5233; brow=0x532923; hair=0xEEE4C9; white=0xFFF6DC

def mat(name,metal,rough):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    c=m.node_tree.nodes.new('ShaderNodeVertexColor')
    c.layer_name='Paint'
    m.node_tree.links.new(c.outputs[0],p.inputs['Base Color'])
    return m
mats=[mat('Ana | woven textile',.025,.69),mat('Ana | polished trim',.52,.285),
      mat('Ana | portrait',.0,.56),mat('Ana | saddle leather',.055,.465)]
metals={steel,slate,chrome,bright,brass,ice,sun}
leathers={leather,walnut,umber,basalt,0x40333A,0x413741,0x36313C,0x574546,0x52464A,0x50454A,0x312A34}
def group(name,pivot):
    global pts,faces,col,metal,part,base
    part=name; base=pivot
    pts=[]; faces=[]; col=[]; metal=[]
def fit_width(part,x,z):
    """Fit all sewn layers together, in metres, before baking contact shadows."""
    if part=='AnaHead':
        return .95
    def ease(t):
        u=max(0.,min(t,1.))
        return u*u*(3.-2.*u)
    # Hands, sleeves and the carried object follow the same transform so the
    # grasp stays aligned and the long diagonal stays straight. Ease only the
    # neck opening out to fit the hood, and leave more room across the boots.
    collar=ease((z-1.337)/.092)*ease((.205-abs(x))/.057)
    stride=ease((.43-z)/.32) if part=='AnaBoots' else 0.
    return .86+.09*collar+.038*stride

def finish():
    mesh=bpy.data.meshes.new(part)
    z_scale=(1720-base)/(max(p[2] for p in pts)-base) if part=='AnaHead' else 1
    mesh.from_pydata([(x*.001,-y*.001,(z-base)*.001*z_scale) for x,y,z in pts],[],faces)
    mesh.update()
    for m in mats: mesh.materials.append(m)
    for f,k in zip(mesh.polygons,metal):
        f.material_index=k; f.use_smooth=True
    cl=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    for v,(c,k) in zip(cl.data,col):
        v.color_srgb=tuple(min(1,((c>>i)&255)/255*k) for i in (16,8,0))+(1,)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    mesh.update()
    # Small pattern repeats stay in physical scale on rounded volumes. UV
    # seams stop at a change of dominant plane, leaving smooth normals intact.
    coords=mesh.uv_layers.new(name='Grain')
    for p in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(p.normal[i]))
        for l in p.loop_indices:
            x,y,z=mesh.vertices[mesh.loops[l].vertex_index].co
            z+=base*.001
            if p.material_index==2:
                coords.data[l].uv=((x+.096)/.192,(z-1.435)/.192)
            else:
                a,b=((y,z),(x,z),(x,y))[axis]
                coords.data[l].uv=(a*5,b*5)
    # Keep the original face painting and garment UVs registered to vertices.
    for vertex in mesh.vertices:
        vertex.co.x*=fit_width(part,vertex.co.x,vertex.co.z+base*.001)
    mesh.update()
    ob=bpy.data.objects.new(part,mesh);scene.collection.objects.link(ob)
    ob.location.z=base*.001
    print(part,len(pts),len(faces))

def loft(c,rows,tones=None,wrap=False):
    n=len(rows[0]);start=len(pts);count=len(rows)
    for j,row in enumerate(rows):
        assert len(row)==n
        for i,p in enumerate(row):
            pts.append(p)
            t=tones(j,i) if callable(tones) else (tones[j] if tones else 1.)
            col.append(t if isinstance(t,tuple) else (c,t))
    def face(t):
        faces.append(t);metal.append(1 if c in metals else 2 if c==skin else 3 if c in leathers else 0)
    for j in range(count if wrap else count-1):
        a=start+j*n;b=start+((j+1)%count)*n
        for i in range(n):
            k=(i+1)%n
            face((a+i,a+k,b+k,b+i))
    if not wrap:
        end=start+(count-1)*n
        face(tuple(range(start+n-1,start-1,-1)));face(tuple(range(end,end+n)))
def pw(x,k):return copysign(abs(x)**k,x)
def oval(n,k=1):
    return [(pw(sin(i*2*pi/n),k),pw(cos(i*2*pi/n),k)) for i in range(n)]
def frame(d,u=X):
    d=V(d).normalized()
    if abs(d.dot(u))>.98:u=Y if abs(d.y)<.95 else Z
    v=d.cross(u).normalized()
    return v.cross(d),v,d
def body(c,rows,n=20,k=1,tones=None,warp=None):
    ring=oval(n,k)
    loft(c,[[(x+rx*a,y+ry*b,z) if not warp else warp(x+rx*a,y+ry*b,z,a,b,i) for a,b in ring] for i,(z,x,y,rx,ry) in enumerate(rows)],tones)
def axis(c,origin,d,rows,n=16,k=1,u=X,tones=None):
    u,v,w=frame(d,u);ring=oval(n,k)
    loft(c,[[V(origin)+w*t+a*rx*u+b*ry*v for a,b in ring] for t,rx,ry in rows],tones)
def cyl(c,a,b,r,r2=None,n=12):
    d=V(b)-V(a);l=d.length;r2=r if r2 is None else r2
    f=min(l*.2,min(r,r2)*.19)
    axis(c,a,d,[(0,r-f,r-f),(f,r,r),(l-f,r2,r2),(l,r2-f,r2-f)],n,tones=[.8,1,1,1.1])
def box(c,p,sz,b=3,w=Z,u=X,k=.23):
    a,h,l=[d/2 for d in sz];b=min(b,min(a,h,l)*.66)
    axis(c,p,w,[(-l,a-b,h-b),(-l+b,a,h),(l-b,a,h),(l,a-b,h-b)],12,k,u,[.7,.93,1,1.03])
def ball(c,p,s,w=Z,u=X,n=14):
    rx,ry,rz=s
    axis(c,p,w,[(rz*sin(t),rx*cos(t),ry*cos(t)) for t in [-1.48,-1.15,-.76,-.35,0,.35,.76,1.15,1.48]],n,1,u)
def spline(points,steps):
    p=[V(i) for i in points]
    res=[]
    for i in range(len(p)-1):
        a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
        for j in range(steps):
            t=j/steps
            res.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a))))
    return res+[p[-1]]
def pipe(c,path,r,n=8,steps=1,u=X,k=1):
    path=spline(path,steps)
    rows=[]
    for i,p in enumerate(path):
        a=path[max(0,i-1)]; b=path[min(len(path)-1,i+1)]
        u,v,d=frame(b-a,u)
        s=(i/(len(path)-1))*(len(r)-1) if isinstance(r,list) else 0
        if isinstance(r,list):
            j=min(len(r)-2,int(s))
            def rr(v):return V(v if isinstance(v,tuple) else (v,v))
            rx,ry=rr(r[j]).lerp(rr(r[j+1]),s-j)
        else:rx,ry=r if isinstance(r,tuple) else (r,r)
        rows.append([p+u*(a*rx)+v*(b*ry) for a,b in oval(n,k)])
    loft(c,rows)
def panel(c,v,t=5,d=Y):
    # Embossed closed fabric or plate, with a turned edge.
    v=list(map(V,v));mid=sum(v,V((0,0,0)))/len(v)
    loft(c,[[p.lerp(mid,f)+d*s for p in v] for s,f in [(-t,.075),(-t*.66,0),(0,0),(t*.28,.085)]],[.62,.8,.92,1.04])
def stud(p,r=5,d=Y):
    p=V(p);cyl(ink,p-d*2,p+d*2,r*1.2,n=10);cyl(chrome,p+d,p+d*4,r,n=8);cyl(steel,p+d*4,p+d*4.4,r*.48,n=6)
def strip(c,path,size,ref=X,steps=2):
    pipe(c,path,size,8,steps,ref,.34)

def stitches(path,c=bone,size=1.1,spacing=13):
    """Sewn saddle stitch. Use small raised triangular prisms."""
    points=spline(path,2)
    prev=0.
    for a,b in zip(points,points[1:]):
        d=(b-a)
        length=d.length
        if length<.5:continue
        t=prev
        while t<length-1:
            if length-t>2:
                pipe(c,[a+d*(t/length),a+d*min(1,(t+spacing*.57)/length)],size,3)
            t+=spacing
        prev=t-length

group('AnaBoots',0)
# Turned-out boots, gaiters and overlapping knee shells.
for s in (-1,1):
    ankle=V((s*198,30*s,0)); f=V((s*(.50 if s<0 else .22),1,0)).normalized();u=V((f.y,-f.x,0))
    def boot(z,h,a,b):
        return [ankle+f*(h+b*y)+u*(a*x)+Z*z for x,y in oval(20,.77)]
    loft(ink,[boot(*p) for p in [(0,53,47,118),(6,53,52,122),(16,53,53,121),(20,53,52,120)]])
    loft(umber,[boot(*p) for p in [(12,53,52,121),(16,53,54,123),(22,53,54,122),(25,53,50,119)]])
    loft(basalt,[boot(*p) for p in [(20,53,51,118),(34,54,51,117),(43,55,49,111),(54,49,47,102),(69,17,39,68),(101,1,33,42)]],[.72,.97,1.04,1,.86,.82])
    for i in range(3):
        strip(leather,[ankle+f*(92-i*28)+Z*(54+i*9)+u*q for q in (-36,0,36)],(5,6),Z)
    def shoeplate(t,d,z):
        return ankle+f*d+u*t+Z*(z+5)
    loft(bright,[[shoeplate(x*w,d,z-13*x*x) for x in (-1,-.86,-.5,0,.5,.86,1)]+[shoeplate(x*w,d-1,z-13*x*x-5) for x in (1,.86,.5,0,-.5,-.86,-1)] for d,w,z in [(138,32,51),(129,34,56),(98,33,63),(71,32,76),(48,37,101),(40,32,111)]])
    for j in (-1,1):
        stud(shoeplate(j*26,56,89),4,Z*.64+f*.76)
        stud(shoeplate(j*27,121,49),3.5,Z*.85+f*.48)
        pipe(steel,[shoeplate(j*(w-2),d,z-10) for d,w,z in [(138,32,51),(129,34,56),(98,33,63),(71,32,76),(48,37,101),(40,32,111)]],2.2,6,2)
    pipe(chrome,[shoeplate(x,137,52-12*(x/32)**2) for x in range(-32,33,8)],2,5)
    for t in (-7,0,7):
        strip(slate,[shoeplate(t,86,69),shoeplate(t,104,63),shoeplate(t,119,59)],(1.1,1.7),u)
    body(0x312E38,[(49,198*s,30*s,33,40),(117,198*s,30*s,31,35),(164,195*s,27*s,29,32),(219,189*s,24*s,33,34),(287,181*s,18*s-6,42,49),(344,170*s,11*s-7,54,60),(373,165*s,10*s-6,52,58),(402,169*s,14*s,56,61),(417,167*s,12*s,52,54),(461,156*s,15*s+10,65,65),(530,145*s,14*s+9,71,66)],tones=[.72,.86,.94,.96,1,1.03,.82,1,.73,1,.82])
    for i in range(5):
        z=104+61*i;cx=s*(200-7*i);cy=s*(30-4*i)-(5 if i>2 else 0);rx=[34,33,36,45,57][i]
        def bind(t,h=0,r=0):
            return (cx+(rx+r)*sin(t),cy+(rx+6+r)*cos(t),z+sin(t)*s*(-1)**i*rx*.53+h)
        for c,h,r,w in [(seam,-1,0,11),(umber,0,2,8),(brass,6,3,1.1)]:
            pipe(c,[bind(t*2*pi/20,h,r) for t in range(21)],(w,2),6,1,Z,.35)
    box(slate,(208*s,25*s+32,216),(24,13,47),4,Z,X)
    stud((208*s,25*s+40,226),4)
    body(0x675647,[(493,s*146,15*s+14,64,69),(536,s*141,13*s+10,78,80),(566,s*129,13*s,83,83),(590,s*128,11*s-6,96,91),(604,s*126,9*s-4,96,96),(619,s*123,9*s-8,88,88),(677,s*112,5*s-7,101,105),(740,s*104,-7,96,112),(805,s*91,-5,100,112),(866,s*85,0,90,101)],22,.84,[.7,.89,.79,1,.94,.79,1.06,.92,.9,.8])
    def pad(idx,t,h,r=0):
        z=432+idx*62
        return (s*(160-idx*13)+(77+idx*7+r)*sin(t),s*14+14+(81+idx*10+r)*cos(t),z+h+26*min(1,abs(t)**1.6))
    for i in range(2):
        arcs=[-1.31,-1.19,-.99,-.72,-.56,-.40,-.34,0,.34,.40,.56,.72,.99,1.19,1.31]
        loft(0x2058B5,[[pad(i,t,h,r) for h,r in [(-33,-14),(-34,-6),(-28,1),(12,8),(37,8),(42,3),(39,-8)]] for t in arcs],lambda a,b:[.55,.7,.83,1.,1.08,1.2,.66][b])
        pipe(cobalt,[pad(i,t,37,9) for t in arcs],5,6)
        pipe(navy,[pad(i,t,-25,2) for t in arcs],4,6)
        for j in (-1,1):
            panel(chrome,[pad(i,j*t,z,11) for t,z in [(.47,9),(.61,27),(.96,22),(.97,10),(.68,6)]],4)
        if i:
            for z in (7,14):
                box(navy,pad(i,0,z,9),(35,4,3),1)
    for z in (611,727):
        box(leather,(s*200,29,z),(20,64,28),5)
        box(umber,(s*203,49,z),(22,39,18),4)
    for i in (0,1):
        pipe(sky,[pad(i,t,36,12) for t in (-1.03,-.75,-.57,-.39,0,.39,.57,.75,1.03)],1.35,5)
        for j in (-1,1):
            stud(pad(i,j*.92,2,10),4,V((j*.71,.71,0)))
    for j in range(3):
        pipe(0x503A2F,[(s*(63+j*17),83,601+j*17),(s*(92+j*16),91,599+j*15),(s*(125+j*17),84,588+j*14)],[.5,2.6,.4],6,3)
body(0x544538,[(691,0,-15,143,99),(772,0,-20,182,128),(841,0,-10,165,110),(905,0,0,146,104)],26,.8)
# Split front flap, ammunition pockets and belt.
for s in (-1,1):
    for c,offset,b in [(seam,0,9),(0x433B40,6,9),(0x50454A,10,7)]:
        body(c,[(670+offset,44*s,107+offset,32,13),(681+offset,50*s,109+offset,45,18),(727,54*s,111+offset,50,22),(875-offset,54*s,110+offset,50,22),(890-offset,55*s,107+offset,43,18)],16,.32)
    for i in range(3):
        for j in range(2):
            box(0x5B5052,(s*(25+i*28),147,810+32*j),(25,12,26),4)
    box(seam,(57*s,127,921),(114,76,77),10)
    box(0x52464A,(57*s,145,919),(109,51,66),8)
    box(leather,(57*s,165,934),(107,22,43),6)
    stitches([(s*x,176,z) for x,z in [(11,941),(12,924),(29,918),(85,918),(100,925),(101,941)]],shade,1.1,10)
    stitches([(s*x,143,z) for x,z in [(15,872),(14,759),(17,716),(35,694),(68,697),(86,725),(93,853)]],umber,1.1,12)
    pipe(leather,[(s*x,141,z) for x,z in [(21,782),(49,779),(80,782)]],1.85,6,2)
    for a in (-1,1):
        box(ink,(57*s+a*31,176,911),(12,13,29),3)
        box(steel,(57*s+a*31,182,906),(13,8,14),3)
body(walnut,[(951,0,0,160,118),(961,0,0,170,122),(1000,0,0,168,123),(1010,0,0,155,114)],28,.79,[.55,.9,1,.8])
for s in (-1,1):
    for i in range(2):box(leather,(s*(69+68*i),116-i*32,979),(27,26,62),5)
box(brass,(0,127,978),(87,32,57),6)
box(slate,(0,143,978),(65,14,43),4)
finish()

group('AnaCoat',1400)
# Continuous heavy fabric sweeps from each lapel to its split rear train.
for s in (-1,1):
    folds=[(1450,124,91,0,.58),(1418,181,116,0,.55),(1360,198,143,0,.53),(1295,205,152,0,.63),(1180,187,144,-3,.74),(1070,186,139,-7,.79),(980,206,150,-15,.75),(832,251,181,-25,.72),(670,297,202,-31,.72),(490,346,235,-44,.72),(258,395,275,-58,.72)]
    def drape(i,t,h=0):
        index=min(9,int(i));u=i-index
        z,rx,ry,off,a=[v+(w-v)*u for v,w in zip(folds[index],folds[index+1])]
        a=a+t*(pi-a-.024)
        f=i/10
        q=f*f*17*sin(21*t+f*1.5)+7*f*cos(9*t)+3*sin(i*1.8+t*3)
        q+=f*6*sin(44*t+f*3+s*.6)+3*f*sin(81*t+f*4)
        q+=9*exp(-((i-5.55)/1.6)**2)*sin(4*i+14*t+s*.42)
        slit=exp(-((t-.394)/.031)**2)
        z+=f**4*(slit*313+113*(1-t)+108*t**5-143*exp(-((t-.115)/.146)**2)+58*sin(10*t))
        # The raised right shoulder draws that lapel over the forward knee.
        pull=(1 if s>0 else 0)*max(0,1-t/.38)**1.2*min(1,max(0,(i-3)/5))
        knee=52*exp(-((i-9.)/.94)**2-((t-.132)/.135)**2) if s>0 else 0
        return V((s*(rx+h+q)*sin(a)-pull*rx*.495,off+(ry+h+q)*cos(a)+pull*68+knee,z-pull*55))
    steps=sorted(set([j/47 for j in range(48)]+[.007,.38,.394,.41,.99]))
    drapes=[j/2 for j in range(21)]
    for j in range(2):
        span=[t for t in steps if t<=.394] if j==0 else [t for t in steps if t>=.394]
        def tone(i,k):
            i=drapes[i]
            if k>=len(span):return (walnut,.76+.07*sin(k*1.34+i*.84))
            t=span[k]
            c=0xAE8857 if i>=9.5 else (0xF0D099 if t<.36 else 0xEEE1BA)
            return (c,.96+.06*sin(t*22+i*.14)+.05*sin(t*44+i*.32+s*.6)-.07*(i in (1,2,9)))
        loft(canvas,[[drape(i,t,2) for t in span]+[drape(i,t,-7) for t in span[::-1]] for i in drapes],tone)
        for t in (span[0],span[-1]):
            pipe(walnut,[drape(i,t,0) for i in drapes],7,7)
            pipe(brass,[drape(i,t,5) for i in drapes],3,5)
        pipe(umber,[drape(10,t) for t in span],6)
        pipe(brass,[drape(9,t,4) for t in span],3)
        for t in span[2:-1:3]:
            pipe(umber,[drape(i,t,5) for i in [9,9.5,10]],2.4,6)
        stitches([drape(9.08,t,8) for t in span],bone,1.65,14)
        pipe(walnut,[drape(9.89,t,6) for t in span],3,5)
    for t in (.024,.204,.815):
        pipe(umber,[drape(i,t,5) for i in drapes[4:]],2.8,6)
    for t in (.013,.191):
        stitches([drape(i,t,7) for i in drapes[5:]],0xF5DC9B,1.55,15)
    # Embroidered double chevrons and folded lower binding.
    if s>0:
        for level in [7.62,7.88,8.14]:
            pipe(umber,[drape(level+h,t,7) for h,t in [(0,.085),(.12,.123),(.04,.173)]],3.2,5)
            pipe(bone,[drape(level+h,t,8) for h,t in [(-.04,.085),(.08,.123),(0,.173)]],1.65,5)
        for c,d in [(walnut,7),(brass,10)]:
            panel(c,[drape(i,t,d) for i,t in [(8.43,.077),(8.62,.124),(8.43,.171),(8.23,.126)]],5)
        panel(blue,[drape(i,t,14) for i,t in [(8.43,.107),(8.53,.124),(8.43,.146),(8.32,.126)]],4)
    for coords in [[(4,.26),(5,.199),(6,.07),(7,.069),(8,.068),(9,.068)],[(2,.62),(3,.665),(4,.792),(5,.9),(6,.834),(7,.716),(8,.812),(9,.966),(10,.965)]]:
        path=[]
        for (ia,ta),(ib,tb) in zip(coords,coords[1:]):
            path.extend(((ia,ta),((ia+ib)/2,(ta+tb)/2)))
        path.append(coords[-1])
        for c,h,w in [(walnut,5,15),(blue,9,10),(cobalt,11,6)]:
            strip(c,[drape(i,t,h) for i,t in path],(w,3),V((s,0,0)),1)
    panel(umber,[drape(i,t,8) for i,t in [(1,.03),(0,.32),(1,.58),(3,.27),(4,.11)]],8,s*X)
    for i in (1,2):
        stud(drape(i,.16,12),6,V((s*.78,.6,0)))
for i in range(3):
    box([walnut,slate,steel][i],(0,-143-i*7,1336),(123-27*i,31,117-i*21),7)
finish()

group('AnaUpper',910)
body(0x3B3640,[(934,0,-2,143,107),(978,0,-4,158,109),(1006,0,-3,151,108),(1036,0,-6,157,111),(1048,0,-5,151,111),(1090,0,-5,145,110),(1150,0,-4,154,114),(1208,0,6,172,126),(1261,0,12,179,134),(1314,0,5,184,121),(1366,0,-4,202,113),(1399,0,0,180,99),(1442,0,0,88,79)],26,.89,[.76,.8,.84,1,.85,.93,.94,.98,1.09,.98,.9,.82,.64])
zipper=[(17,120,1400),(12,135,1333),(8,154,1275),(11,139,1210),(30,114,1140),(78,99,1036),(120,86,984)]
for c,w,h in [(seam,33,-2),(shade,27,2),(slate,20,5),(brass,11,8),(leather,8,11)]:
    strip(c,[(x,y+h,z) for x,y,z in zipper],(w,3),X,3)
for i,p in enumerate(spline(zipper,6)):
    box(chrome,p+Y*15+X*(2*(-1)**i),(12,5,7),1)
box(slate,(10,156,1329),(64,17,32),4)
box(chrome,(10,165,1329),(53,11,18),3)
for s in (-1,1):
    # Puffed short sleeves, segmented alloy shoulder plates.
    def gathers(x,y,z,a,b,i):
        t=atan2(a,b)
        j=exp(-((z-1198)/80.)**2)
        q=j*(6*sin(t*5+s*.44+i*.47)+4*cos(9*t-.26*i)+2.5*sin(t*13+i*.11))
        return (x+a*q,y+b*q,z+17*s*a+9*b*sin(i)+4*sin(t*3+s*.59)*j)
    body(linen,[(1089,243*s,39,54,55),(1123,244*s,33,66,74),(1140,246*s,25,78,85),(1160,240*s,20,76,78),(1177,232*s,17,84,87),(1200,232*s,11,84,84),(1210,223*s,8,78,81),(1253,220*s,3,84,88),(1316,206*s,-6,80,78),(1350,193*s,0,64,66),(1379,183*s,0,31,42)],36,.94,[.45,.57,.83,.68,.88,.96,.77,.98,.91,.86,.78],gathers)
    for i in (0,1):
        d=V((s*.24,-.04,-1)).normalized()
        p=V((s*(225+17*i),24,1239-88*i))
        cyl(walnut,p,p+16*d,89-i*2,n=22)
        cyl(umber,p+4*d,p+10*d,90-i*2,n=22)
    box(umber,(s*292,82,1169),(27,25,71),5,V((s*.2,.1,-1)))
    stud((s*293,98,1179),6)
    for c,k in [(seam,-9),(slate,0)]:
        body(c,[(1266+k,240*s,-5,62,90),(1279+k,237*s,-3,73,95),(1320+k,212*s,0,79,90),(1360+k,187*s,0,73,81),(1380+k,166*s,0,61,68),(1383+k,159*s,0,48,53)],16,.71,[.68,.96,.9,1,1.14,1],lambda x,y,z,a,b,i:(x,y,z-19*s*a))
    panel(steel,[(s*x,y,z) for x,y,z in [(175,85,1382),(220,87,1369),(273,82,1311),(240,98,1307),(182,91,1330)]],8)
    stud((s*203,96,1352),10)
    strip(slate,[(s*x,y,z) for x,y,z in [(198,90,1353),(225,101,1304),(267,88,1261),(298,68,1242)]],(14,5),X,2)
    strip(chrome,[(s*x,y,z) for x,y,z in [(203,98,1349),(226,106,1304),(267,95,1266),(290,82,1254)]],(2.2,2.1),X,2)
    panel(steel,[(x*s,y,z) for x,y,z in [(261,97,1286),(292,82,1268),(299,75,1253),(278,89,1242),(257,104,1261)]],9)
    stud((s*273,97,1265),4.8)
    # Tension wrinkles from the rolled cuffs.
    for i in (0,1):
        pipe(shade,[(x*s,y,z-i*34) for x,y,z in [(307,61,1208),(283,92,1193),(263,103,1195),(236,106,1200)]],[.5,3.4,2.5,.1],7,3)
    stitches([(s*292,98,1194),(s*292,98,1168),(s*297,95,1142)],bone,1.,8)
# Bandolier and twin amber capsules.
strip(walnut,[(-159,82,1380),(-132,121,1300),(-92,145,1190),(32,133,1082),(109,109,984)],(31,6),X,3)
for a in (-1,1):
    edge=[(x+23*a,y+8,z+12*a) for x,y,z in [(-159,82,1380),(-132,121,1300),(-92,145,1190),(32,133,1082)]]
    pipe(umber,edge,2.3,6,4)
    stitches([V(p)+Y*2 for p in edge],tan,1.2,11)
    pipe(slate,[(a*38,132,1350),(a*42,148,1292),(a*47,145,1257),(a*64,131,1240)],2.6,6,2)
panel(slate,[(-132,149,1280),(-85,148,1332),(-76,149,1317),(-109,158,1278)],7)
stud((-115,159,1286),5)
for j in range(2):
    o=V((-155+28*j,155,1248-42*j));d=V((.57,.5,.72)).normalized()
    for a,b,c,r in [(-40,-13,steel,19),(-16,18,sun,18),(15,36,walnut,24),(33,39,chrome,20),(39,42,sky,15),(-47,-39,chrome,12)]:
        cyl(c,o+a*d,o+b*d,r,n=14)
    for a,r,c in [(-19,21,chrome),(12,22,brass),(42,12,cobalt),(44,7,ice)]:
        cyl(c,o+d*a,o+d*(a+2),r,n=12)
    pipe(0xFFE688,[o-13*d+Y*18,o+10*d+Y*18],3.2,6)
# Black standing collar, lined in indigo silk.
for s in (-1,1):
    def collar(a,h,r):
        t=.038+a*(pi-.022)
        return V((s*(142+r)*sin(t),(126+r)*cos(t),1370+32*min(1,a*3)+h*(.25+.75*min(1,a*6)) +35*a))
    arc=[i/26 for i in range(27)]
    loft(0x312A34,[[collar(a,h,r) for h,r in [(-25,-21),(-29,-10),(-15,0),(19,11),(64,17),(82,16),(85,11),(73,3),(3,-18)]] for a in arc],lambda j,k:[.45,.56,.64,.89,1.04,1,1.21,.76,.58][k])
    for h,r,c,b in [(80,16,umber,4),(81,14,chrome,1.6),(-15,2,leather,4)]:
        pipe(c,[collar(a,h,r) for a in arc],b,6)
    pipe(umber,[collar(0,-13,1),collar(0,24,13),collar(0,78,17),collar(.045,75,17),collar(.135,78,17)],3,6)
    stud(collar(.18,53,18),6,V((.5*s,.86,0)))
    stitches([collar(a,68,19) for a in arc[1:]],shade,1.2,10)
    pipe(steel,[collar(a,-11,4) for a in arc],2.8,6)
    stud(collar(.088,23,17),4,V((.29*s,.95,0)))
panel(sun,[(-54,142,1396),(-49,146,1418),(-34,147,1390)]);panel(leather,[(-49,149,1398),(-47,149,1407),(-41,149,1397)],2)
# Non-interactive diagonal silhouette of the carried prop.
def point(t,h=0,y=201):
    return V((78+.713*t-.701*h,y,1213+.701*t+.713*h))
D=V((.713,0,.701));H=V((-.701,0,.713))
def facet(c,poly,y,depth):
    panel(c,[point(t,h,y) for t,h in poly],depth)
for a,b,r,c in [(-468,608,13,basalt),(222,554,11,leather),(546,575,17,brass),(563,613,17,steel),(612,681,14,steel),(675,687,18,chrome),(-99,268,21,steel),(264,278,23,chrome)]:
    cyl(c,point(a),point(b),r,n=14)
for a,b,r,c in [(119,348,18,leather),(203,239,26,chrome),(334,359,19,steel),(350,363,19,chrome)]:
    cyl(c,point(a,-72),point(b,-72),r,n=14)
facet(seam,[(-410,30),(-258,40),(95,37),(193,-16),(86,-82),(-161,-79),(-288,-22),(-394,-23)],233,62)
facet(0x475779,[(-328,30),(221,40),(174,-19),(121,-31),(47,-11),(-243,0)],240,49)
facet(chrome,[(-190,-9),(93,-17),(87,-64),(-147,-96),(-209,-61)],242,50)
facet(walnut,[(-520,22),(-456,33),(-389,14),(-335,39),(-313,19),(-352,-82),(-463,-74),(-529,-31)],231,48)
facet(slate,[(-515,16),(-489,19),(-464,-35),(-354,-42),(-329,19),(-306,9),(-336,-69),(-477,-69)],236,39)
facet(slate,[(-260,49),(-203,86),(-33,75),(4,43)],229,32)
for t,h in [(-363,-46),(-384,2),(-486,-27),(-103,-47),(58,-45),(152,9)]:
    stud(point(t,h,244 if t>-285 else 238),5)
# Inlaid graphics and raised trim on the ceremonial prop.
facet(0x6F86B0,[(-254,27),(206,37),(176,29),(-223,17)],258,6)
facet(navy,[(-192,12),(78,19),(65,8),(-177,5)],259,5)
facet(steel,[(-151,-16),(67,-20),(74,-38),(-104,-54)],262,8)
facet(0xDBBC83,[(-188,-63),(-154,-29),(-124,-27),(-136,-72)],259,7)
facet(slate,[(-337,-26),(-369,-51),(-435,-45),(-416,-20)],256,6)
facet(steel,[(-458,46),(-504,42),(-537,20),(-515,9),(-472,19)],248,53)
for t in [-457,-427,-339,-112,-33,63,157]:
    stud(point(t,10 if t>-315 else -22,262 if t>-315 else 256),5)
for t in (-92,-76,-60,-44):
    facet(brass,[(t,-21),(t+6,-21),(t+4,-38),(t-2,-38)],266,4)
for a,h,b in [(-389,-46,-347),(136,13,168),(138,3,164),(-243,25,-172)]:
    pipe(chrome,[point(a,h,263),point(b,h,263)],2.5,6)
for i in range(2):
    facet(slate,[(605,0),(620,19-38*i),(668,19-38*i),(685,6-12*i),(649,11-22*i),(620,7-14*i)],212,19)
for j in range(4):
    pipe(chrome,[point(204+7*j,-66,226),point(212+7*j,-79,226)],1.8,5)
for a,b,r,c in [(-47,13,43,slate),(-41,74,37,shade),(2,88,44,brass),(16,75,42,canvas),(79,92,42,slate)]:
    o=point(-119,-92);w=V((-.28,0,-.96))
    cyl(c,o+w*a,o+w*b,r,n=16)
strap=[point(253,-75,187),(334,138,1236),(361,131,1090),(326,157,930),(252,171,827),(179,182,767),(151,151,755)]
strip(umber,strap,(13,6),X,6)
pipe(brass,[V(p)+Y*7 for p in strap],3,6,6)
stitches([V(p)+Y*7+X*6 for p in strap],bone,1,10)
box(walnut,(172,182,758),(46,27,52),4,V((-.9,0,-.46)))
box(slate,(172,192,758),(31,18,43),4,V((-.9,0,-.46)))
stud((172,203,758),7)
# Foreshortened far forearm wraps inward, near forearm rests across it.
pipe(0x36313C,[(-246,31,1145),(-257,70,1067),(-255,111,1033),(-235,188,1039),(-216,237,1027)],[59,64,64,47,37],16,3)
pipe(0x413741,[(245,37,1148),(253,81,1072),(231,121,1019),(157,174,1019),(65,236,1029),(-50,282,1052),(-108,293,1056)],[61,64,69,64,55,40,33],18,3)
for s in (-1,1):
    for j in (0,1):
        pipe(0x493B3F,[(s*x,y+j*4,z-13*j) for x,y,z in [(293,120,1104),(268,139,1102),(242,142,1107),(222,131,1113)]],[.4,2.5,2,.4],6,3)
    pipe(0x5B4D49,[(s*277,137,1080),(s*276,154,1043),(s*246,177,1000)],[1,3.2,.3],6,4)
panel(0x5B4D49,[(153,270,1004),(190,250,1010),(226,211,1000),(210,203,974),(166,246,970)],12)
stud((192,244,995),6)
pipe(walnut,[(164,251,1006),(180,251,1039),(183,228,1073)],7,7,3)
panel(steel,[(138,304,1061),(176,281,1048),(186,263,1028),(163,275,1013),(142,301,1019)],11)
stud((163,290,1037),5)
for c,a,b,r in [(leather,0,70,45),(steel,42,76,47),(brass,65,74,48)]:
    o=V((-111,292,1055));w=V((.94,-.29,-.1))
    cyl(c,o+w*a,o+w*b,r,r+4,16)
pipe(slate,[(-86,318,1064),(-11,336,1054),(76,315,1041),(162,269,1029),(189,242,1027)],[(17,24),(22,39),(26,43),(22,39),(19,26)],12,2,Y,.58)
pipe(cobalt,[(-72,338,1064),(-1,351,1065),(86,334,1051),(155,288,1042)],[(10,15),(17,30),(15,29),(9,10)],10,2,Y)
for c,a,b,r in [(brass,-6,15,25),(steel,15,26,22),(ice,25,70,21),(chrome,70,80,22),(steel,80,118,14),(ice,111,134,9)]:
    o=V((-79,356,1066));w=V((.98,-.10,-.11))
    cyl(c,o+w*a,o+w*b,r,n=12)
for j in range(2):
    strip(chrome,[(-21+j*41,346,1088),(-19+j*41,370,1084),(-16+j*41,377,1056),(-12+j*41,365,1034)],(5,4),X,2)
for j in range(3):
    panel(sky,[(x+j*16,y-j*6,z-j) for x,y,z in [(50,352,1072),(58,350,1070),(76,345,1051),(69,347,1053)]],4)
strip(chrome,[(13,360,1034),(45,355,1033),(78,339,1040),(110,319,1045)],(3,3),Z,3)
for i in range(2):
    if i:
        pipe(leather,[(-102,296,1057),(-148,311,1055),(-195,315,1047),(-216,314,1032)],[(33,34),(36,43),(28,45),(27,42)],14,3,Y,.78)
        panel(0x58474B,[(x,y,z) for x,y,z in [(-116,342,1067),(-143,353,1087),(-173,354,1083),(-193,349,1060),(-177,349,1033),(-142,348,1039),(-116,341,1042)]],8)
        stitches([(-128,351,1071),(-153,357,1079),(-175,358,1073),(-185,354,1059)],umber,1.1,8)
        for j in range(4):
            h=1067-j*21;x=-200-5*j
            p=[(x,313,h),(x-39,313,h-14),(x-64,297,h-39),(x-71,279,h-62),(x-66,266,h-74)]
            pipe(0x40333A,p,[13,13,11,10,7],10,2)
            pipe(0x574546,[(x+25,343,h),(x-11,341,h-8),(x-42,325,h-19)],(3.7,8),8,2,Y,.48)
            pipe(seam,[(x-28,325,h-22),(x-39,326,h-15),(x-46,321,h-7)],1.9,6)
            ball(leather,p[-1],(7,7,8),n=8)
    else:
        pipe(basalt,[(-222,232,1031),(-212,252,987),(-190,246,944)],[37,(36,47),(31,39)],14,3,Y)
        for j in range(4):
            x=-229+19*j;h=968+j*4
            p=[(x,244,h),(x+9,262,h-28),(x+33,271,h-38),(x+52,266,h-36),(x+62,253,h-29)]
            pipe(leather,p,[13,12,11,10,7],10,2)
            ball(leather,p[-1],(8,8,8),n=8)
        pipe(leather,[(-198,270,1026),(-174,277,989),(-153,270,963),(-138,259,963)],[18,16,14,9],10,2)
finish()

group('AnaHead',1420)
# Layered silk hood. The open section narrows above the brow.
hood=[(1395,94,98,-6,.39),(1427,119,118,0,.50),(1463,127,121,1,.54),(1501,126,133,-2,.69),(1540,121,138,-1,.77),(1577,113,143,0,.76),(1614,106,140,-4,.63),(1649,98,128,-10,.39),(1670,88,114,-13,.052),(1689,74,92,-13,.015),(1708,49,61,-12,.012),(1718,19,23,-9,.007),(1720,1,1,-9,.006)]
for s in (-1,1):
    def hoodpt(i,t,h=0):
        z,a,b,o,f=hood[i]
        ang=f+(pi-f)*t
        fold=sin(24*t+i*.63)*3*(1-i/12)
        return V((s*(a+h+fold)*sin(ang),o+(b+h+fold)*cos(ang),z))
    span=[i/20 for i in range(21)]
    loft(0x332F37,[[hoodpt(i,t,0) for t in span]+[hoodpt(i,t,-min(10,(13-i)*1.9)) for t in span[::-1]] for i in range(13)],lambda j,k:(0x393440,.94+.1*sin(k+j*.29)) if k<21 else (navy,.77))
    for c,r,h in [(basalt,10,-1),(umber,4,6),(shade,1.5,9)]:
        pipe(c,[hoodpt(i,0,h) for i in range(9)],r,8,3)
    for t in (.23,.56):
        pipe(leather,[hoodpt(i,t,2) for i in range(3,12)],3,6,2)
    stitches([hoodpt(i,.046,5) for i in range(3,10)],shade,1.15,9)
    pipe(umber,[hoodpt(i,.052,4) for i in range(3,10)],1.1,5,3)
    stitches([hoodpt(i,.55,4) for i in range(3,11)],umber,1.03,10)
    strip(slate,[hoodpt(i,.13,4) for i in range(5,12)],(8,3),Y,3)
    strip(steel,[hoodpt(6,t/40,2) for t in range(5,41)],(5,1.8),Z,1)
    panel(slate,[hoodpt(i,t,7) for i,t in [(5,.12),(6,.07),(7,.14),(6,.205)]],5,s*X)
    stud(hoodpt(6,.12,4),10,V((s*.82,.53,.2)))
    for j in range(3):
        path=[(s*x,y,z) for x,y,z in [(15+j*9,108,1414+j*10),(58+j*8,95,1447+j*3),(86+j*7,74,1510),(83+j*6,82,1567),(64+j*6,103,1610),(22+j*7,111,1630)]]
        pipe([blue,0x305BAC,navy][j],path,[18,24,19,13,12,11],12,3)
    if s==1:
        pipe(steel,[(0,107,1668),(0,85,1693),(0,53,1710),(0,12,1717)],(11,3),8,3,X)
for j in range(4):
    path=[(-105,40,1493-j*9),(-77,78,1457-j*11),(-36,119,1421-j*9),(25,121,1431-j*10),(84,87,1473-j*9),(106,34,1510-j*12)]
    pipe([0x305DB1,cobalt,blue,0x244080][j],path,(12,17),12,3,Y)
    if j==0:pipe(sky,[V(v)+Y*10+Z*5 for v in path],[.4,1,1.6,2.2,1.1,.5],6,4)
panel(slate,[(-19,111,1661),(-11,102,1680),(11,102,1680),(19,111,1661),(16,118,1650),(-17,118,1650)],6)
pipe(chrome,[(-11,119,1652),(-6,115,1668),(6,115,1668),(11,119,1652)],1.9,6,2)
pipe(blue,[(-89,60,1570),(-71,94,1610),(-46,112,1631),(0,119,1639),(48,112,1629),(73,101,1608),(86,79,1570)],[13,15,16,15,16,13,11],14,4)
pipe(sky,[(-65,109,1615),(-40,127,1630),(0,135,1635),(43,124,1628),(66,110,1611)],[1,2.1,2.4,1.8,1],7,4)
body(skin,[(1404,0,12,54,55),(1494,0,16,56,59),(1545,0,8,60,59)])
# The facial planes, lids, nose ridge and jaw share one continuous surface.
rings=[(1444,13,73,17),(1450,26,70,25),(1459,35,65,35),(1469,42,59,41),(1478,51,47,55),(1487,57,39,65),(1494,61,35,68),(1502,64,31,71),(1509,67,27,74),(1518,70,24,77),(1527,73,22,79),(1535,75,19,81),(1541,76,19,81),(1549,76,18,83),(1557,76,18,84),(1565,76,18,84),(1571,76,17,86),(1579,77,16,87),(1596,77,14,86),(1610,73,13,83),(1629,65,11,72),(1641,50,9,61),(1654,20,8,30)]
def gauss(x,w):return exp(-(x/w)**2)
def face(x,z,b,y):
    a=abs(x)
    nose=(25*gauss(z-1510,10)+14*gauss(z-1535,27))*gauss(a,9)+11*gauss(z-1509,6)*gauss(a-10,6)
    cheek=8*gauss(a-41,17)*gauss(z-1528,14)-3*gauss(a-40,15)*gauss(z-1501,14)
    socket=-10*gauss(a-31,20)*gauss(z-1546,13)
    ridge=6*gauss(a-30,24)*gauss(z-1564,9)
    chin=3*gauss(a,19)*gauss(z-1460,8)
    return (x,y+(nose+cheek+socket+ridge+chin)*max(0,b)**2,z)
def facecol(i,j):
    z,r,_,_=rings[i];x=abs(sin(j*pi/40))*r
    return (skin,1.02-.22*gauss(x-32,21)*gauss(z-1548,16)-.12*gauss(z-1500,5)*gauss(x,18)-.12*gauss(z-1468,6)-.09*gauss(z-1610,25))
body(skin,[(z,0,y,r,d) for z,r,y,d in rings],80,.88,facecol,lambda x,y,z,a,b,i:face(x,z,b,y))
for s in (-1,1):
    pipe(brow,[(s*4,116,1503),(s*9,113,1503),(s*14,108,1505)],[.7,1.8,.4],7,3)
pipe(0x8F4534,[(-30,96,1483),(-18,104,1484),(-6,107,1487),(0,107,1486),(7,107,1487),(19,103,1486),(31,97,1490)],[.6,2.7,3.5,3,3.1,2.8,.6],9,3)
pipe(0xCA7556,[(-28,98,1481),(-12,105,1479),(0,106,1479),(12,105,1481),(29,98,1488)],[.45,3,4.1,3,.45],9,3)
pipe(brow,[(-30,97,1483),(-17,108,1482),(0,111,1482),(15,108,1484),(30,98,1489)],[.55,1.35,1.1,1.45,.55],8,3)
pipe(0xEFA682,[(-8,110,1479),(0,111,1480),(7,110,1481)],[.2,.66,.2],6,3)
# Exposed amber eye, kohl surround, scar and hooked cheek mark.
panel(ink,[(13,99,1540),(21,100,1551),(35,98,1557),(50,90,1556),(62,81,1561),(49,92,1543),(35,97,1538),(22,100,1538)],4)
panel(0xFFE7C6,[(16,101,1542),(24,102,1549),(36,101,1553),(48,97,1552),(44,98,1545),(36,101,1541),(25,102,1540)],3)
ball(0x623219,(32,104,1547),(7.7,2,7.5),n=18)
ball(0xC67C2A,(32,105.7,1545.8),(5.9,1.4,5.3))
ball(0x190F18,(32,107,1547),(4.3,1.2,5.6))
ball(white,(29.5,108.6,1549),(1.6,1,1.8),n=8)
pipe(ink,[(14,103,1542),(23,106,1550),(34,107,1554),(47,100,1555),(60,83,1561)],[1,2.1,2.9,2.8,.2],7,3)
pipe(brow,[(15,102,1554),(29,103,1563),(44,97,1564),(57,85,1560)],[.5,1.6,1.6,.4],7,3)
pipe(0xC3A682,[(11,108,1560),(19,107,1561),(39,99,1569),(52,91,1571),(63,79,1565)],[1.6,4.4,4.2,3,.5],9,3)
pipe(white,[(11,109,1562),(19,110,1564),(39,102,1572),(52,94,1573),(63,79,1567)],[.5,2.7,2.3,1.3,.1],7,3)
pipe(0xC7784A,[(16,104,1536),(32,104,1530),(46,98,1531),(53,90,1536)],[.1,.6,1.2,.2],6,3)
for j in range(3):
    pipe(0x28171A,[(47+j*3,98-j*3,1551+j),(52+j*3,95-j*4,1554+j),(56+j*3,91-j*4,1558+j*2)],[1.2,.8,.12],5,2)
pipe(0x432735,[(14,103,1539),(29,104,1534),(43,101,1532),(54,92,1535),(59,86,1542)],[.3,1.6,1.9,1.2,.2],8,3)
panel(0x432735,[(30,105,1539),(36,106,1540),(38,104,1519),(32,104,1522)],2)
# Patch and crossing temple straps.
for c,w,f in [(ink,15,0),(leather,11,4),(steel,7,6)]:
    strip(c,[(-69,69+f,1562),(-33,99+f,1549),(-8,108+f,1570),(30,101+f,1601),(63,76+f,1620)],(w,3),Z,3)
for c,r,h in [(ink,29,104),(walnut,25,110),(slate,23,114),(leather,21,118)]:
    axis(c,(-34,h,1545),(-.16,1,0),[(-5,r*.83,r),(0,r*.88,r*1.04),(5,r*.74,r*.95)],16,.8)
for j in range(3):
    stud((-39,124,1535+j*9),2.2)
panel(blue,[(-34,125,1569),(-21,126,1563),(-25,126,1555),(-39,126,1560)],3)
pipe(umber,[(-34,128,1523),(-21,129,1528),(-17,128,1549),(-21,127,1563),(-9,121,1573),(28,108,1605)],1.4,5,3)
stitches([(-17,129,1565),(-5,120,1577),(28,109,1604),(51,98,1618)],shade,.64,6)
for j in range(3):
    pipe(ink,[(-35,126,1533+j*6),(-30,126,1534+j*6)],1.25,5)
for j,(c,path,r) in enumerate([
(hair,[(-8,107,1622),(-42,113,1612),(-64,110,1580),(-66,112,1537),(-75,107,1502)],[13,22,20,12,1]),
(white,[(-12,110,1623),(-43,128,1602),(-49,133,1574),(-49,133,1536),(-60,125,1506)],[8,16,13,8,.5]),
(0xC8BCA6,[(-2,106,1617),(-19,125,1604),(-28,131,1583),(-37,133,1548)],[8,13,9,.3]),
(white,[(-8,123,1619),(-25,138,1608),(-33,140,1584),(-36,138,1563)],[4,10,7,.2])]):
    pipe(c,path,r,12,4)
    if j<3:
        for a in (-1,1):
            strand=[V(p)+Y*width*.94+X*(a*width*.23) for p,width in zip(path,r)]
            pipe(0xFFFAE6 if a>0 else 0xD6C7A5,strand,[.15,.92,.81,.14],6,5)
for i in range(11):
    t=i/10
    ball(hair if i%2 else 0xD3C3AC,(-6+t*78,114-36*t+5*sin(pi*t),1442+59*t*t),(11,10,17),(.73,.1,.52*(-1)**i),n=9)
finish()
bpy.context.view_layer.update()

def bake():
    # Bake contact shadows across connected and independent garment pieces.
    # The smooth per-vertex result follows the character as the arena changes.
    parts=[obj for obj in scene.objects if obj.type=='MESH']
    vs=[];fs=[]
    for obj in parts:
        mesh=obj.data
        mesh.calc_loop_triangles()
        start=len(vs)
        vs.extend([v.co+obj.location for v in mesh.vertices])
        fs.extend([tuple(start+j for j in tri.vertices) for tri in mesh.loop_triangles])
    bvh=BVHTree.FromPolygons(vs,fs,all_triangles=True)
    rays=[]
    ns=20 if '--fast' not in sys.argv else 6
    for i in range(ns):
        a=2.3999632*i
        z=sqrt((i+.5)/ns)
        r=sqrt(1-z*z)
        rays.append(V((cos(a)*r,sin(a)*r,z)))
    for obj in parts:
        mesh=obj.data
        colors=mesh.color_attributes['Paint'].data
        links=[[] for i in mesh.vertices]
        for e in mesh.edges:
            a,b=e.vertices
            links[a].append(b);links[b].append(a)
        ao=[]
        for v in mesh.vertices:
            p=obj.location+v.co
            n=v.normal.normalized()
            head=obj.name=='AnaHead'
            point=p+n*(.00068 if head else .0012)
            radius=.033 if head else .108
            rot=n.to_track_quat('Z','Y')
            occlusion=0
            for d in rays:
                hit=bvh.ray_cast(point,rot@d,radius)[3]
                if hit is not None:
                    occlusion+=max(0,1-hit/radius)**.78
            ao.append(occlusion/ns)
        for i,n in enumerate(links):
            weight=.55*ao[i]+.45*sum(ao[j] for j in n)/max(1,len(n))
            color=colors[i].color_srgb
            strength=(.45 if head else .52)*weight
            # A soft warm bounce from the ground and cool ambient shadow tint.
            colors[i].color_srgb=(min(1,color[0]*(1.075-strength)),
                                  min(1,color[1]*(1.065-strength)),
                                  min(1,color[2]*(1.055-strength*.8)),1.)
        print('Baked vertex visibility',obj.name,flush=True)

bake()
bpy.ops.export_scene.gltf(filepath=str(out/'ana.glb'),export_format='GLB',export_yup=True,export_texcoords=True,export_animations=False,export_cameras=False,export_lights=False)
# Isolate the array work from Blender's own native libraries on Windows.
if os.name=='nt':
    import subprocess
    subprocess.run([os.environ.get('ANA_TEXTURE_PYTHON','python'),'-B',str(out/'build_ana.py'),'--maps-only'],
                   cwd=out,check=True,creationflags=subprocess.CREATE_NO_WINDOW)
else:
    finish_materials(out/'ana.glb')
print('Ana GLB bytes:',(out/'ana.glb').stat().st_size)
