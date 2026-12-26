# snow and water on the windscreen, from three Nano Banana 3 pictures: python3 art/frost.py <clumps> <drops> <crust>  -> tex/x_flakes.webp (25 clumps: R light, G cover, B height), tex/x_frost.webp (R packed snow, G its height, B water beads)
import sys, numpy as np; from PIL import Image; from scipy import ndimage as nd
load=lambda p,n:np.asarray(Image.open(p).convert('RGB').resize((n,n),Image.LANCZOS)).astype(np.float32)/255
lum=lambda a:a@np.array([.2126,.7152,.0722],np.float32)
C,D,K=sys.argv[1:4]; N=2048; T=256; a=lum(load(C,N)); a=np.clip(a-.035,0,1); out=np.zeros((T*5,T*5,3),np.float32); H=int(N*.083)      # the 25 lie in even rows; each is centred on its own light
for k in range(25):
    cy,cx=int(N*(.14+.1825*(k//5))),int(N*(.135+.1825*(k%5))); q=a[cy-H:cy+H,cx-H:cx+H]; oy,ox=nd.center_of_mass(nd.gaussian_filter(q,4)**2); cy+=int(oy-H); cx+=int(ox-H); b=a[cy-H:cy+H,cx-H:cx+H].copy(); yy,xx=np.mgrid[-1:1:2j*H,-1:1:2j*H]; b*=np.clip((1-np.hypot(yy,xx))/.10,0,1)
    b=np.asarray(Image.fromarray(b).resize((T-16,T-16),Image.LANCZOS)); b=np.pad(np.clip(b,0,1),8); cov=np.clip(nd.gaussian_filter(b,1.2)*3.4,0,1)**.8; r,c=divmod(k,5); out[r*T:r*T+T,c*T:c*T+T]=np.stack([np.clip(b/max(np.percentile(b,97),.2),0,1),cov,np.clip(nd.gaussian_filter(b,5)*1.8,0,1)],2)
Image.fromarray((out*255).astype(np.uint8)).save('tex/x_flakes.webp',quality=92)
def seam(x,e=220):      # the last strip melts into the first
    n=x.shape[0]-e; w=np.linspace(0,1,e,dtype=np.float32); w=w*w*(3-2*w); y=x[:n].copy(); y[:e]=x[:e]*w[:,None]+x[n:]*(1-w[:,None]); z=y[:,:n].copy(); z[:,:e]=y[:,:e]*w[None]+y[:,n:]*(1-w[None]); return z
k=lum(load(K,1244)); k=k/nd.gaussian_filter(k,120)*.62; k=seam(k); h=nd.gaussian_filter(k,3,mode='wrap')*.4+nd.gaussian_filter(k,9,mode='wrap')*.6; h=(h-np.percentile(h,1))/(np.percentile(h,99)-np.percentile(h,1))
d=lum(load(D,1244)); d=np.clip(d-nd.minimum_filter(nd.gaussian_filter(d,14),61)*1.0-.03,0,1)*1.35; d=seam(d,120)[:1024,:1024] if False else seam(d)
Image.fromarray((np.clip(np.stack([k,h,d],2),0,1)*255).astype(np.uint8)).save('tex/x_frost.webp',quality=92); print(k.shape,k.min(),k.max())
