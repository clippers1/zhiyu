"""Render the medical comparison plates. Optional offline tool, not part of the web build.

uv run --python 3.13 --with bpy==5.2.5 --with pillow scripts/render-comparisons.py
"""
import sys
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
TEMP = ROOT / "artifacts" / "article-depth"
TEMP.mkdir(parents=True, exist_ok=True)
OUTPUT = ROOT / "public" / "media" / "comparisons"
OUTPUT.mkdir(parents=True, exist_ok=True)
PREVIEW = "--preview" in sys.argv


def material(name, color, roughness=.4, grain=False, opacity=1):
    mat = bpy.data.materials.new(name)

    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = roughness
    if grain:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 58
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .13
        bump.inputs["Distance"].default_value = .009
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs[0], surface.inputs["Normal"])
    if opacity < 1:
        facing = nodes.new("ShaderNodeLayerWeight")
        blend = nodes.new("ShaderNodeMapRange")
        blend.inputs["To Min"].default_value = opacity
        blend.inputs["To Max"].default_value = opacity + .22
        links.new(facing.outputs["Facing"], blend.inputs["Value"])
        links.new(blend.outputs[0], surface.inputs["Alpha"])
    return mat


def aim(obj, target=(0, 0, 0)):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def setup(artery):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8 if PREVIEW else (64 if artery else 32)
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.resolution_percentage = 50 if PREVIEW else 100
    scene.render.resolution_x, scene.render.resolution_y = 960, 564
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (.23, .28, .31) if artery else (.1, .18, .25)
    bpy.ops.object.camera_add(location=(-5.8, -10, 3.3) if artery else (0, -10, 0))
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 5.28 if artery else 5
    aim(camera, (-.16, 0, 0) if artery else (0, 0, 0))
    for pos, energy, size, color in [
        ((-2, -4, 6), 520, 4.5, (1, .95, .9)),
        ((-5.2, -1, 1.4), 230, 4, (.83, .94, 1)),
        ((1.5, -5, -.35), 103 if artery else 85, 4.5, (1, .95, .91)),
        ((2, 3, 4), 850, 3, (1, .94, .85) if artery else (.48, .9, 1)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        light = bpy.context.object
        light.data.energy, light.data.size, light.data.color = energy, size, color
        aim(light)


def mesh(name, verts, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    for poly in data.polygons:
        poly.use_smooth = True
    return obj


def artery(kind):
    # One cut along the vessel axis leaves a short intact ring at the near end.
    # Keep the cut, camera and outer radius identical for all three conditions.
    outer = material("Outer wall", (.52, .096, .065), .42, True)
    middle = material("Wall section", (1, .57, .325), .48, True)
    inner = material("Inner band", (.97, .28, .19), .42, True)
    lining = material("Lumen surface", (.57, .14, .12), .36, True)
    r = .59 if kind == "thick" else .79
    n = 128
    angles = [-pi/2 + .14 + pi*i/n for i in range(2*n)]
    xs = [-2.12, -1.45, 2.12]

    def ring_band(high, low, mat, inside=None):
        verts, faces = [], []
        for x in xs:
            for radius in [high, low]:
                verts.extend((x, radius*cos(a), radius*sin(a)) for a in angles)

        def idx(i, j, k):
            return (2*i + j)*2*n + k % (2*n)

        for i, count in enumerate([2*n, n]):
            for k in range(count):
                for j in (0, 1):
                    quad = [idx(i, j, k), idx(i, j, k+1), idx(i+1, j, k+1), idx(i+1, j, k)]
                    faces.append(quad[::-1] if j else quad)
        for i, begin, end in [(0, 0, 2*n), (1, n, 2*n), (2, 0, n)]:
            for k in range(begin, end):
                quad = [idx(i, 0, k), idx(i, 0, k+1), idx(i, 1, k+1), idx(i, 1, k)]
                faces.append(quad[::-1] if i == 0 else quad)
        for k in [0, n]:
            quad = [idx(1, 0, k), idx(2, 0, k), idx(2, 1, k), idx(1, 1, k)]
            faces.append(quad[::-1] if k == n else quad)
        obj = mesh(mat.name, verts, faces, mat)
        if inside:
            obj.data.materials.append(inside)
        for poly in obj.data.polygons:
            if poly.index >= 6*n:
                poly.use_smooth = False
            elif inside and poly.index % 2:
                poly.material_index = 1
        bevel = obj.modifiers.new("Cut edges", "BEVEL")
        bevel.width, bevel.segments, bevel.harden_normals = .008, 3, True

    ring_band(1, .925, outer)
    ring_band(.925, .87, middle)
    ring_band(.87, r, inner, lining)
    if kind in ("transport", "deposit"):
        gold = material("Cholesterol", (1,.54,.055),.32)
        for x,z in [(-.58,.34),(-.08,.49),(.57,.35),(1.42,.38),(-.61,-.05),(.99,.024)]:
            ball((x,.055,z),.113,gold)
    if kind in ("plaque","deposit"):
        # Local raised region follows the curvature of the inner wall.
        gold = material("Focal elevation", (1, .37, .03), .38, True)
        face = material("Cut surface", (1, .65, .11), .46, True)
        surface = face.node_tree.nodes.get("Principled BSDF")
        surface.inputs["Emission Color"].default_value = (1, .47, .035, 1)
        surface.inputs["Emission Strength"].default_value = .42
        verts, faces = [], []
        for i in range(101):
            x = (i-50)/50
            for j in range(52):
                a = j/50 if j <= 50 else 0
                h = .59 * cos(x*pi/2)**2 * cos(a*pi/2)**2 if j <= 50 else 0
                theta = angles[0] + .88*a
                radius = r - h + .001
                verts.append((.5+x*1.1, radius*cos(theta), radius*sin(theta)))
                if i and j and j <= 50:
                    k = i*52+j
                    faces.append([k-53, k-1, k, k-52])
            if i:
                k = i*52
                faces.append([k-52, k-1, k+51, k])
        plaque = mesh("Plaque", verts, faces, gold)
        plaque.data.materials.append(face)
        for p in plaque.data.polygons:
            if p.index % 51 == 50:
                p.use_smooth = False
                p.material_index = 1


def nodule(kind):
    # A single registration across plates makes loss of vessel visibility legible.
    vessel = material("Branch", (.075, .41, .51), .35)
    branches = [
        [(-2.7, -.94, .128), (-1.34, -.53, .105), (-.32, -.13, .092), (.9, .5, .076), (2.7, .82, .03)],
        [(-1.34, -.53, .08), (-1, .3, .057), (-1.18, 1.64, .027)],
        [(-1, .3, .057), (-1.72, .81, .026), (-2.7, 1.13, .01)],
        [(-.32, -.13, .072), (.69, -.46, .056), (1.38, -1.03, .033), (1.58, -1.6, .015)],
        [(.69, -.46, .038), (1.64, -.41, .028), (2.72, -.64, .012)],
        [(.9, .5, .058), (1.46, .98, .04), (1.69, 1.6, .012)],
        [(-.05, -.02, .043), (-.28, .58, .035), (-.18, 1.5, .014)],
        [(-.28, .58, .027), (-.55, .96, .018), (-1.3, 1.6, .008)],
        [(1.64, -.41, .023), (1.9, -.14, .015), (2.6, .08, .008)],
        [(-1.34, -.53, .044), (-1.73, -1.09, .03), (-1.75, -1.55, .012)],
        [(1.46, .98, .03), (1.13, 1.3, .017), (.93, 1.59, .01)],
    ]
    for branch in branches:
        data = bpy.data.curves.new("Vessel", "CURVE")
        data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", 1, 5
        spline = data.splines.new("BEZIER")
        spline.bezier_points.add(len(branch)-1)
        for point, (x, z, width) in zip(spline.bezier_points, branch):
            point.co, point.radius = (x, .45, z), width
            point.handle_left_type = point.handle_right_type = "AUTO"
        data.materials.append(vessel)
        bpy.context.collection.objects.link(bpy.data.objects.new("Tree", data))

    def opacity_layer(scale, opaque):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=scale)
        obj = bpy.context.object
        for v in obj.data.vertices:
            x, y, z = v.co/scale
            v.co *= 1 + .045*sin(4*x+1)*cos(z*5) + .026*sin(z*7+y*5)
        obj.scale = (1, .48, .94)
        obj.location = (0, -.18 if opaque else 0, 0)
        obj.data.materials.append(material("Opacity", (.62, .81, .91), .45, True, 1 if opaque else .27))
        bpy.ops.object.shade_smooth()

    opacity_layer(1.12, kind == "solid")
    if kind == "mixed":
        opacity_layer(.55, True)


# These scenes share the same orthographic lens and material palette. The flat
# fallback uses the same visual vocabulary (fluid, tissue and deposits).
def ball(pos, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=pos)
    obj = bpy.context.object
    obj.scale = scale if isinstance(scale, tuple) else (scale,)*3
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def bead_path(points, radius, mat, cyclic=False):
    data = bpy.data.curves.new("Contour", "CURVE")
    data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", radius, 4
    spline = data.splines.new("BEZIER")
    spline.bezier_points.add(len(points)-1)
    spline.use_cyclic_u = cyclic
    for point, coords in zip(spline.bezier_points, points):
        point.co = coords
        point.handle_left_type = point.handle_right_type = "AUTO"
    data.materials.append(mat)
    bpy.context.collection.objects.link(bpy.data.objects.new("Contour", data))


def slab(x, y, z, w, d, h, mat, edge=.06):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z))
    obj = bpy.context.object
    obj.scale = (w/2,d/2,h/2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Rounded edge", "BEVEL")
    bevel.width, bevel.segments = edge, 6
    obj.modifiers.new("Flat faces", "WEIGHTED_NORMAL")


def studio(pos=(-3, -12, 3), scale=5.2):
    camera = bpy.context.scene.camera
    camera.location = pos
    camera.data.ortho_scale = scale
    aim(camera)


def tissue():
    return (material("Outer tissue", (.60, .135, .111), .44, True),
            material("Inner tissue", (1, .43, .282), .45, True),
            material("Liquid", (.035, .49, .61), .25),
            material("Mineral", (1, .48, .046), .35))


def inclusion(kind):
    studio((-3,-12,3.6))
    red, pink, water, _ = tissue()
    rim = material("Margin", (1, .68, .48))
    slab(0, 0, 0, 3.9, 1.5, 1.83, red, .25)
    slab(0, -.65, 0, 3.88, .33, 1.81, pink, .16)
    for i in range(6):
        x = (i-2.5)*.59
        ball((x, .03, .88), (.34, .58, .1), pink)
    center = (.2, -.83, .03)
    ball(center, (1.08, .24, .8), rim)
    ball((.2,-.89,.03), (1.01, .3, .735), red if kind=="solid" else water)
    if kind != "fluid":
        for x, z in [(.61,-.2),(.25,-.35),(.76,.015),(-.27,.25),(.18,.28),(-.38,-.12),(.18,0)]:
            if kind == "solid" or (x > .2 and z < .02):
                ball((x, -1.105, z+.03), (.285,.185,.262), red)


def liver(kind):
    studio((-1.5,-12,3.5), 5.65)
    red, pink, _, fat = tissue()
    from random import Random
    rand = Random(18)
    nucleus = material("Nucleus", (.25,.095,.19), .35)
    for row in range(2):
        for col in range(3):
            x, z = (col-1)*1.38 + (row-.5)*.61, (row-.5)*1.12
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.78, depth=.81,
                rotation=(pi/2,pi/6,0), location=(x,0,z))
            cell = bpy.context.object
            cell.data.materials.append(red if (col+row)%2 else pink)
            bevel = cell.modifiers.new("Cell membrane", "BEVEL")
            bevel.width, bevel.segments = .12, 6
            cell.modifiers.new("Flat faces", "WEIGHTED_NORMAL")
            side = (-1)**(row+col)
            ball((x+.28*side,-.43,z-.09), (.175,.11,.175), nucleus)
            for i, (a,b,r) in enumerate([(-.32,-.21,.097),(.11,.29,.079),(-.19,.11,.27),(-.05,-.32,.138),(.37,.18,.119)]):
                if i < 2 or kind == "rich":
                    ball((x+a*side,-.44,z+b), r*rand.uniform(.86,1.09), fat)


def stomach(kind):
    studio((-3,-12,3.25), 5.25)
    red, pink, _, _ = tissue()
    lining = material("Mucosa", (.92,.255,.20), .38, True)
    gland = material("Gland", (1,.76,.49), .36)
    slab(0,0,-.83,3.95,1.4,.31,red)
    slab(0,0,-.59,3.95,1.4,.19,gland)
    slab(0,0,.085,3.95,1.4,1.16,pink)
    for i in range(12):
        x = (i-5.5)*.321
        ball((x,0,.67),(.22,.72,.18),lining)
        if kind == "fewer" and i not in (0,3,7,10):
            continue
        z = -.27+.085*sin(i*3.6)
        bead_path([(x,-.70,.67),(x+.045,-.73,.42),(x-.025,-.73,.05),(x,-.73,z)],.085,gland)
        ball((x,-.73,z),(.12,.095,.15),gland)


def stone_at(pos, radius, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=radius, location=pos)
    obj = bpy.context.object
    for v in obj.data.vertices:
        x, y, z = v.co/radius
        v.co *= 1 + .12*cos(x*7+z*4)*sin(y*5)
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Edges", "BEVEL")
    bevel.width, bevel.segments = .012, 2


def gallbladder(kind):
    studio((-1,-12,2.2), 5.0)
    wall = material("Gallbladder", (.105,.35,.235), .38, True)
    inner = material("Gallbladder lining", (.25,.54,.31), .42, True)
    rim = material("Cut", (.64,.82,.45))
    polyp = material("Attached", (.98,.36,.18))
    mineral = material("Stone", (1,.52,.055))
    # Surface of revolution with a tapering neck. Keep the open cut plane
    # facing the viewer so the wall attachment is easy to locate.
    profile=[(-2,.01),(-1.92,.44),(-1.72,.76),(-1.42,.945),(-1.1,1.01),(-.7,.995),
             (-.3,.94),(.12,.83),(.48,.7),(.78,.57),(1.04,.4),(1.32,.23),(1.52,.16),(1.95,.16)]
    verts, faces = [], []
    for i,(x,r) in enumerate(profile):
        for j in range(65):
            a = j*pi/64
            verts.append((x,r*sin(a),r*cos(a)+.15*x))
            if i and j:
                k = i*65+j
                faces.append([k-66,k-1,k,k-65])
    shell = mesh("Gallbladder",verts,faces,inner)
    shell.data.materials.append(wall)
    shell.data.materials.append(rim)
    shell.modifiers.new("Curve", "SUBSURF").levels = 2
    thick = shell.modifiers.new("Wall thickness","SOLIDIFY")
    thick.thickness, thick.offset = .125, -1
    thick.material_offset, thick.material_offset_rim = 1,2
    if kind == "polyp":
        bead_path([(-.71,.16,.825),(-.71,.15,.7),(-.65,.14,.52)],.103,polyp)
        ball((-.65,.15,.435),(.275,.245,.245),polyp)
    else:
        stone_at((-.92,.17,-.79),.33,mineral)
        stone_at((-.37,.18,-.80),.184,mineral)


def renal(kind):
    studio((-2,-12,2.1), 5.05)
    red, pink, water, mineral = tissue()
    pale = material("Collecting system", (1,.78,.5))
    # Slice of a single kidney, hilum on the right, pelvis continuous with ureter.
    def outline(angle, size=1, y=0):
        u, v = cos(angle), sin(angle)
        return (-.27 + size*(1.46*u - .79*max(u,0)**8), y, size*1.25*v)
    ring = [2*pi*i/96 for i in range(96)]
    verts=[outline(a,scale,y) for scale,y in [(1,.4),(1,-.24),(.86,-.24)] for a in ring]
    faces=[]
    for j in (0,96):
        for i in range(96):
            a,b=j+i,j+(i+1)%96
            faces.append([a,b,b+96,a+96])
    faces.append(list(range(192,288)))
    organ = mesh("Kidney",verts,faces,red)
    organ.data.materials.append(pink)
    for p in organ.data.polygons[96:]:
        p.use_smooth=False
    organ.data.polygons[-1].material_index=1
    bevel = organ.modifiers.new("Margin","BEVEL")
    bevel.width,bevel.segments=.04,4
    for a in [.94,1.64,2.4,3.13,3.94,4.62,5.35]:
        x,y,z = outline(a,.65,-.258)
        obj = ball((x,y,z), (.183,.043,.25), red)
        obj.rotation_euler.y=pi/2-a
    wide=kind=="dilated"
    bead_path([(.08,-.29,.05),(.71,-.27,-.04),(1.21,-.23,-.46),(1.38,-.19,-1.33)],.115,pale)
    for sign in [1,-1]:
        bead_path([(-.53,-.29,sign*.59),(-.34,-.3,sign*.3),(.18,-.30,0)],.153 if wide else .074,water if wide else pale)
        bead_path([(-.98,-.28,sign*.24),(-.62,-.29,sign*.13),(.12,-.30,0)],.117 if wide else .062,water if wide else pale)
    ball((.095,-.32,0),(.59,.155,.42) if wide else (.36,.12,.195),water if wide else pale)
    if kind=="cyst":
        ball((-1.18,-.345,.57),.4,pale)
        ball((-1.18,-.395,.57),.375,water)
    if kind=="stone":
        stone_at((-.3,-.44,-.27),.222,mineral)


def trabeculae(kind):
    from random import Random
    studio((-3,-12,4),5.4)
    ivory=material("Trabeculae", (.9,.64,.34), .45, True)
    rng=Random(43)
    dense = kind=="close"
    nodes={}
    for j in range(3):
        for k in range(5):
            for i in range(9):
                pos=((i-4)*.446+rng.uniform(-.145,.145),j*.48-.48+rng.uniform(-.09,.09),
                     (k-2)*.47+rng.uniform(-.143,.143))
                nodes[i,j,k]=Vector(pos)
    for (i,j,k), point in nodes.items():
        for neighbor in [(i,j,k+1),(i+1,j,k),(i,j+1,k),(i+1,j,k+1)]:
            chance=rng.random()
            if neighbor not in nodes or chance > (.82 if dense else .49) and neighbor[2]==k:
                continue
            if neighbor[0]!=i and neighbor[2]!=k and (not dense or chance>.41):
                continue
            radius=(.064 if dense else .036)*(1+.32*chance)
            bead_path([point,(point+nodes[neighbor])/2+Vector((0,0,.039)),nodes[neighbor]],radius,ivory)
        ball(point,.098 if dense else .055,ivory)


def valve(kind):
    studio((-1,-12,1),5.28)
    red,pink,_,_=tissue()
    leaflet=material("Valve leaflet",(1,.7,.41))
    lining=material("Lining",(.67,.15,.13))
    verts,faces=[],[]
    for j in range(49):
        x=-2.06+4.12*j/48
        r=1.05-.22*max(0,cos((x+.45)*2.4))**2 if abs(x+.45)<.65 else 1.05
        for k in range(33):
            a=pi*k/32
            verts.append((x,r*sin(a)+.08,r*cos(a)))
            n=len(verts)-1
            if j and k: faces.append((n-34,n-33,n,n-1))
    mesh("Lumen",verts,faces,lining)
    for s in [1,-1]:
        bead_path([(x,.05,s*z) for x,z in [(-2.07,1.08),(-1,1.07),(-.45,.84),(.45,1.01),(1.46,1.09),(2.07,1.04)]],.15,red)
        z=.62 if kind=="open" else .137
        verts,faces=[],[]
        for i in range(31):
            t=i/30
            for j in range(21):
                u=j/20
                verts.append((-.57+.99*t-.08*sin(pi*t), .02+u*.7, s*(.88+(.5-.5*cos(pi*t))*(z-.88))*(1-.21*u)))
                n=len(verts)-1
                if i and j: faces.append((n-22,n-21,n,n-1))
        mesh("Leaflet",verts,faces,leaflet)
        bead_path([(-.57,0,s*.907),(-.41,-.05,s*.77),(-.1,-.045,s*(z+.175)),(.42,-.035,s*z)],.069,leaflet)
        ball((-.51,0,s*.84),.157,pink)


def glucose(kind):
    studio((0,-12,2.4), 5.65)
    red,pink,_,sugar=tissue()
    insulin=material("Insulin",(.035,.44,.48),.27)
    membrane=material("Cell",(.16,.54,.6),.34,True)
    nucleus=material("Nucleus",(.055,.18,.28))
    def blood_cell(pos, tilt):
        # Biconcave profile, viewed at different angles in the vessel.
        verts,faces=[],[]
        for i in range(33):
            a=-pi/2+pi*i/32
            r=.43*cos(a)
            z=.16*sin(a)*(.44+2.12*cos(a)**2)
            for j in range(40):
                b=j*2*pi/40
                verts.append((r*cos(b),r*sin(b),z))
                if i:
                    k=i*40+j
                    m=i*40+(j+1)%40
                    faces.append([k-40,m-40,m,k])
        obj=mesh("Erythrocyte",verts,faces,red)
        obj.location, obj.rotation_euler = pos,(tilt,.35,0)
    for x,y,z,a in [(-1.96,.12,.62,1.1),(-1.95,.16,-.65,.55),(-1.41,.18,.02,1.74)]:
        blood_cell((x,y,z),a)
    ball((1.38,.1,0), (1.09,.89,1.12), membrane)
    ball((1.70,-.718,-.13), (.46,.24,.46),nucleus)
    for x,z in [(-1.38,.73),(-2.25,-.04),(-.995,-.815),(-1.42,-.495)]:
        ball((x,-.17,z),.126,sugar)
    for x,z in [(.22,.73),(.035,.91),(.3,.959)]:
        ball((x,-.197,z),.112,insulin)
    if kind == "uptake":
        ball((-.79,-.09,.09),.146,sugar)
    for x,z in ([(.71,.19),(.92,-.46),(1.24,.52)] if kind=="uptake" else [(-.56,.44),(-.12,-.44),(-.36,-.073)]):
        ball((x,-.71 if kind=="uptake" else -.05,z),.143,sugar)


def direction(img, points, color):
    layer=Image.new("RGBA",(960,564))
    line=ImageDraw.Draw(layer)
    for path in points:
        line.line(path,fill=color,width=11,joint="curve")
        for x,y in path:
            line.ellipse((x-5,y-5,x+5,y+5),fill=color)
    img.alpha_composite(layer.resize(img.size, Image.Resampling.LANCZOS))


EXTRA = [
    ("lipid", artery, ["transport","deposit"]),
    ("inclusion", inclusion, ["fluid","mixed","solid"]),
    ("liver", liver, ["few","rich"]),
    ("mucosa", stomach, ["intact","fewer"]),
    ("bile", gallbladder, ["polyp","stone"]),
    ("renal", renal, ["cyst","stone","dilated"]),
    ("bone", trabeculae, ["close","sparse"]),
    ("valve", valve, ["open","leak"]),
    ("glucose", glucose, ["signal","uptake"]),
]


def plate(group, kind, render):
    # Match the flat diagram palette. A common arrow indicates direction only.
    artery = group == "artery"
    colors = ("#132b40", "#305569") if group == "nodule" else ("#e6f2f3", "#f6fbfa")
    gradient = Image.linear_gradient("L").resize(render.size).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    plate = ImageOps.colorize(gradient, *colors).convert("RGBA")
    if group != "nodule":
        width, height = render.size
        mask = Image.new("L", (width, height))
        pencil = ImageDraw.Draw(mask)
        pencil.ellipse((width*.12, height*.81, width*.87, height*.9), fill=76)
        plate.paste("#6f7c82", mask=mask.filter(ImageFilter.GaussianBlur(width*.035)))
    plate.alpha_composite(render)
    if artery:
        arrow = Image.new("RGBA", (1920, 1128))
        pencil = ImageDraw.Draw(arrow)
        for line in [[(820, 550), (1380, 452)], [(1300, 402), (1380, 452), (1322, 525)]]:
            pencil.line(line, fill="#fff8ee", width=19)
            for x, y in line:
                pencil.ellipse((x-9, y-9, x+9, y+9), fill="#fff8ee")
        plate.alpha_composite(arrow.resize(render.size, Image.Resampling.LANCZOS))
    if group == "valve":
        if kind == "open":
            direction(plate, [[(205,282),(736,282)],[(675,239),(736,282),(675,325)]], "#fff9e6")
        else:
            direction(plate, [[(736,282),(205,282)],[(266,239),(205,282),(266,325)]], "#ffedb1")
    if group == "glucose" and kind == "uptake":
        direction(plate, [[(380,265),(545,265)],[(510,234),(545,265),(510,296)]], "#114c57")
    return plate.convert("RGB")


for group, draw, kinds in [("artery", artery, ["smooth", "thick", "plaque"]),
                           ("nodule", nodule, ["ground-glass", "mixed", "solid"]), *EXTRA]:
    groups = [arg for arg in sys.argv[1:] if not arg.startswith("--")]
    if groups and group not in groups:
        continue
    for variant in kinds:
        setup(group in ("artery","lipid"))
        draw(variant)
        filename = f"{group}-{variant}"
        path = TEMP / f"{filename}.png"
        bpy.context.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        img = Image.open(path).convert("RGBA")
        img = plate(group, variant, img)
        if PREVIEW:
            img.save(path)
        else:
            img.save(OUTPUT / f"{filename}.webp", quality=91, method=6)
