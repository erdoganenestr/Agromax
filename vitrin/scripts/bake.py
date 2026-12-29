# blender -b -t 2 -P scripts/bake.py -- table
import bpy as b, math,random,sys,os,numpy as np
from math import sin,cos,pi,exp
from mathutils import Vector
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
out=Path('/tmp/studio');out.mkdir(exist_ok=True)
stage=sys.argv[-1]
scene=b.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=2;scene.cycles.use_denoising=False
scene.render.bake.margin=5
scene.world=b.data.worlds.new('Studio')
random.seed(173)
def active(o):
 b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o
def mat(name,c,m=0,r=.5):
 a=b.data.materials.new(name);a.diffuse_color=(*c,1);a.metallic=m;a.roughness=r
 return a
def mesh(name,verts,faces,m,smooth=False):
 data=b.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 obj=b.data.objects.new(name,data);scene.collection.objects.link(obj);data.materials.append(m)
 if smooth:
  for f in data.polygons:f.use_smooth=True
 return obj
def block(name,loc,dims,r,m,seg=3):
 b.ops.mesh.primitive_cube_add(size=1,location=loc);o=b.context.object;o.name=name;o.dimensions=dims
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  mod=o.modifiers.new('Bevel','BEVEL');mod.width=r;mod.segments=seg;b.ops.object.modifier_apply(modifier=mod.name)
  for f in o.data.polygons:f.use_smooth=True
  o.modifiers.new('Weighted','WEIGHTED_NORMAL')
 o.data.materials.append(m);return o
def cyl(name,p,r,h,m,n=24):
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=p);o=b.context.object;o.name=name;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
 return o
def rod(p,q,r,m,n=8):
 d=Vector(q)-Vector(p);o=cyl('Rod',(Vector(p)+Vector(q))/2,r,d.length,m,n)
 o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def plane(name,m,z=0,w=2):
 b.ops.mesh.primitive_plane_add(size=w,location=(0,0,z));o=b.context.object;o.name=name;o.data.materials.append(m);return o
def bake(o,size,c1,c2,scale,depth,rough,stretch=(1,1,1),uv=True):
 print('BAKING',stage,flush=True)
 active(o)
 if uv:
  b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT')
  b.ops.uv.smart_project(angle_limit=1.18,island_margin=.012);b.ops.object.mode_set(mode='OBJECT')
 m=o.data.materials[0];m.use_nodes=True;t=m.node_tree;t.nodes.clear()
 def node(kind):return t.nodes.new('ShaderNode'+kind)
 def link(src,s,dst,k):t.links.new(src.outputs[s],dst.inputs[k])
 output=node('OutputMaterial');coord=node('TexCoord');mul=node('VectorMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=stretch;link(coord,'Generated',mul,0)
 def noise(f,dist):
  v=node('TexNoise');v.inputs['Scale'].default_value=f;v.inputs['Detail'].default_value=6;v.inputs['Roughness'].default_value=.68;v.inputs['Distortion'].default_value=dist;link(mul,0,v,0);return v
 tex=noise(scale,.65);fine=noise(scale*9,.27)
 ramp=node('ValToRGB');cr=ramp.color_ramp;cr.elements[0].position=.26;cr.elements[0].color=(*c1,1);cr.elements[1].position=.7;cr.elements[1].color=(*c2,1)
 if stage=='table':
  cr.elements.new(.36).color=(.54,.413,.29,1);cr.elements.new(.5).color=(.695,.583,.46,1)
 if stage=='muhur':
  cr.elements.new(.527).color=(.012,.059,.036,1);cr.elements.new(.554).color=(.068,.135,.093,1);cr.elements.new(.558).color=(.35,.39,.31,1);cr.elements.new(.565).color=(.019,.072,.049,1)
 link(tex,0,ramp,0)
 mix=node('MixRGB');mix.inputs[0].default_value=.44;link(tex,0,mix,1);link(fine,0,mix,2)
 bump=node('Bump');link(mix,0,bump,'Height');bump.inputs['Distance'].default_value=depth;bump.inputs['Strength'].default_value=.65
 bs=node('BsdfPrincipled');link(bump,0,bs,'Normal');link(ramp,0,bs,'Base Color')
 rr=node('MapRange');rr.inputs[3].default_value=rough[0];rr.inputs[4].default_value=rough[1];link(mix,0,rr,0);link(rr,0,bs,'Roughness')
 emit=node('Emission');link(ramp,0,emit,0)
 maps={}
 for typ in (['EMIT','ROUGHNESS','NORMAL'] if stage=='table' else ['EMIT','ROUGHNESS','NORMAL','AO']):
  fp=out/(stage+typ+'.png')
  if not fp.exists():
   img=b.data.images.new(stage+typ,size,size,alpha=False,float_buffer=False)
   if typ!='EMIT':img.colorspace_settings.name='Non-Color'
   dest=node('TexImage');dest.image=img;t.nodes.active=dest
   link(emit if typ=='EMIT' else bs,0,output,0)
   b.ops.object.bake(type=typ)
   img.filepath_raw=str(fp);img.file_format='PNG';img.save()
  else:
   img=b.data.images.load(str(fp))
   if typ!='EMIT':img.colorspace_settings.name='Non-Color'
  maps[typ]=img
 if stage=='table':return
 def pixels(key):
  ar=np.empty(size*size*4,dtype=np.float32);maps[key].pixels.foreach_get(ar);return ar.reshape(-1,4)[:,0]
 orm=b.data.images.new(stage+'ORM',size,size,alpha=False);orm.colorspace_settings.name='Non-Color'
 data=np.ones((size*size,4),np.float32);data[:,0]=pixels('AO');data[:,1]=pixels('ROUGHNESS');data[:,2]=m.metallic
 orm.pixels.foreach_set(data.ravel());orm.filepath_raw=str(out/(stage+'ORM.png'));orm.file_format='PNG';orm.save()
 t.nodes.clear();output=node('OutputMaterial');bs=node('BsdfPrincipled');link(bs,0,output,0)
 def image(im):
  n=node('TexImage');n.image=im;return n
 link(image(maps['EMIT']),0,bs,'Base Color')
 normal=node('NormalMap');link(image(maps['NORMAL']),0,normal,1);link(normal,0,bs,'Normal')
 separate=node('SeparateColor');link(image(orm),0,separate,0);link(separate,1,bs,'Roughness');link(separate,2,bs,'Metallic')
 group=b.data.node_groups.new('glTF Material Output','ShaderNodeTree');group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
 gl=node('Group');gl.node_tree=group;link(separate,0,gl,0)
def export():
 b.ops.export_scene.gltf(filepath=str(out/(stage+'.glb')),export_format='GLB',export_apply=True,export_cameras=False,export_lights=False,export_image_format='AUTO')
if stage=='table':
 bake(plane('Travertine',mat('Limestone',(.6,.5,.4))),2048,(.33,.25,.17),(.86,.76,.62),5,.002,(.32,.82),(1.55,5,1),False)
gold=mat('Champagne',(.57,.397,.19),.69,.34)
silver=mat('Silver',(.55,.58,.59),.88,.25)
dark=mat('Carbon',(.022,.027,.033),.51,.38)
optic=mat('Lens',(.007,.041,.065),.45,.08)
def finish():
 # Merge static submeshes per material. Preserve moving subassemblies.
 objects=list(scene.objects)
 for ob in objects:
  if ob.modifiers:
   active(ob);b.ops.object.convert(target='MESH')
 for m in list(b.data.materials):
  os=[ob for ob in objects if ob.data.materials and ob.data.materials[0]==m and not ob.name.startswith(('Blade','Wing','Cell'))]
  if len(os)>1:
   active(os[0])
   for o in os:o.select_set(True)
   b.ops.object.join();os[0].name=m.name
   objects=list(scene.objects)
 export()
if stage=='muhur':
 marble=mat('Verde',(.016,.055,.032),.1,.14)
 rock=block('Stone',(0,0,.015),(2.02,2.02,.336),.089,marble,6)
 block('Band',(0,0,-.149),(1.978,1.978,.08),.037,gold)
 block('Plate',(0,0,.174),(1.638,1.638,.054),.023,gold)
 plaque=mat('Code',(.62,.45,.24),.45,.4);plaque.use_nodes=True
 nodes=plaque.node_tree.nodes
 img=nodes.new('ShaderNodeTexImage');img.image=b.data.images.load(str(Path.cwd()/'public/muhur.png'))
 plaque.node_tree.links.new(img.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
 plane('QR',plaque,.203,1.51)
 bake(rock,1024,(.003,.011,.009),(.055,.16,.106),4,.003,(.06,.29),(1,2.35,.75))
 finish()
if stage=='satellite':
 foil=mat('MLI',(.98,.58,.07),.77,.4)
 body=cyl('Spacecraft',(0,0,0),.331,.49,foil,6)
 b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.subdivide(number_cuts=12);b.ops.object.mode_set(mode='OBJECT')
 for v in body.data.vertices:
  v.co*=random.uniform(.976,1.024)
 for z in [-.248,.248]:
  cyl('Frame',(0,0,z),.344,.024,silver,6)
 for i in range(6):
  a=pi*i/3
  cyl('Strut',(.33*sin(a),.33*cos(a),0),.011,.52,silver,8)
 for z,r,h,m in [(.275,.152,.046,dark),(.323,.086,.067,silver),(-.298,.205,.085,dark),(-.38,.173,.119,silver),(-.454,.18,.07,dark),(-.49,.171,.016,gold),(-.501,.142,.013,optic)]:
  cyl('Instrument',(0,0,z),r,h,m)
 for z in [-.345,-.372,-.405]:cyl('Grooves',(0,0,z),.178,.012,dark)
 panel=mat('Sapphire',(.014,.05,.138),.4,.18)
 tint=mat('InGaP',(.008,.024,.082),.33,.25)
 for sign in [-1,1]:
  block('Yoke',(sign*.342,0,0),(.072,.085,.185),.009,dark)
  for k in [-1,1]:
   rod((sign*.37,0,k*.055),(sign*.59,0,k*.112),.012,silver)
   rod((sign*.37,0,k*.055),(sign*.59,0,-k*.112),.009,silver)
  wing=block('Wing',(sign*1.054,0,0),(.973,.039,.523),.009,silver)
  for m in [panel,tint]:
   verts=[];faces=[]
   for i in range(12):
    for j in range(6):
     if (i+j*3)%5 in ([0,1] if m==tint else [2,3,4]):continue
     x=sign*(.615+i*.079);z=(j-2.5)*.083
     k=len(verts);verts.extend((x+a*.037,-.021,z+d*.04) for a,d in [(-1,-1),(1,-1),(1,1),(-1,1)]);faces.append((k,k+1,k+2,k+3))
   cells=mesh('Cell',verts,faces,m);cells.parent=wing;cells.matrix_parent_inverse=wing.matrix_world.inverted()
 bake(body,512,(.43,.156,.012),(1,.731,.21),13,.038,(.09,.58),(1.1,1,1.5))
 finish()
if stage=='airframe':
 shell=mat('Porcelain',(.78,.79,.76),.15,.37)
 graphite=mat('Graphite',(.029,.033,.034),.52,.31)
 titanium=mat('Titanium',(.32,.34,.36),.78,.26)
 body=block('Hull',(0,0,.48),(.86,1.32,.31),.147,shell)
 for j in range(7):
  x=(j-3)*.064
  hole=block('Hole',(x,.263,.637),(.032,.198,.057),.014,graphite)
  cut=body.modifiers.new('Recess','BOOLEAN');cut.object=hole;cut.operation='DIFFERENCE'
  b.context.view_layer.objects.active=body;b.ops.object.modifier_apply(modifier=cut.name)
  b.data.objects.remove(hole,do_unlink=True)
  block('Fin',(x,.263,.611),(.031,.196,.012),.004,graphite)
 for o in [body,block('Joint',(0,0,.386),(.842,1.30,.115),.056,graphite),block('Lower shell',(0,0,.325),(.815,1.237,.123),.058,shell)]:
  for v in o.data.vertices:
   v.co.x*=.915+.125*math.cos(v.co.y*4.4)
   v.co.z-=.102*v.co.y*v.co.y
  for f in o.data.polygons:f.use_smooth=True
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 for i in [-1,1]:
  block('Sensor trim',(i*.182,-.625,.43),(.144,.047,.09),.022,titanium)
  block('Sensor',(i*.182,-.648,.43),(.116,.025,.074),.012,graphite)
  block('Side panel',(i*.445,0,.447),(.021,.325,.027),.009,titanium)
 block('Hatch',(0,-.133,.63),(.39,.296,.018),.008,titanium)
 block('Lid',(0,-.133,.638),(.375,.28,.014),.006,shell)
 block('Gimbal',(0,-.58,.25),(.47,.33,.29),.069,dark)
 for i,m in enumerate([silver,dark,optic]):
  cyl('Eye',(0,-.75-i*.041,.25),.135-.019*i,.055,m,36).rotation_euler.x=pi/2
 for i in [-1,1]:
  for j in [-1,1]:
   x=i*1.01;y=j*.724
   arm=block('Boom',(.58*x,.65*y,.385),(1.137,.163,.148),.055,shell);arm.rotation_euler.z=i*j*.525
   cyl('Bearing',(.38*x,.46*y,.4),.114,.174,titanium)
   for h,r,z,m in [(.2,.133,.453,graphite),(.11,.116,.596,titanium),(.018,.12,.626,silver),(.084,.06,.682,graphite)]:
    cyl('Motor',(x,y,z),r,h,m)
   block('Foot',(x,y,.204),(.087,.114,.395),.031,shell)
   block('Skid',(x,y,.021),(.109,.19,.04),.015,dark)
   vv=[];ff=[]
   for side in [-1,1]:
    for n in range(14):
     a=n/13;w=.018+.054*sin(a*pi);u=side*(.033+a*.63);v=side*.053*a*a
     k=len(vv);vv.extend([(u,v-w,-w*.21),(u,v+w,w*.21)])
     if n:ff.append((k-2,k,k+1,k-1))
   rotor=mesh('Blade',vv,ff,dark);rotor.location=(x,y,.669);rotor.rotation_euler.z=i*j*.76
 active(body);b.ops.object.convert(target='MESH')
 bake(body,512,(.63,.66,.665),(.889,.893,.88),72,.00065,(.25,.47))
 finish()
if stage=='parsel':
 def alt(x,z):
  h=.90*exp(-((x-.66+.21*cos(2*z))**2*.68+(z+.72)**2*.58))+.16*exp(-((x+1.52)**2+(z-.74)**2))+.045*sin(2*x+z)*cos(1.4*z)+.08
  v=h*min(1,(2.17-max(abs(x),abs(z)))*6)
  t=max(0,v*8);f=min(1,max(0,(t%1-.44)/.536))
  return .951+.104*(int(t)+f*f*(3-2*f))+.08*v
 def pos(x,z,h=0):return (x,-z,alt(x,z)+h)
 N=186
 vs=[pos(4.34*(i/N-.5),4.34*(j/N-.5)) for j in range(N+1) for i in range(N+1)]
 faces=[(k,k+N+1,k+N+2,k+1) for j in range(N) for i in range(N) for k in [j*(N+1)+i]]
 top=mesh('Terraces',vs,faces,mat('Earth',(.25,.168,.067)),True)
 uv=top.data.uv_layers.new()
 for l in top.data.loops:
  x,y,_=vs[l.vertex_index];uv.data[l.index].uv=(x/4.34+.5,y/4.34+.5)
 glass=mat('Crystal',(.98,.98,.98),0,.015)
 block('Plinth',(0,0,.29),(4.82,4.82,.56),.062,glass,5)
 for i,col in enumerate([(.209,.111,.052),(.274,.148,.068),(.146,.068,.03),(.091,.046,.02)]):
  verts=[];ff=[]
  for k in range(4):
   for j in range(81):
    a=(-2.17+j*4.34/80);x=a*cos(k*pi/2)+2.17*sin(k*pi/2);y=a*sin(k*pi/2)-2.17*cos(k*pi/2)
    def boundary(t):return .57+t*.095+(.013*sin(6*a+t)+.009*cos(a*15+t*2)+.007*sin(41*a) if t in [1,2,3] else 0)
    m=len(verts)
    for t in [i,i+1]:verts.append((x,y,boundary(t)))
    if j:ff.append((m-2,m,m+1,m-1))
  mesh('Strata',verts,ff,mat('Soil'+str(i),col))
 block('Base',(0,0,.58),(4.33,4.33,.017),.003,mat('Humus',(.106,.054,.031)))
 # Bake the ground before adding the finely cut rows, then shade the rows in real time.
 bake(top,1024,(.098,.042,.013),(.46,.304,.101),43,.007,(.54,1),uv=False)
 R=random.uniform
 def tubes(name,lines,m,sides=5):
  v=[];f=[]
  for pts in lines:
   for j,(p,r) in enumerate(pts):
    d=(Vector(pts[min(len(pts)-1,j+1)][0])-Vector(pts[max(0,j-1)][0])).normalized()
    A=d.orthogonal().normalized();B=d.cross(A);k=len(v)
    for n in range(sides):
     a=2*pi*n/sides;v.append(Vector(p)+r*(A*cos(a)+B*sin(a)))
     if j:
      q=k+n;u=k+(n+1)%sides
      f.append((q-sides,u-sides,u,q))
  mesh(name,v,f,m,True)
 roots=[]
 for i in range(185):
  side=random.randrange(4);a=R(-2.14,2.14);path=[]
  for j in range(5):
   a+=R(-.028,.028)
   path.append(((a*cos(side*pi/2)+2.173*sin(side*pi/2),a*sin(side*pi/2)-2.173*cos(side*pi/2),.943-.042*j),.0055-.001*j))
  roots.append(path)
 tubes('Roots',roots,mat('Root',(.325,.179,.093)),3)
 groups=[([],[]) for _ in range(5)]
 def leaf(p,d,w,g):
  v,f=groups[g];i=len(v);a=R(-pi,pi);r=Vector((cos(a)*w,sin(a)*w,0))
  v.extend([Vector(p),Vector(p)+Vector(d)*.47+r,Vector(p)+Vector(d),Vector(p)+Vector(d)*.47-r]);f.append((i,i+1,i+2,i+3))
 wires=[]
 for j in range(29):
  path=[]
  for k in range(142):
   x=-2.08+k*.0295;z=-1.925+j*.137+.142*sin(x*2.18+j*.15)+.046*cos(x*3.65-j*.07)
   if j in (0,7,14,21,28):
    path.append((pos(x,z,.045),.011))
   else:
    for _ in range(4):
     zz=z+R(-.032,.032);p=pos(x+R(-.022,.022),zz,-.007)
     leaf(p,(R(-.035,.035),R(-.031,.031),R(.054,.108)),R(.014,.035),2 if j in [3,4,5,10,18,19,24] else random.randrange(2))
  if path:wires.append(path)
 tubes('Contours',wires,gold,7)
 branches=[]
 for j in range(16):
  x=(-1 if j%2 else 1)*R(1.62,2.01);z=R(-1.89,1.89)
  base=Vector(pos(x,z));fork=base+Vector((R(-.05,.05),0,R(.095,.15)))
  branches.append([(base,.026),(fork,.017)])
  for k in range(7):
   a=k*.89;tip=fork+Vector((.124*cos(a),.124*sin(a),R(.067,.167)))
   branches.append([(fork,.012),(tip,.003)])
   for n in range(24):
    leaf(tip+Vector((R(-.067,.067),R(-.058,.058),R(-.031,.06))),(R(-.064,.064),R(-.057,.057),R(.022,.094)),R(.011,.028),random.choice([3,4]))
 tubes('Branches',branches,mat('Bark',(.117,.063,.031)))
 for j,(v,f) in enumerate(groups):
  mesh('Field'+str(j),v,f,mat('Crop'+str(j),[(.064,.179,.018),(.16,.29,.045),(.55,.383,.092),(.059,.119,.04),(.18,.229,.085)][j],0,.79))
 finish()
