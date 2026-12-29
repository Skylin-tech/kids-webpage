"""Joins frames + song into the web video and poster.  usage: python encode.py <work folder>
Each frame holds the picture (top half) and its transparency mask (bottom half); RhymeVideo.jsx joins them on the page."""
import sys, subprocess, numpy as np, imageio_ffmpeg
from PIL import Image
W = sys.argv[1]; ff = imageio_ffmpeg.get_ffmpeg_exe()
a = np.asarray(Image.open(W + '/frames/0148.jpg').resize((960, 1440), Image.LANCZOS)).astype(float)
m = np.clip((a[720:].mean(2, keepdims=True) / 255 - .02) / .96, 0, 1); c = np.clip(a[:720] / np.maximum(m, .02), 0, 255)
Image.fromarray(np.dstack([c, m * 255]).astype(np.uint8)).save('public/rhyme.webp', quality=86, method=6)
subprocess.run([ff, '-y', '-v', 'error', '-framerate', '30', '-i', W + '/frames/%04d.jpg', '-i', W + '/song.wav', '-t', '30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-vf', 'scale=960:1440:flags=lanczos:out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-g', '60', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'public/rhyme.mp4'], check=True)
