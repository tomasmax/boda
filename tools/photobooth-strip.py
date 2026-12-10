# Builds src/assets/hero-photobooth.png from the two scanned photobooth strips (transparent PNGs).
# Usage: python tools/photobooth-strip.py <stripA.png> <stripB.png> <out.png>  (needs Pillow). Prints {size, cells} for Hero.astro.
import sys, math, json
from PIL import Image, ImageOps, ImageFilter, ImageDraw
A=sys.argv[1]; B=sys.argv[2]; out=sys.argv[3]
H=1300; BORDER=8; IVORY=(249,246,238,255)
specs=[
 (A, 973, None, [[(95,25),(860,25),(860,950),(95,955)], [(90,965),(875,965),(905,1935),(65,1935)]]),
 (B, 852, 1918, [[(55,25),(775,25),(785,935),(50,935)], [(50,945),(790,945),(800,1915),(45,1915)]]),
]
def tint(im):
    a=im.getchannel('A'); g=ImageOps.autocontrast(ImageOps.grayscale(im.convert('RGB')),cutoff=0.5)
    sep=ImageOps.colorize(g,black=(28,20,14),mid=(128,104,80),white=(240,228,206))
    s=Image.blend(g.convert('RGB'),sep,0.35).convert('RGBA'); s.putalpha(a); return s
strips=[]
for path,dw,cut,quads in specs:
    im=Image.open(path).convert('RGBA'); sw,sh=im.size; k=sw/dw
    if cut: im=im.crop((0,0,sw,int(cut*k)))
    bb=im.getchannel('A').getbbox(); im=im.crop(bb)
    f=H/im.height; im=im.resize((round(im.width*f),H),Image.LANCZOS)
    q=[[((x*k-bb[0])*f,(y*k-bb[1])*f) for x,y in quad] for quad in quads]
    im=tint(im); P=BORDER+4
    pad=Image.new('RGBA',(im.width+2*P,im.height+2*P),(0,0,0,0)); pad.alpha_composite(im,(P,P))
    q=[[(x+P,y+P) for x,y in quad] for quad in q]
    # inset each frame a little so the scanned dark edge does not show
    def inset(quad,d=10):
        cx=sum(p[0] for p in quad)/4; cy=sum(p[1] for p in quad)/4
        return [(x+(d if x<cx else -d), y+(d if y<cy else -d)) for x,y in quad]
    q=[inset(quad) for quad in q]
    photo=Image.new('L',pad.size,0); dr=ImageDraw.Draw(photo)
    for quad in q: dr.polygon(quad,fill=255)
    # frames only (drop the scanned dark edge), anti-aliased
    photo=photo.filter(ImageFilter.GaussianBlur(0.6))
    # one ivory card per strip: the outline of both frames together, grown by BORDER
    hull=Image.new('L',pad.size,0); ImageDraw.Draw(hull).polygon([q[0][0],q[0][1],q[1][2],q[1][3]],fill=255)
    ring=hull.filter(ImageFilter.MaxFilter(2*BORDER+1)).filter(ImageFilter.GaussianBlur(0.7))
    card=Image.new('RGBA',pad.size,IVORY); card.putalpha(ring)
    pad.putalpha(photo); card.alpha_composite(pad)
    cb=ring.getbbox(); card=card.crop(cb); q=[[(x-cb[0],y-cb[1]) for x,y in quad] for quad in q]
    strips.append((card,q))
rots=[-2.2,1.6]; gap=-30; pieces=[]
for (im,q),r in zip(strips,rots):
    w,h=im.size; rim=im.rotate(r,resample=Image.BICUBIC,expand=True); t=math.radians(r)
    cx,cy,ncx,ncy=w/2,h/2,rim.width/2,rim.height/2
    tr=lambda p:((p[0]-cx)*math.cos(t)+(p[1]-cy)*math.sin(t)+ncx, -(p[0]-cx)*math.sin(t)+(p[1]-cy)*math.cos(t)+ncy)
    pieces.append((rim,[[tr(p) for p in quad] for quad in q]))
W=pieces[0][0].width+pieces[1][0].width+gap; Hc=max(p[0].height for p in pieces)
canvas=Image.new('RGBA',(W,Hc),(0,0,0,0)); x=0; offs=[]
for rim,q in pieces:
    y=(Hc-rim.height)//2; canvas.alpha_composite(rim,(x,y)); offs.append((x,y,q)); x+=rim.width+gap
cells=[[[round(px+x0),round(py+y0)] for px,py in q[row]] for row in range(2) for x0,y0,q in offs]
bb=canvas.getchannel('A').getbbox(); canvas=canvas.crop(bb)
cells=[[[px-bb[0],py-bb[1]] for px,py in c] for c in cells]
canvas.save(out,optimize=True); print(json.dumps({'size':canvas.size,'cells':cells}))
