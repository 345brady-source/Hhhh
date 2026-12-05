# Make a dark-background version of a logo: lift it off white, turn dark neutral ink to light ink, keep brand colours.
import sys, colorsys
from PIL import Image
INK=(238,240,243)
def conv(src,dst):
    im=Image.open(src).convert('RGBA'); w,h=im.size; px=im.load()
    out=Image.new('RGBA',(w,h)); po=out.load()
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if a==0: po[x,y]=(0,0,0,0); continue
            # un-blend from white: foreground alpha and colour
            fa=max(255-r,255-g,255-b)/255.0
            if fa<0.02: po[x,y]=(0,0,0,0); continue
            fr,fg,fb=[min(255,max(0,(c-255*(1-fa))/fa)) for c in (r,g,b)]
            A=int(a*fa)
            hh,l,s=colorsys.rgb_to_hls(fr/255,fg/255,fb/255)
            if s<0.38 or l<0.22:
                # neutral or very dark ink -> light ink, keeping its tone order
                t=1-l*0.35
                c=tuple(int(INK[i]*t+ (1-t)*160) for i in range(3))
            else:
                l2=max(l,0.58); rr,gg,bb=colorsys.hls_to_rgb(hh,l2,min(1,s))
                c=(int(rr*255),int(gg*255),int(bb*255))
            po[x,y]=(*c,A)
    bb=out.getbbox(); out=out.crop(bb) if bb else out
    out.save(dst,optimize=True)
for a in sys.argv[1:]:
    s,d=a.split('=',1); conv(s,d); print('ok',d)
