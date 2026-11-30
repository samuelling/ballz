# The half-painted stage of the face: mostly grey clay, the makeup only just started. Run after paint.py.
import numpy as np
from PIL import Image
a = Image.open('/home/claude/rend/clown_tex.png').convert('RGB')
g = np.asarray(Image.open('/home/claude/samuelling/scultera/sam/take4/texture.jpg').convert('L').resize(a.size)).astype(float)
g = np.clip((g - 128) * 1.25 + 128, 0, 255)
out = np.stack([g, g, g], 2) * 0.62 + np.asarray(a).astype(float) * 0.38
Image.fromarray(out.astype('uint8')).save('/home/claude/rend/half_tex.png')
