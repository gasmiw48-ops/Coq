from fr_outils import *
def rr1(l,h,r,n=8): return np.concatenate([np.stack([sx*(l/2-r)+r*np.cos(t),sy*(h/2-r)+r*np.sin(t)],-1) for sx,sy,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for t in [np.linspace(a,a+PI/2,n)]])
def plaque_ronde(w,h,r,ep,b=.005): return plaque(rr1(w,h,r),ep,min(b,ep*.3))
