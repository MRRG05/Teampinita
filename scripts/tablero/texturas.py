# Madera y pergamino para los paneles (se repiten sin costura). python3 scripts/tablero/texturas.py
import numpy as np
from PIL import Image
r = np.random.default_rng(4); N = 384
def ruido(fx, fy, oct=5):
    s = np.zeros((N, N)); X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N)
    for _ in range(46 * oct // 5):
        a, b = r.integers(-fx, fx + 1), r.integers(-fy, fy + 1); s += np.cos(2 * np.pi * (a * X + b * Y + r.random())) / (1 + np.hypot(a / fx, b / fy) * 3)
    return (s - s.min()) / (s.max() - s.min())
y = np.arange(N) / N
veta = ruido(2, 26); fino = ruido(3, 90); g = np.sin(2 * np.pi * (6 * y[:, None] + veta * 1.6)) * .5 + .5
m = .55 * g + .3 * fino + .15 * veta
wood = np.array([74, 40, 22]) + (np.array([122, 72, 40]) - np.array([74, 40, 22])) * m[..., None]
Image.fromarray(wood.clip(0, 255).astype('uint8')).save('src/zonas/arte/madera.webp', quality=70)
p = .6 * ruido(5, 5) + .25 * ruido(20, 20) + .15 * r.random((N, N))
par = np.array([233, 214, 172]) + (np.array([251, 241, 214]) - np.array([233, 214, 172])) * p[..., None]
Image.fromarray(par.clip(0, 255).astype('uint8')).save('src/zonas/arte/pergamino.webp', quality=72)
