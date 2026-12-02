# A public-domain scan -> a one-channel "ink map" WebP: 255 = full ink, 0 = bare paper. The hero shader tints it.
# Local darkness (blur minus pixel) picks the drawn line out of the toned paper, as in leo-strokes.py.
# usage: python3 ink-layer.py <scan.jpg> <out.webp> [crop W:H:X:Y|full] [width] [sigma] [gain] [floor]
# prints coverage (share of pixels above 40/255) and exits 1 unless 0.01 <= coverage <= 0.40
import sys, subprocess, tempfile, os
src, out = sys.argv[1:3]
crop = sys.argv[3] if len(sys.argv) > 3 else 'full'
width = int(sys.argv[4]) if len(sys.argv) > 4 else 2400
sigma = float(sys.argv[5]) if len(sys.argv) > 5 else 12
gain = float(sys.argv[6]) if len(sys.argv) > 6 else 6
floor = float(sys.argv[7]) if len(sys.argv) > 7 else 6
pre = '' if crop == 'full' else f'crop={crop},'
graph = (f'[0:v]{pre}scale={width}:-2,format=gray,gblur=sigma=1.0,split[a][b];[b]gblur=sigma={sigma}[bl];'
         f'[bl][a]blend=all_mode=subtract,lut=y=clip((val-{floor})*{gain}\\,0\\,255)')
with tempfile.TemporaryDirectory() as d:
    png = os.path.join(d, 'ink.png')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-filter_complex', graph, '-frames:v', '1', png], check=True)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    subprocess.run(['cwebp', '-quiet', '-q', '65', png, '-o', out], check=True)
coverage = sum(1 for v in raw if v > 40) / len(raw)
print(f'coverage={coverage:.3f} size={os.path.getsize(out) // 1024}KB')
sys.exit(0 if 0.01 <= coverage <= 0.40 else 1)
