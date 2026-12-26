"""Convert the CC0 Kenney sedan GLB to the engine's flat-shaded mesh."""
import io, json, math, struct
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[1]
raw = (root / 'web/assets/kenney-sedan-sports.glb').read_bytes()
length = struct.unpack_from('<I', raw, 12)[0]
g = json.loads(raw[20:20+length])
start = 20 + length + 8
binary = raw[start:]
def view(i):
    v = g['bufferViews'][i]
    return binary[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']]
def accessor(i):
    a = g['accessors'][i]
    fmt = {5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
    count = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    v = g['bufferViews'][a['bufferView']]
    stride = v.get('byteStride', struct.calcsize('<'+fmt*count))
    data = view(a['bufferView'])
    return [struct.unpack_from('<'+fmt*count, data, a.get('byteOffset',0)+j*stride) for j in range(a['count'])]
image = Image.open(io.BytesIO(view(g['images'][0]['bufferView']))).convert('RGB')
vertices, faces = [], []
def visit(index, offset):
    node = g['nodes'][index]
    assert 'rotation' not in node and 'scale' not in node and 'matrix' not in node
    offset = [a+b for a,b in zip(offset,node.get('translation',[0,0,0]))]
    if 'mesh' in node:
        for prim in g['meshes'][node['mesh']]['primitives']:
            attrs = prim['attributes']
            pos, uv, indices = accessor(attrs['POSITION']), accessor(attrs['TEXCOORD_0']), accessor(prim['indices'])
            base = len(vertices)
            vertices.extend([[round((p[k]+offset[k])*1.85,4) for k in range(3)] for p in pos])
            for j in range(0,len(indices),3):
                ids = [indices[j+k][0] for k in range(3)]
                u,v = [sum(uv[t][k] for t in ids)/3 for k in range(2)]
                rgb = image.getpixel((min(image.width-1,max(0,int(u*image.width))),min(image.height-1,max(0,int(v*image.height)))))
                color = '#%02x%02x%02x' % rgb
                faces.append([*[base+t for t in ids],color])
    for child in node.get('children',[]): visit(child, offset)
for node in g['scenes'][g['scene']]['nodes']: visit(node,[0,0,0])
out = 'export const carVertices='+json.dumps(vertices,separators=(',',':'))+';\nexport const carFaces='+json.dumps(faces,separators=(',',':'))+';\n'
(root/'web/car-data.js').write_text(out)
print(len(vertices),'vertices',len(faces),'triangles')
