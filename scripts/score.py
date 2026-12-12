"""Original looping scores. Rebuild with numpy, scipy, soundfile and ffmpeg."""
import functools
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 32000
OUT = Path(__file__).resolve().parents[1] / 'public/music'
# bpm, tonic, voice, progression, two or four phrases of 8 eighth notes/bar.
# '-' holds, '.' rests, a..g are scale degrees 8..14.
scores = {
 'title': (132, 62, 'brass','15643425 45631525',
 '1.355-63 2-5-7-52 3-65a-76 5---..43 3.577-5a 6-43a-65 4-236-44 5---.235 '
 '6-66a-65 7-77b-75 a-76a-3- 5---.53. 1.355-63 2-5-7-52 4-546-72 a---..55'),
 'map': (104,65,'flute','14362515 43625145 64153625 43625125',
 '3--21-5. 6-5-4-.. 5-3-2-3. 1---.321 2-46a-6. 5-23--2. 1---.235 2---.... '
 '6-56a-65 7-53--.. 3--56-a. 9-6-4-.. 5--23-52 3---..13 4-65--43 2---..5. '
 'a-76a-3- 4-6-5-4. 3-5aa-76 7---..52 3-57b-7. a-6-3-1. 2--46-54 5---.... '
 '6-56a-65 7-53--.. 3--56-a. 9-6-4-.. 5--23-52 3---..13 4-32--46 5---..2.'),
 'shop': (112,63,'bell','14251325 46362515',
 '3.5.6-5. 4.6.a-6. 2.4.6.54 2---.... 3.5.7-5. 3.6.a-6. 4-6.4-2. 5---.... '
 'a-6.5.4. 3-6.3-.. 7-5.3.5. 6---.... 4.6.a.64 5.7.b-2. 1---3.5. 2---....'),
 'wild': (145,62,'pluck','16451655 46451625',
 '1.3.5-13 6.35a-65 4.6.5.4. 2--32-.. 1.3.5-13 6.35a-65 7.525.72 5---5.3. '
 '4-46a-64 3.653-1. 4-46a-54 5---2.5. a.757.51 6.343-1. 2-46a-64 5---..53'),
 'pvp': (156,64,'saw','16451647 67136155',
 '1-115-32 3-656-53 4-446-54 2-5-7-52 1-115-32 3-656-53 4-65a-64 7---.752 '
 '6--5a-65 7--5b-75 a-75a-31 3---..35 6--5a-65 5-3-1-23 2-527-52 5---5257'),
 'boss': (128,60,'brass','11651145 67136515',
 '1--.1-25 3--.5-31 6--.6-53 2-5-7--- 1--.1-25 3--.5-31 4-61a-65 5---2-3- '
 '6-6-a-65 7-7-b-75 a-75a-31 3---5--- 6-36a-65 7-527-52 1-3-5-7- a---.751'),
 'results': (102,67,'bell','14251345',
 '3-5-6-.. a-64--.. 2-4-6-54 5---.... 3-5-a-75 6-3-1-.. 4-56a-64 5---..2.'),
 'victory': (124,63,'brass','11451625 45631551',
 '1.111-35 a---5--- 6.66a-65 7---5-2- 3.535-3. 6-3-a-6. 4-6-a-64 5---.355 '
 '6-46a-65 7-57b-75 a-76a-3- 5---.535 1-35a-53 2-57b-75 5-7-b-7- a-------')
}

@functools.lru_cache(None)
def note(kind, key, length):
    hz = 440 * 2 ** ((key-69)/12)
    tail = .42 if kind in ['bell','pluck','piano'] else .12
    t = np.arange(int((length+tail)*SR)) / SR
    rng = np.random.default_rng(key)
    x = 2*np.pi*hz*t
    attack = .006
    env = np.exp(-np.maximum(0,t-length)*5/tail)
    if kind == 'bass':
        y = np.sin(x+.7*np.exp(-12*t)*np.sin(x))+.22*np.sin(x*2)
        env *= np.exp(-2.8*t)
    elif kind in ('hat','snare','kick'):
        noise = rng.normal(0,.7,len(t))
        y = sosfilt(butter(2, .49 if kind=='hat' else .12,'highpass',output='sos'),noise)
        if kind=='kick':
            y = np.sin(2*np.pi*52*t+19*(1-np.exp(-37*t)))+.16*y*np.exp(-120*t)
        if kind=='snare':
            y += np.sin(2*np.pi*184*t+2*(1-np.exp(-66*t)))*np.exp(-12*t)
        env *= np.exp(-t*dict(hat=46,snare=18,kick=14)[kind])
        attack = .001
    elif kind in ('piano','bell','pluck'):
        ratio = {'piano':1.001, 'bell':3.01, 'pluck':2.002}[kind]
        y = np.sin(x+1.4*np.exp(-9*t)*np.sin(x*ratio))+.26*np.sin(2.004*x)
        env *= np.exp(-t*(4 if kind=='pluck' else 2.3))
    elif kind=='flute':
        attack=.045
        y=np.sin(x+.15*np.sin(33*t))+.2*np.sin(2*x)+.07*np.sin(3*x)+rng.normal(0,.018,len(t))
    else:
        attack={'strings':.15,'brass':.028,'saw':.009}[kind]
        y=sum(np.sin(x*h*detune+.075*np.sin(t*31)) / h**(1.45 if kind=='strings' else 1.06)
              for detune in (.997,1.003) for h in range(1,8))*.48
        env *= .68+.32*np.exp(-6*t)
    return (env*y*np.minimum(1,t/attack)).astype('f')

def render(name,bpm,root,lead,harmony,melody):
    minor=name in ('pvp','boss','wild')
    scale=[0,2,3,5,7,8,10] if minor else [0,2,4,5,7,9,11]
    beat=60/bpm
    chords=harmony.replace(' ','')
    phrases=melody.split()
    assert len(phrases)==len(chords) and all(len(p)==8 for p in phrases)
    size=round(beat*SR*4*len(chords))
    mix=np.zeros((size,2),'f')
    def put(what,when,degree,duration,vol,pan=0,shift=0):
        step=degree-1
        key=root+scale[step%7]+12*(step//7)+shift
        y=note(what,key,round(duration*beat,4))
        start=round(when*beat*SR)%size
        block=y[:,None]*np.array([1-pan,1+pan])*vol
        n=min(len(y),size-start)
        mix[start:start+n]+=block[:n]
        if n<len(y):mix[:len(y)-n]+=block[n:]
    for bar,(ch,phrase) in enumerate(zip(chords,phrases)):
        d=int(ch)
        t=bar*4
        half=bar>=len(chords)//2
        swing=.095 if name in ('map','shop','results','wild') else 0
        for i,c in enumerate(phrase.replace('9','b')):
            if c in '-.':continue
            deg='01234567abcdefg'.index(c)
            length=1
            while i+length<8 and phrase[i+length]=='-':length+=1
            pos=t+i/2+i%2*swing
            voice='bell' if name=='map' and bar//8 in (1,3) else lead
            put(voice,pos,deg,length*.45,.39 if voice!='bell' else .28,.06)
            if half and length>=2:
                put('flute' if minor else 'strings',pos,deg-7,length*.48,.2,-.22)
        for i in range(3):
            n=d+2*i
            if n>7:n-=7
            put('strings',t,n-7,3.9,.103,(i-1)*.42)
            for off in ([.5,1.5,2.5,3.5] if minor else [1,3]):
                put('piano',t+off+swing+.012*i,n-7,.32,.133,-.27)
        for j in range(8):
            pos=t+j*.5+swing*(j%2)
            if minor or half or j%2==0:
                put('pluck' if minor else 'piano',pos,d+[0,4,7,2,4,2,7,4][j]-7,.38,.134,.42)
            if j%2==0 or minor:
                put('bass',pos,d+(4 if j in (3,6,7) else 0)-14,.42 if minor else .75,.43)
            if j in (0,4) or (minor and j in (3,7)):put('kick',pos,1,.4,.55)
            if j in (2,6) or (bar%4==3 and j==7):put('snare',pos,2,.36,.26 if minor else .15)
            put('hat',pos,2,.22,.17 if j%2 else .09,.3)
    dry=mix.copy()
    for delay,vol in ((.037,.1),(.071,.07),(.117,.05),(.21,.04),(beat*.75,.128),(beat*1.5,.06)):
        mix+=np.roll(dry[:,::-1],round(delay*SR),axis=0)*vol
    mix=np.tanh(mix*.96)*.83
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/'loop.wav'
        sf.write(wav,mix,SR)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-b:a','112k',str(OUT/(name+'.mp3'))],check=True)
    print(name,round(size/SR,1),'s',round(10*np.log10((mix**2).mean()),1),'dB RMS',flush=True)
    note.cache_clear()

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    for key,args in scores.items():
        render(key,*args)
