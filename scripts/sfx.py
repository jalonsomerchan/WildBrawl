import math,wave,struct,random
random.seed(351)
for name,f,end,d,noise in [('jump',280,940,.16,.03),('hit',190,28,.26,.56),('dash',760,210,.17,.84),('swing',420,68,.13,.69),('special',125,650,.31,.35),('land',96,45,.11,.5),('ko',880,32,.61,.36),('click',680,1040,.08,.04),('start',330,990,.38,.07)]:
 with wave.open('public/assets/sounds/'+name+'.wav','wb') as w:
  w.setparams((1,2,22050,0,'NONE',''))
  phase=z=0
  for i in range(int(d*22050)):
   t=i/(d*22050);phase+=math.tau*(f+(end-f)*t)/22050
   z=z*.64+random.uniform(-1,1)*.36
   v=(math.sin(phase)*(1-noise)+z*noise*1.6)*min(1,t*70)*(1-t)**2
   w.writeframesraw(struct.pack('h',int(22000*v)))
