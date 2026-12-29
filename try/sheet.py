import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/*.png'));ims=[]
for f in fs:
    try: i=Image.open(f).convert('RGB'); ims.append(i.resize((270,round(i.height*270/i.width))))
    except Exception as e: print(f,e)
c=8;h=max(i.height for i in ims)+8;s=Image.new('RGB',(c*278,h*((len(ims)+c-1)//c)),(255,0,255))
for k,i in enumerate(ims): s.paste(i,(k%c*278,k//c*h))
s.save(sys.argv[2]);print(s.size)
import base64
for q in (60,45,30):
    s.save('/tmp/s.jpg',quality=q)
b=base64.b64encode(open('/tmp/s.jpg','rb').read()).decode()
print('SHEET-BEGIN')
for i in range(0,len(b),4000): print('SHEET:'+b[i:i+4000])
