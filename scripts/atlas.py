from PIL import Image,ImageChops
import sys,glob,os,json,re
root='public/assets/'
def read(prefix):
 return Image.open(glob.glob(sys.argv[1]+'/exec-'+prefix+'*.png')[0]).convert('RGB')
def key(im):
 r,g,b=im.split()
 mask=ImageChops.subtract(ImageChops.darker(r,b),g).point(lambda n:max(0,min(255,510-5*n)))
 im.putalpha(mask)
 return im
def components(im):
 links={};prev=[]
 def base(a):
  while a in links:a=links[a]
  return a
 runs=[]

 data=im.getchannel('A').tobytes()
 for y in range(im.height):
  row=[]
  for m in re.finditer(b'[\x80-\xff]+',data[y*im.width:(y+1)*im.width]):
   l,h=m.span();ids=[base(j) for a,b,j in prev if a<=h and b>=l]
   i=ids[0] if ids else len(runs)
   for j in ids[1:]:
    if j!=i:links[j]=i
   runs.append((l,h,y,i));row.append((l,h,i))
  prev=row
 groups={}
 for l,h,y,i in runs:groups.setdefault(base(i),[]).append((l,h,y))
 def area(group):return sum(h-l for l,h,y in group)
 for group in sorted(groups.values(),key=area,reverse=True):
  if area(group)<300:break
  x=min(a for a,b,y in group);y=group[0][2]
  w=max(b for a,b,y in group)-x;h=group[-1][2]-y+1
  mask=Image.new('L',(w,h))
  for a,b,v in group:mask.paste(255,(a-x,v-y,b-x,v-y+1))
  obj=im.crop((x,y,x+w,y+h));obj.putalpha(mask)
  yield (x+w/2,y+h/2,obj)
def cells(im,n):
 items=list(components(key(im)))[:n*n]
 if len(items)!=n*n:raise ValueError(f'La hoja necesita {n*n} poses. Detectadas {len(items)}')
 print(len(items),[(round(x),round(y)) for x,y,_ in items if _.width>im.width/n*1.35])
 items.sort(key=lambda i:i[1])
 return [im for i in range(0,len(items),n) for _,_,im in sorted(items[i:i+n],key=lambda i:i[0])]
for arg in sys.argv[2:]:
 name,*files=arg.split(':')
 ids='bosque castillo fabrica puerto volcan ciudad jardin hielo templo espacio'.split()
 if name in ('mapExpansion','newPlatforms'):ids=['atlantida','sakura','amatista','regata']
 im=read(files[0])
 if name=='powers':
  icons=cells(im,2)
  assert len(icons)==4
  for i,obj in enumerate(icons):
   obj.resize((144,144),Image.Resampling.LANCZOS).save(root+'effects/power-'+str(i)+'.png')
 elif name=='hero':im.save(root+'hero.webp',quality=94)
 elif name=='logo':
  key(im);im.crop(im.getbbox()).resize((900,510),Image.Resampling.LANCZOS).save(root+'logo.png')
 elif name.startswith('map'):
  n=3 if name=='maps' else 2
  for i in range(n*2):
   w,h=im.width//2,im.height//n;x,y=w*(i%2),h*(i//2)
   im.crop((x+5,y+5,x+w-5,y+h-5)).save(root+'arenas/'+ids[i+(6 if name=='maps2' else 0)]+'.webp',quality=95)
 elif name in ('platform','newPlatforms'):
  for id,(_,_,obj) in zip(ids,sorted(list(components(key(im)))[:len(ids)],key=lambda i:i[1])):
   print(id,obj.size);obj.save(root+'arenas/'+id+'.png')
 else:
  frames=cells(im,4)
  if name.startswith('portrait-'):
   frames[0].save(root+'fighters/'+name.split('-')[1]+'.png')
   continue
  for f in files[1:]:frames+=cells(read(f),8)
  if len(frames)!=144:raise ValueError('Se necesitan tres hojas de 16 + 64 + 64 poses')
  path=root+'fighters/'+name
  frames[0].save(path+'.png')
  sheet=Image.new('RGBA',(1280,2880))
  for i,obj in enumerate(frames):
   obj.thumbnail((158,145),Image.Resampling.LANCZOS)
   sheet.paste(obj,((i%8)*160+80-obj.width//2,(i//8+1)*160-obj.height))
  sheet.save(path+'.webp',quality=94)
  if name=='chispa':
   for w in [192,512]:
    icon=Image.new('RGBA',(w,w),'#0979df');p=Image.open(path+'.png');p.thumbnail((w,w));icon.alpha_composite(p,((w-p.width)//2,w-p.height));icon.save('public/'+str(w)+'.png')
