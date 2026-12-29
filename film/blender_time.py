# 블렌더를 그래픽카드 없이 돌릴 때 한 장에 얼마나 걸리는지 재는 것
# pip install bpy==5.3.1  (파이썬 3.13)   실행: mkdir -p out; python blender_time.py 1280 720 48
# 결과: 코어 두 개, 그래픽카드 없음, 1280x720, 표본 48, 안개 있음 -> 한 장 122~125초
import bpy, time, math, random, sys
from mathutils import noise, Vector
W,H,S=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=S
sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.05
sc.cycles.max_bounces=4; sc.cycles.volume_bounces=0
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.use_motion_blur=False
sc.view_settings.view_transform='AgX'
t=time.time()
# 눈 덮인 골짜기
n=700; size=6000
vs=[];fs=[]
for j in range(n):
    for i in range(n):
        x=(i/(n-1)-.5)*size; y=(j/(n-1)-.5)*size
        r=abs(x+180*math.sin(y/900))
        base=min(1,max(0,(r-160)/900))**1.3*620
        h=base*(0.65+0.7*noise.fractal(Vector((x/900,y/900,3.1)),.9,2.1,7))
        vs.append((x,y,max(h,-3)))
for j in range(n-1):
    for i in range(n-1):
        a=j*n+i; fs.append((a,a+1,a+n+1,a+n))
m=bpy.data.meshes.new('land'); m.from_pydata(vs,[],fs); m.update()
m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
land=bpy.data.objects.new('land',m); sc.collection.objects.link(land)
def mat(name,col,rough,metal=0):
    k=bpy.data.materials.new(name); k.use_nodes=True; b=k.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return k
k=mat('snow',(.82,.86,.92),.75); nt=k.node_tree
geo=nt.nodes.new('ShaderNodeNewGeometry'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); ramp=nt.nodes.new('ShaderNodeValToRGB'); no=nt.nodes.new('ShaderNodeTexNoise'); add=nt.nodes.new('ShaderNodeMath')
no.inputs['Scale'].default_value=.02; add.operation='ADD'
nt.links.new(geo.outputs['Normal'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],add.inputs[0]); nt.links.new(geo.outputs['Position'],no.inputs['Vector'])
mul=nt.nodes.new('ShaderNodeMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value=.35; nt.links.new(no.outputs[0],mul.inputs[0]); nt.links.new(mul.outputs[0],add.inputs[1])
ramp.color_ramp.elements[0].position=.86; ramp.color_ramp.elements[0].color=(.055,.05,.045,1); ramp.color_ramp.elements[1].position=1.02; ramp.color_ramp.elements[1].color=(.8,.85,.92,1)
nt.links.new(add.outputs[0],ramp.inputs[0]); nt.links.new(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
land.data.materials.append(k)
# 언 강
bpy.ops.mesh.primitive_plane_add(size=9000,location=(0,0,2)); w=bpy.context.object; w.data.materials.append(mat('ice',(.10,.15,.19),.18))
# 트러스 다리
st=mat('steel',(.05,.045,.04),.6,.6)
def bar(a,b,r=.55):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cube_add(size=1,location=(a+b)/2); o=bpy.context.object; o.scale=(r,r,d.length); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.data.materials.append(st)
Z=26; cx=0
for s in range(5):
    x0=-200+s*80
    for side in (-4,4):
        bar((x0,side,Z),(x0+80,side,Z),1); bar((x0+8,side,Z+13),(x0+72,side,Z+13),.8); bar((x0,side,Z),(x0+8,side,Z+13)); bar((x0+80,side,Z),(x0+72,side,Z+13))
        for q in range(8): bar((x0+8+q*8,side,Z+(13 if q%2 else 0)),(x0+16+q*8,side,Z+(0 if q%2 else 13)),.45); bar((x0+8+q*8,side,Z),(x0+8+q*8,side,Z+13),.4)
    bar((x0,0,-5),(x0,0,Z),7)
# 하늘과 안개
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wn=wd.node_tree
sky=wn.nodes.new('ShaderNodeTexSky')
try: sky.sky_type='MULTIPLE_SCATTERING'
except Exception:
    try: sky.sky_type='NISHITA'
    except Exception as e: print('sky',e)
sky.sun_elevation=math.radians(7); sky.sun_rotation=math.radians(205); sky.sun_intensity=.5
wn.links.new(sky.outputs[0],wn.nodes['Background'].inputs[0]); wn.nodes['Background'].inputs[1].default_value=.35
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,400)); f=bpy.context.object; f.scale=(6000,6000,900)
fm=bpy.data.materials.new('fog'); fm.use_nodes=True; ft=fm.node_tree; ft.nodes.clear(); o=ft.nodes.new('ShaderNodeOutputMaterial'); v=ft.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=.00022; v.inputs['Anisotropy'].default_value=.5; ft.links.new(v.outputs[0],o.inputs['Volume']); f.data.materials.append(fm)
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; c.lens=32; c.clip_end=20000
co.location=(-150,-620,95); d=Vector((10,0,40))-co.location; co.rotation_mode='QUATERNION'; co.rotation_quaternion=d.to_track_quat('-Z','Y')
print('scene',round(time.time()-t,1),'s',len(fs),'faces')
sc.render.filepath=f'out/t_{W}.png'
t=time.time(); bpy.ops.render.render(write_still=True); print('render',round(time.time()-t,1),'s')
t=time.time(); co.location.x+=4; sc.render.filepath=f'out/t_{W}b.png'; bpy.ops.render.render(write_still=True); print('second',round(time.time()-t,1),'s')
