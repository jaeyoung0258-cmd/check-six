import sys,time; sys.path.insert(0,'/home/claude/check-six/tools/plate/blend')
from mother import *
mode=sys.argv[1]; S=fresh(8,64,64); S.render.fps=FPS; M=dress({}); N=60; S.frame_start=1; S.frame_end=N
if 'b' in mode: bodies(M,N)
ck=chima(M,N); t=time.time()
for f in range(1,N+1):
    S.frame_set(f)
    if f%6==1:
        dg=bpy.context.evaluated_depsgraph_get(); e=ck.evaluated_get(dg); me=e.to_mesh(); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); mw=np.array(ck.matrix_world); W=V@mw[:3,:3].T+mw[:3,3]; print(f, 'y',W[:,2].min().round(2),W[:,2].max().round(2),'z',(-W[:,1]).min().round(2),(-W[:,1]).max().round(2),'x',W[:,0].min().round(2),W[:,0].max().round(2), 'P.z',round(Pose(f-1).z,2), round(time.time()-t,1),flush=True); e.to_mesh_clear()
