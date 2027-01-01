"""Ribbon-bound bouquet wrap for Book of Flowers.

Rebuild with Blender 4.3 or newer: blender -b -t 4 -P art/wrap.py
Append -- --preview /absolute/path/to/image.png for an optional Cycles render.
Model dimensions are expressed in Three.js space (Y up, Z toward reader).
"""
import sys
from math import cos, sin, pi, tau, sqrt
from pathlib import Path
from collections import defaultdict
import bpy
from mathutils import Vector as V

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def convert(p):
    return V((p[0], -p[2], p[1]))

def material(name, color, roughness=.72, metal=0):
    mat = bpy.data.materials.new(name)
    rgb = [int(color[i:i+2],16)/255 for i in (0,2,4)]
    mat.diffuse_color = (*[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb],1)
    mat.use_nodes = True
    node = mat.node_tree.nodes['Principled BSDF']
    node.inputs['Base Color'].default_value = mat.diffuse_color
    node.inputs['Roughness'].default_value = roughness
    node.inputs['Metallic'].default_value = metal
    mat.use_backface_culling = False
    return mat

linen = material('Vanilla vellum','F7E5C3')
cream = material('Ivory paper', 'FFEED1')
kraft = material('Honey lining','D8AE7C')
rose = material('Blush lining','F4C3AE')
gold = material('Gilt edging','D79C45',.37,.38)
thread = material('Fine golden silk','E4B567',.36,.21)
red = material('Pomegranate satin','A41139',.34,.14)
ruby = material('Folded silk','820A2B',.35,.11)

def part(name,p=(0,0,0)):
    obj = bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    obj.location = convert(p)
    return obj

paper = part('Paper')
band = part('Ribbon')
bow = part('Bow',(0,0,.225))

def surface(parent,name,mat,sampler,n,m,smooth=True):
    # A parametric patch, with the first dimension wrapping around a roll
    # or running along a ribbon. All transforms are local to the parent.
    pts = [convert(sampler(i/n,j/m))-parent.location for i in range(n+1) for j in range(m+1)]
    polygons = []
    for i in range(n):
        for j in range(m):
            a = i*(m+1)+j
            polygons.append((a,a+m+1,a+m+2,a+1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(pts, [], polygons)
    mesh.materials.append(mat)
    mesh.polygons.foreach_set('use_smooth',[smooth]*len(polygons))
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    obj.parent = parent
    scene.collection.objects.link(obj)
    return obj

def key(t,knots):
    i = min(int(t*(len(knots)-1)),len(knots)-2)
    return knots[i]+(knots[i+1]-knots[i])*(t*(len(knots)-1)-i)

def fold(a):
    # Tight pleats at the waist relax as the paper fans out.
    return .044*sin(16*a)+.026*cos(11*a)+.016*sin(25*a-.7)

def bottom(u,v):
    a = tau*u
    y = -v*(1.065+.05*sin(3*a)+.021*cos(11*a))-.025
    r = 1+fold(a)*(1.4-.25*v)+.052*sin(8*a+.2*v)
    x = .19+.195*pow(v,.87)+.031*sin(pi*v)
    z = .15+.137*pow(v,.91)+.021*sin(pi*v)
    return V((sin(a-.24*v)*r*x,y,cos(a-.24*v)*r*z))

surface(paper,'Paper • gathered hem',linen,bottom,104,8)
for gap,depth in [(0,.014),(.028,.006)]:
    def hem(u,v):
        x,y,z=bottom(u,1-gap-v*depth)
        return x*1.009,y,z*1.009
    surface(paper,'Paper • hem leaf',gold,hem,104,1)

def body(u,v):
    a=tau*u
    top = .48+.31*(1-cos(a))+.19*abs(sin(a))+.055*cos(9*a)-.03*sin(16*a)
    y=v*top
    r=1+fold(a)*(1.22-.5*v)
    return V((r*sin(a)*(.192+.953*y),y+.018,r*cos(a)*(.15+.535*y)))
surface(paper,'Paper • pleats',kraft,body,104,9)

def panel(name,angles,heights,folds,offset,mat,pleat=.034):
    # Each panel is a separate folded sheet with a saw-toothed silhouette.
    n=(len(heights)-1)*8
    def sheet(u,v,extra=0):
        a = key(u,angles)+(.18 if angles[0]>0 else -.18)*(1-v)
        h = key(u,heights)
        y = v*h
        r = 1 + (.045+offset)*(1-.55*v) + fold(a)*(.85-.59*v)
        r += (key(u,folds)+pleat*sin(6*pi*u+.6*v))*v
        # Bend the rim just enough to catch light from the back.
        r += .018*pow(v,5) + extra
        if name == 'back right':
            r += .082*v*min(1,1.5*u)**3
        if name == 'fold left':
            r += .12 * v * sin(pi*u*.91)**2
        r *= 1 - .083*pow(1-v,6)
        return V((sin(a)*r*(.188+.876*y),y+.024,cos(a)*r*(.15+.536*y)))
    surface(paper,'Paper • '+name,mat,sheet,n,7)
    for gap,depth in [(0,.012),(.025,.0038)]:
        surface(paper,'Paper • gilt '+name,gold,lambda u,v:sheet(u,1-(gap+depth*v)/key(u,heights),.004),n,1)
    for edge in (0,1):
        surface(paper,'Paper • seam '+name,gold,lambda u,v:sheet(edge+(1-2*edge)*v*.004,u,.008),12,1)

panel('inner fan',[-4.12,-3.91,-3.28,-2.9,-2.54,-2.03],
      [.63,1.33,1.66,1.48,1.59,.82], [0,.08,-.014,.03,.08,0],.029,rose)
panel('back left',[-3.52,-2.92,-2.37,-2.19,-1.81,-1.64],
      [.79,1.32,1.57,1.27,1.39,.55],[0,.04,.078,-.026,.031,.04],.062,cream)
panel('back right',[1.39,1.81,1.99,2.18,2.6,3.06,3.36],
      [.51,1.12,1.38,1.29,1.58,1.33,.81],[0,.025,.061,-.016,.043,.049,.013],.083,linen)
panel('wings left',[-2.7,-2.21,-1.94,-1.56,-1.25,-.95,-.5],
      [.46,.99,1.28,.99,1.08,.77,.28], [.09,.085,.084,.023,.081,.032,-.01],.106,rose)
panel('wings right',[.4,.91,1.16,1.58,1.86,2.07,2.76],
      [.35,.73,1.1,.99,1.24,1,.48],[-.005,.024,.062,.03,.099,.08,.064],.116,rose)
panel('fold right',[2.16,1.72,1.47,1.29,.94,.2,-.39,-.74,-1.05],
      [.21,.86,1.03,.95,1.1,.76,.57,.38,.16],[.1,.12,.116,.069,.15,.1,.065,.08,.06],.149,linen)
panel('fold left',[-2.07,-1.71,-1.45,-1.29,-1.02,-.66,.01,.5,.9,1.36],
      [.54,.88,1.01,.94,1,.935,.74,.52,.337,.12],[.15,.17,.181,.106,.182,.121,.18,.236,.185,.121],.187,cream)

# Two edges decorated with fine woven borders.
def collar(u,v,extra=0):
    a=tau*u
    y=(v-.5)*.176+.012*sin(a+.1)
    swell=.011*cos(tau*v)+.0029*sin(3*tau*v-.44*sin(a))+.006*sin(5*a+v)+extra
    return V(((.285+swell)*sin(a),y,(.23+swell)*cos(a)))
surface(band,'Ribbon • sash',ruby,collar,52,14)
for i in (0,1):
    surface(band,'Ribbon • gold welt',thread,lambda u,v:collar(u,i+(1-2*i)*(.053+.032*v),.003),52,1)

def spline(seq,t):
    # Catmull-Rom curve through the control points, with soft endpoints
    i=min(len(seq)-2,int((len(seq)-1)*t))
    t=t*(len(seq)-1)-i
    a,b,c,d = seq[max(0,i-1)],seq[i],seq[i+1],seq[min(i+2,len(seq)-1)]
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))

def silk(name,points,widths,twist,tail,mat,side):
    pts=[V((p[0]*side,p[1],p[2])) for p in points]
    n=29 if tail else 42
    def ribbon(t,v,extra=0):
        q=2*v-1
        if tail:
            # V-cut end and a narrow twisted neck.
            t -= .073*pow(t,8)*(1-abs(q))
        p=spline(pts,t)
        tan=(spline(pts,min(1,t+.001))-spline(pts,max(0,t-.001))).normalized()
        axis=V((1,0,0)) if tail else V((0,1,0))
        axis=(axis-tan*axis.dot(tan)).normalized()
        normal=tan.cross(axis).normalized()
        a=spline(twist,t)*side
        across=cos(a)*axis+sin(a)*normal
        up=tan.cross(across)
        # Silk bends, with longitudinal pleats thinning towards the rim.
        w=spline(widths,t)
        pleats=.076*cos(pi*q)+.056*sin(tau*q-.25*t)+.017*cos(3*pi*q+.4)
        pleats *= .7+.3*cos(tau*t)
        return p+w*(q*.5*across+pleats*up)+extra*up
    surface(bow,'Bow • '+name,mat,ribbon,n,14)
    for i in (0,1):
        surface(bow,'Bow • thread '+name,thread,
            lambda t,v:ribbon(t,i+(1-2*i)*(.034+.021*v),.00195),n,1)

silk('left tail',[(.03,-.014,.262),(.172,-.123,.28),(.292,-.28,.338),(.439,-.39,.336),(.539,-.55,.271),(.608,-.654,.282)],
     [.077,.161,.19,.193,.202,.202],[0,.24,-.18,.42,.82,.25],True,red,-1)
silk('right tail',[(.028,-.021,.254),(.143,-.155,.282),(.211,-.29,.322),(.294,-.454,.331),(.311,-.65,.31),(.416,-.832,.358)],
     [.082,.193,.197,.212,.219,.22],[0,-.1,.36,.11,-.73,-.12],True,red,1)
silk('left loop',[(.038,.007,.232),(.208,.107,.24),(.424,.17,.217),(.558,.145,.229),(.604,.108,.297),
     (.575,.071,.371),(.465,.038,.409),(.303,.021,.388),(.151,.012,.335),(.03,.01,.305)],
     [.089,.149,.191,.204,.222,.231,.231,.2,.148,.075],[-.4,.14,.27,.1,.02,.17,.11,-.26,-.22,-.2],False,red,-1)
silk('right loop',[(.036,.01,.23),(.198,.114,.219),(.438,.21,.196),(.574,.22,.214),(.621,.168,.303),
     (.597,.111,.385),(.483,.068,.402),(.289,.032,.37),(.16,.004,.342),(.029,0,.288)],
     [.095,.146,.216,.226,.239,.238,.227,.205,.151,.085],[-.6,-.34,.36,.32,.2,.15,.33,.07,-.1,-.46],False,red,1)

def knot(u,v):
    a=tau*u
    q=2*v-1
    r=sqrt(max(.0001,1-q**6))*(1+.06*sin(q*4+a)+.049*cos(7*q-a*.6))
    return (.115*q+.017*sin(a),.114*sin(a)*r-.018*q,.291+.111*cos(a)*r-.012*q)
surface(bow,'Bow • knot',red,knot,28,18)

# Batch sheets with matching materials into nine draw calls. Keep the
# three independent pivots so that the paper, sash and bow can animate.
for group in (paper, band, bow):
    batches = defaultdict(list)
    for obj in group.children:
        batches[obj.data.materials[0]].append(obj)
    for mat, pieces in batches.items():
        if len(pieces)>1:
            bpy.ops.object.select_all(action='DESELECT')
            for obj in pieces:
                obj.select_set(True)
            bpy.context.view_layer.objects.active=pieces[0]
            bpy.ops.object.join()
        pieces[0].name=group.name+' • '+mat.name

# Export only model objects. Keep editing and test lights out of the asset.
target=ROOT/'src/wrap.glb'
target.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',
    export_animations=False,export_texcoords=False,export_yup=True,export_cameras=False,
    export_lights=False,export_materials='EXPORT')
print('Wrote',target,target.stat().st_size,'bytes')

if '--preview' in sys.argv:
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=False
    scene.render.resolution_x=960
    scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.35,.31,.28)
    def area(name,pos,power,width):
        data=bpy.data.lights.new(name,'AREA')
        data.energy=power
        data.size=width
        obj=bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        obj.location=convert(pos)
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    area('Key',(-3,4,3),290,4)
    area('Fill',(3,.5,4),92,3.7)
    area('Rim',(1,2,-2),220,2.5)
    bpy.ops.object.camera_add(location=convert((.15,1.6,7)))
    cam=bpy.context.object
    scene.camera=cam
    cam.rotation_euler=(convert((0,.25,0))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=4
    scene.render.filepath=sys.argv[sys.argv.index('--preview')+1]
    bpy.ops.render.render(write_still=True)
