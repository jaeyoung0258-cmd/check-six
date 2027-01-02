"""들어오는 길을 B-스플라인으로 그려서, 땅과의 거리와 걸리는 중력을 본다"""
import json, math, sys
H=json.load(open('/tmp/w/m6/grid.json')); X0,Z0=-8600,-12000
def g(x,z):
    u,v=(x-X0)/50,(z-Z0)/50; i,j=int(u),int(v); a,b=u-i,v-j
    return (H[j][i]*(1-a)+H[j][i+1]*a)*(1-b)+(H[j+1][i]*(1-a)+H[j+1][i+1]*a)*b
def spl(P,t,dt):
    u=max(0,min(len(P)-3.001,t/dt)); i=int(u); k=u-i; w=[(1-k)**3/6,(3*k**3-6*k*k+4)/6,(-3*k**3+3*k*k+3*k+1)/6,k**3/6]
    return [sum(w[m]*P[min(i+m,len(P)-1)][c] for m in range(4)) for c in range(3)]
def look(P,dt):
    T=(len(P)-3)*dt; out=[]; e=.02
    t=0
    while t<=T+1e-6:
        a,b,c=(spl(P,min(max(t+s,e),T-e) if s==0 else min(max(t,e),T-e)+s,dt) for s in(-e,0,e))
        v=[(c[i]-a[i])/(2*e) for i in range(3)]; A=[(c[i]-2*b[i]+a[i])/e/e for i in range(3)]; V=math.sqrt(sum(q*q for q in v)); f=[q/V for q in v]
        n=[A[0],A[1]+9.81,A[2]]; d=sum(n[i]*f[i] for i in range(3)); n=[n[i]-d*f[i] for i in range(3)]; N=math.sqrt(sum(q*q for q in n))/9.81
        bank=math.degrees(math.acos(max(-1,min(1,n[1]/N/9.81/max(1e-6,math.sqrt(1-f[1]**2))))))
        out.append((t,b,g(b[0],b[2]),V,math.degrees(math.asin(f[1])),math.degrees(math.atan2(f[0],-f[2]))%360,N,bank)); t+=.3
    for t,b,h,V,p,az,N,bk in out: print(f'{t:4.1f} x{b[0]:7.0f} y{b[1]:5.0f} z{b[2]:7.0f} 땅{h:5.0f} 틈{b[1]-h:5.0f} V{V:4.0f} 기울{p:6.1f} 방위{az:6.1f} {N:4.1f}g 눕힘{bk:5.0f}')
if __name__=='__main__':
    S=(-6150,-9960); D=(math.sin(math.radians(84)),-math.cos(math.radians(84)))
    # 끝은 시작점에서 410m 앞, 84도. 거꾸로 돌아가며 방위를 꺾는다
    T=6.6; dt=.6; n=int(round(T/dt)); ys=eval(sys.argv[1]); azs=eval(sys.argv[2]); V=eval(sys.argv[3]) if len(sys.argv)>3 else 245
    end=float(sys.argv[4]) if len(sys.argv)>4 else 410
    P=[]; x,z=S[0]+D[0]*(end+V*dt),S[1]+D[1]*(end+V*dt); 
    def at(A,u):
        u=u*(len(A)-1); i=min(len(A)-2,int(u)); k=u-i; k=k*k*(3-2*k) if len(A)<4 else k; return A[i]*(1-k)+A[i+1]*k
    for j in range(n+3):
        u=1-j/(n+2); P.append((x,at(ys,u),z)); a=math.radians(at(azs,u)); x-=math.sin(a)*V*dt; z+=math.cos(a)*V*dt
    P=P[::-1]; look(P,dt); print([[round(c) for c in p] for p in P])
