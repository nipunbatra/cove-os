"""Check for a real signal in both bundled soundtracks without a speaker or microphone."""
from array import array
import json
from math import sqrt
from pathlib import Path
from subprocess import check_output
import sys
import wave

examples = Path(__file__).resolve().parents[1] / 'examples'


def samples(raw):
    data = array('h',raw)
    if sys.byteorder != 'little':
        data.byteswap()
    assert len(data)==24000*12
    for i in range(0,len(data),24000):
        segment = data[i:i+24000]
        rms = sqrt(sum(x*x for x in segment)/len(segment))
        assert 100 < rms < 8000, (i,rms)
        assert max(map(abs,segment))<32767, 'Clipping'
    return data


with wave.open(str(examples/'Surf.wav')) as audio:
    assert audio.getnchannels()==1 and audio.getframerate()==24000 and audio.getsampwidth()==2
    surf = samples(audio.readframes(audio.getnframes()))

movie = str(examples/'Tides.mp4')
metadata = json.loads(check_output(['ffprobe','-v','error','-show_streams','-of','json',movie]))
streams = {s['codec_type']:s for s in metadata['streams']}
assert streams['video']['codec_name']=='h264' and streams['audio']['codec_name']=='aac'
assert abs(float(streams['video']['duration']) - float(streams['audio']['duration'])) < .05
decoded = samples(check_output(['ffmpeg','-v','error','-i',movie,'-vn','-t','12','-ar','24000','-ac','1','-f','s16le','pipe:1']))
correlation = sum(x*y for x,y in zip(surf,decoded))/sqrt(sum(x*x for x in surf)*sum(y*y for y in decoded))
assert correlation>.90, correlation
print(f'12 s WAV and H.264/AAC matched at {correlation:.4f}, no silent seconds or clipping')
