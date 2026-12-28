# Memahat kepala kuda (signed distance field) lalu disimpan sebagai mesh kecil: kuda.json
# Jalankan: python3 kuda.py   (butuh numpy, scipy, scikit-image)
import numpy as np, json, base64, pathlib
from scipy.interpolate import splprep, splev
from skimage.measure import marching_cubes
H=.0165
xs=np.arange(-.46,.60,H);ys=np.arange(.14,1.46,H);zs=np.arange(-.30,.30+H,H)
X,Y=np.meshgrid(xs,ys,indexing='ij')
def spline(p,s=0,n=500):
    p=np.array(p+[p[0]]);t,_=splprep(p.T,s=s,per=True,k=3);return np.array(splev(np.linspace(0,1,n),t)).T
def sdf2(poly):
    d=np.full(X.shape,9.);ins=np.zeros(X.shape,bool)
    for a,b in zip(poly,np.roll(poly,-1,0)):
        e=b-a;px,py=X-a[0],Y-a[1];h=np.clip((px*e[0]+py*e[1])/(e@e+1e-12),0,1)
        d=np.minimum(d,np.hypot(px-e[0]*h,py-e[1]*h))
        c=(a[1]>Y)!=(b[1]>Y);ins^=c&(X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]+1e-12)+a[0])
    return np.where(ins,-d,d)
smin=lambda a,b,k:(lambda h:b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
smax=lambda a,b,k:-smin(-a,-b,k)
body=sdf2(spline([(.25,.12),(.27,.34),(.265,.48),(.19,.62),(.125,.72),(.17,.765),(.27,.735),(.36,.665),(.435,.655),(.485,.72),(.475,.80),(.40,.91),(.32,1.03),(.24,1.13),(.12,1.19),(-.02,1.17),(-.15,1.06),(-.235,.88),(-.27,.66),(-.265,.42),(-.25,.12)]))
Z=zs[None,None,:];x=X[...,None];y=Y[...,None]
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# tebal: leher lebar, moncong ramping
w=.225-.075*S(.35,.80,y)-.035*S(.22,.46,x)*S(.55,.7,y)
d=smax(body[...,None],np.abs(Z)-w,.15)
def ell(c,r):return (np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((np.abs(Z)-c[2])/r[2])**2)-1)*min(r)
d=smin(d,ell((.17,.875,.085),(.135,.135,.075)),.05)           # pipi
d=smin(d,ell((.435,.735,.045),(.07,.075,.062)),.04)           # moncong
d=smin(d,ell((.275,1.035,.095),(.075,.035,.035)),.035)        # alis
d=smax(d,-ell((.29,.985,.150),(.055,.036,.040)),.02)          # rongga mata
d=smin(d,ell((.285,.985,.112),(.034,.030,.030)),.006)         # mata
d=smax(d,-ell((.472,.765,.085),(.020,.026,.030)),.015)        # lubang hidung
def seg(a,b,ra,rb,zz):
    a=np.array(a);b=np.array(b);e=b-a;p=(x-a[0],y-a[1],np.abs(Z)-a[2]);h=np.clip(sum(p[i]*e[i] for i in range(3))/(e@e),0,1)
    return np.sqrt(sum((p[i]-e[i]*h)**2 for i in range(3)))-(ra+(rb-ra)*h)
d=smax(d,-seg((.36,.695,.10),(.52,.690,.02),.011,.013,0),.014) # mulut
ear=seg((.10,1.15,.075),(.095,1.335,.085),.062,.012,0)
ear=smax(ear,-seg((.165,1.20,.095),(.125,1.33,.09),.036,.010,0),.012)
d=smin(d,ear,.03)
# surai: punggung bergerigi
crest=sdf2(spline([(.10,1.21),(.02,1.255),(-.10,1.20),(-.225,1.08),(-.315,.90),(-.352,.68),(-.335,.48),(-.25,.44),(-.20,.66),(-.14,.88),(-.02,1.05)]))[...,None]
ang=np.arctan2(y-.62,x-.30);r=np.hypot(x-.30,y-.62)
wave=np.sin(ang*30+r*9)
mane=smax(crest,np.abs(Z)-(.085+.012*wave),.05)+.010*wave
d=smin(d,mane,.022)
d=np.broadcast_to(d,(len(xs),len(ys),len(zs))).copy()
d[[0,-1]]=1;d[:,[0,-1]]=1;d[:,:,[0,-1]]=1
v,f,_,_=marching_cubes(d,0,spacing=(H,H,H));v+=[xs[0],ys[0],zs[0]]
# haluskan sedikit (Taubin)
import scipy.sparse as sp
n=len(v);e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A=((A+A.T)>0).astype(float);D=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
for _ in range(4):
    v=v+.5*(D@v-v);v=v-.52*(D@v-v)
q=np.round(v*20000).astype('<i2');print(n,len(f))
b=lambda a:base64.b64encode(a.tobytes()).decode()
pathlib.Path(__file__).with_name('kuda.json').write_text(json.dumps({'s':20000,'p':b(q),'i':b(f.astype('<u2'))}))
