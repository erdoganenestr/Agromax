import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
np.random.seed(45)
h,w=850,1500
y,x=np.mgrid[:h,:w]
u=(x-750)*.88+(y-425)*.475
v=-(x-750)*.475+(y-425)*.88
def noise(r):
 return gaussian_filter(np.random.randn(h,w),r)*max(1,3.4*r)
a=noise(2)*.08+noise(6)*.05+noise(26)*.06+noise(0)*.09
img=np.zeros((h,w,3))
for i,c in enumerate([-1100,-710,-410,410,690,1100][:-1]):
 for j,d in enumerate([-1100,-510,-220,220,510]):
  l=[-710,-410,410,690,1100][i]
  b=[-510,-220,220,510,1100][j]
  mask=(u>=c)&(u<l)&(v>=d)&(v<b)
  color=[[87,108,43],[157,146,80],[106,125,49],[73,90,33],[160,125,67],[56,88,34]][(i*3+j*7)%6]
  if i==j==2:color=[79,126,42]
  z=(v if (i+j)%3==0 else u)[mask]+a[mask]
  k=np.minimum.reduce([u[mask]-c,l-u[mask],v[mask]-d,b-v[mask]])
  field=(1+a[mask]+.095*np.sin(z*1.07)-.19*(z%61<3)-.16*((z+9)%61<3)-.24*(k<12))[:,None]*color
  img[mask]=np.where((k<3)[:,None],(1+a[mask,None])*[186,166,116],field)
I=Image.fromarray(np.clip(img,0,255).astype('uint8'))
D=ImageDraw.Draw(I,'RGBA')
for U,V in [(-410,t) for t in range(-770,760,6) if t%121<91]+[(t,220) for t in range(-1100,1100,6) if t%360<230]+[(690,t) for t in range(-800,800,5)]:
 X=750+.88*U-.475*V+np.random.randn()*5;Y=425+.475*U+.88*V+np.random.randn()*4
 r=np.random.uniform(4,15)
 for t,col in [(1,(10,22,12,140)),(0,(27,45,15,255)),(-.35,(60,80,26,225)),(-.58,(118,132,48,175))]:
  R=r if t>=0 else .65*r
  D.ellipse((X+t*r-R,Y+t*r-R,X+t*r+R,Y+t*r+R),fill=col)
I.filter(ImageFilter.GaussianBlur(.65)).save('public/arazi.webp',quality=90)
