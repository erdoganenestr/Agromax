# Run with Blender 4.3 from vitrin/. Studio light by Greg Zaal (Poly Haven, CC0).
import bpy,os,math
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=Path(os.getcwd())/'public'
path=Path(bpy.utils.system_resource('DATAFILES'))/'studiolights/world/studio.exr'
im=bpy.data.images.load(str(path))
im.scale(1024,512)
im.file_format='HDR'
im.filepath_raw=str(dest/'studio.hdr')
im.save()
def mat(n,c,m,r):
 a=bpy.data.materials.new(n)
 a.diffuse_color=(*c,1);a.metallic=m;a.roughness=r
 return a
shell=mat('Porcelain',(.78,.79,.76),.15,.37)
graphite=mat('Graphite',(.029,.033,.034),.52,.31)
titanium=mat('Titanium',(.32,.34,.36),.78,.26)
def block(name,loc,dims,r,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=name;o.dimensions=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=o.modifiers.new('Chamfer','BEVEL');b.width=r;b.segments=5
 bpy.ops.object.modifier_apply(modifier=b.name)
 o.data.materials.append(material)
 return o
body=block('Hull',(0,0,.48),(.86,1.32,.31),.147,shell)
for j in range(7):
 x=(j-3)*.064
 hole=block('Hole',(x,.263,.637),(.032,.198,.057),.014,graphite)
 b=body.modifiers.new('Recess','BOOLEAN');b.object=hole;b.operation='DIFFERENCE'
 bpy.context.view_layer.objects.active=body;bpy.ops.object.modifier_apply(modifier=b.name)
 bpy.data.objects.remove(hole,do_unlink=True)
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
bpy.ops.export_scene.gltf(filepath=str(dest/'airframe.glb'),export_format='GLB',export_apply=True,export_cameras=False,export_lights=False)
