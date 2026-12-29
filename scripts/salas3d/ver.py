import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from base import *; import salas
rid, out = sys.argv[1], sys.argv[2]
t = time.time(); reset(); info = salas.ROOMS[rid](); print('MODELO', round(time.time() - t, 1), 's', sum(len(o.data.polygons) for o in STATIC + SHELL), 'caras')
at, to = info['cam']; preview(out, at, to, spp=int(sys.argv[3]) if len(sys.argv) > 3 else 40); print('LISTO', round(time.time() - t, 1))
