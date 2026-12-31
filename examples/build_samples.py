"""Regenerate the optional welcome PDF and motion and surf samples with reportlab, numpy and ffmpeg."""
import subprocess
import numpy as np
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor

c = Canvas('examples/Welcome.pdf', pagesize=(540, 704), invariant=True)
c.setTitle("A field guide to Cove")
c.setAuthor("Cove OS")
ink, light, orange = '#103740', '#f8f5eb', '#ee5735'


def label(x, y, text, size=13, color=ink, font='Helvetica'):
    c.setFillColor(HexColor(color))
    c.setFont(font, size)
    c.drawString(x, y, text)


def base(n):
    c.setFillColor(HexColor(light))
    c.rect(0, 0, 540, 704, fill=1, stroke=0)
    label(42, 655, 'C O V E    /    D E S K T O P    G U I D E', 10, ink, 'Helvetica-Bold')
    label(458, 655, '1.6', 12, ink, 'Helvetica-Bold')
    c.setStrokeColor(HexColor('#bcc6bf'))
    c.line(42, 638, 498, 638)
    c.line(42, 56, 498, 56)
    label(42, 30, 'Cove OS', 11)
    label(466, 30, f'{n} / 3', 11)


base(1)
label(40, 549, 'Welcome to Cove', 54, ink, 'Times-Bold')
label(43, 509, 'A desktop you can take with you.', 20)
c.setFillColor(HexColor('#f5d39b'))
c.roundRect(42, 161, 456, 302, 16, fill=1, stroke=0)
c.setFillColor(HexColor(orange))
c.circle(342, 375, 48, fill=1, stroke=0)
for i, color in enumerate(['#7cc5ba', '#268981', '#0b535d', ink]):
    p = c.beginPath()
    y = 374 - i * 44
    p.moveTo(42, y)
    p.curveTo(226, y+70, 194, y-154, 498, y-13)
    p.lineTo(498, 176)
    p.curveTo(498, 165, 493, 161, 482, 161)
    p.lineTo(58, 161)
    p.curveTo(47, 161, 42, 165, 42, 177)
    p.close()
    c.setFillColor(HexColor(color))
    c.drawPath(p, fill=1, stroke=0)
label(42, 110, 'Start with two windows', 17, ink, 'Helvetica-Bold')
label(42, 86, 'Drag one to the left edge of the screen and the other to the right.')
c.showPage()
for n, title, sections in [
    (2, 'Find your space', [
        ('A desktop for each task','Click the four squares in the menu bar. Use + to add a desktop.','Drag a window preview to another desktop to move it there.'),
        ('Keep a layout','Drag a Code or Browser tab onto the desktop. Arrange the','windows, then choose Window > Save Window Layout.'),
        ('More room for a window','Double-click a title bar to fill the desktop. Double-click again','to restore it. Drag the divider to resize two tiled windows.'),
        ('Use the keyboard','In Files, press F6, then use the arrow keys. Press Space to','preview a file or F2 to rename it. Press F10 for the menus.')]),
    (3, 'Make something', [
        ('Play and preview','Play Tides in Player. Use the speaker in the menu bar to','adjust sound. In Files, press Space to preview a selection.'),
        ('Edit a folder','In Terminal, type code . and press Return. Create a file called','hello.py in Code. Type print(6*7) and click Run to see 42.'),
        ('Recover your work','Use File > Browse Versions to preview an earlier draft. Click','Restore to bring it back, or Save a Copy to keep both files.'),
        ('Back up your desktop','In Settings > Storage, export files and settings separately.','Keep both backups somewhere outside Cove.')])
]:
    base(n)
    label(40, 555, title, 49, ink, 'Times-Bold')
    for j, (name, first, second) in enumerate(sections):
        y = 477 - j * 113
        label(42, y, f'0{j + 1}', 15, orange, 'Helvetica-Bold')
        label(82, y, name, 18, ink, 'Helvetica-Bold')
        label(82, y-29, first)
        label(82, y-48, second)
    c.showPage()
c.save()

# A soft shoreline made from two bands of shaped noise. No recordings.
import wave
rate = 24000
t = np.arange(12 * rate) / rate
rng = np.random.default_rng(14)
swell = (0.5 + 0.5 * np.cos(2*np.pi*t/6))**1.6
def band(f, spread):
    hz = np.fft.rfftfreq(len(t), 1/rate)
    noise = np.fft.rfft(rng.standard_normal(len(t)))
    samples = np.fft.irfft(noise * np.exp(-((hz-f)/spread)**2) * np.minimum(1,hz/90))
    return samples / samples.std()
sound = (.022+.036*swell)*band(230,220) + (.004+.019*swell)*band(1250,1150)
sound *= np.clip(np.minimum(t, 12-t)*8, 0, 1)
with wave.open('examples/Surf.wav','wb') as w:
    w.setparams((1,2,rate,0,'NONE','not compressed'))
    w.writeframes((np.clip(sound,-1,1)*32767).astype('<i2').tobytes())

# A short looping seascape. Draw the moving water at each frame.
proc = subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24',
    '-s','960x540','-framerate','24','-i','-','-i','examples/Surf.wav','-c:a','aac','-b:a','64k','-c:v','libx264','-crf','20',
    '-pix_fmt','yuv420p','-movflags','+faststart','examples/Tides.mp4'],stdin=subprocess.PIPE)
y, x = np.mgrid[0:540,0:960].astype('float32')
x/=960
y/=540
for frame in range(288):
    t=frame*np.pi/144
    rgb = np.zeros((540,960,3),np.float32)
    mix=np.clip(y*1.95,0,1)[:,:,None]
    rgb[:]=[64,87,171]+mix*[191,101,-34]
    dx=(x-.634)*1.78
    dy=y-.415-.05*np.sin(t)
    r=np.hypot(dx,dy)
    rgb+=np.exp(-4*r[:,:,None])*[75,40,6]
    rgb[r<.115]=[255,239,198]
    for j,col in enumerate([[152,90,137],[96,78,148],[44,83,151],[18,63,127],[11,45,90],[8,32,70]]):
        w=.47+.079*j+.042*np.sin(x*7+j*1.4+t)+.021*np.sin(x*10-t*2+j*.6)
        m=y>w
        rgb[m]=col
        rgb[m]+=np.minimum(1,(y-w)[m,None]*18)*[-8,-6,-11]
    proc.stdin.write(np.clip(rgb,0,255).astype('uint8').tobytes())
proc.stdin.close()
assert proc.wait()==0
