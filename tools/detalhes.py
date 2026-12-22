"""Luz por vertice das portas, esquadrias, loucas e metais (sem emenda de textura).
uso: python3 tools/detalhes.py <maquete|interior> <pasta>   (usa o .blend salvo por build_apto.py)"""
import bpy, bmesh, sys, os, math, time, json
import numpy as np
from mathutils import Vector
MODE, OUT = sys.argv[1], sys.argv[2]; CX, CY = 4.47, 2.90; SAMPLES = 90
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, MODE + '.blend')); scene = bpy.context.scene
P = lambda x, y, z=0.0: Vector((x - CX, CY - y, z)); ob = bpy.data.objects
A, B, G, chao = ob['arquitetura'], ob['detalhes'], ob['vidros'], ob.get('chao'); F = []; PREVIEW = False
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_apto.py')).read()
def parte(a, b): i = src.rindex(a); return src[i:src.index(b, i)]
exec(parte('def adensar(o', 'for o in F:'))
exec(parte('# ------------------------------------------------------------------ luz\n', '# ------------------------------------------------------------------ luz dos'))
exec(parte('T0 = time.time()\ndef hide', "if not PREVIEW and '--decals'"))
for m in B.data.materials:   # metal nao tem luz difusa: assa como fosco
    m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0
for o in ob:   # sem moveis na frente: tomada atras do rack nao pode sair preta
    if o.name.startswith('m_'): o.hide_render = True
adensar(B, .16)
while B.data.uv_layers.get('LM'): B.data.uv_layers.remove(B.data.uv_layers['LM'])
print('tris', len(B.data.polygons), flush=True)
set_light('dia'); luz_vertices([B], '_DIA', 90)
set_light('noite'); luz_vertices([B], '_NOITE', 70)
bpy.ops.object.select_all(action='DESELECT'); B.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'det.glb'), use_selection=True, export_format='GLB', export_yup=True, export_materials='EXPORT', export_image_format='NONE', export_attributes=True, export_vertex_color='NONE')
print('OK', flush=True)
