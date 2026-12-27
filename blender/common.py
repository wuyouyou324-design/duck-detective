import bpy
import bmesh
import math
from mathutils import Vector, Euler

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Remove any default objects
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)

def make_mat(name, color, roughness=0.65, metalness=0.0, emission=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metalness
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

def set_smooth(obj, smooth=True):
    if obj.type != 'MESH' or not obj.data:
        return
    for poly in obj.data.polygons:
        poly.use_smooth = smooth

def add_bevel(obj, width=0.03, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(30)
    return mod

def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new(name="Subsurf", type='SUBSURF')
    mod.levels = levels
    mod.render_levels = levels
    return mod

def create_mesh_obj(name, bm, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    set_smooth(obj, smooth)
    return obj

def make_uv_sphere(name, radius=0.5, scale=(1, 1, 1), segments=20, rings=14, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
    return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=True)

def make_box(name, size=(1, 1, 1), mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0), bevel=0.0, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=smooth or bevel > 0)

def make_cylinder(name, radius1=0.5, radius2=0.5, depth=1.0, segments=20, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0), cap_ends=True, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segments,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
    )
    return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=smooth)

def make_torus(name, major_radius=0.5, minor_radius=0.1, major_seg=24, minor_seg=12, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    bm = bmesh.new()
    for i in range(major_seg):
        theta = 2.0 * math.pi * i / major_seg
        ct, st = math.cos(theta), math.sin(theta)
        for j in range(minor_seg):
            phi = 2.0 * math.pi * j / minor_seg
            cp, sp = math.cos(phi), math.sin(phi)
            x = (major_radius + minor_radius * cp) * ct
            y = (major_radius + minor_radius * cp) * st
            z = minor_radius * sp
            bm.verts.new((x, y, z))
    bm.verts.ensure_lookup_table()
    for i in range(major_seg):
        ni = (i + 1) % major_seg
        for j in range(minor_seg):
            nj = (j + 1) % minor_seg
            v1 = bm.verts[i * minor_seg + j]
            v2 = bm.verts[ni * minor_seg + j]
            v3 = bm.verts[ni * minor_seg + nj]
            v4 = bm.verts[i * minor_seg + nj]
            bm.faces.new((v1, v2, v3, v4))
    return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=True)

def make_empty(name, parent=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if parent:
        obj.parent = parent
    return obj

def make_lathe(name, profile, segments=24, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0), smooth=True):
    """profile: list of (radius, z) tuples from bottom to top."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        ring = []
        for i in range(segments):
            ang = 2.0 * math.pi * i / segments
            v = bm.verts.new((r * math.cos(ang), r * math.sin(ang), z))
            ring.append(v)
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0 = rings[k]
        r1 = rings[k + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    # Cap bottom and top
    if profile[0][0] > 0.001:
        bm.faces.new(list(reversed(rings[0])))
    if profile[-1][0] > 0.001:
        bm.faces.new(rings[-1])
    return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=smooth)

def keyframe_transform(obj, frame, location=None, rotation=None, scale=None):
    if location is not None:
        obj.location = location
        obj.keyframe_insert(data_path="location", frame=frame)
    if rotation is not None:
        obj.rotation_euler = rotation
        obj.keyframe_insert(data_path="rotation_euler", frame=frame)
    if scale is not None:
        obj.scale = scale
        obj.keyframe_insert(data_path="scale", frame=frame)

def set_action(obj, action):
    if not obj.animation_data:
        obj.animation_data_create()
    obj.animation_data.action = action

def push_action_to_nla(obj, action, track_name=None):
    """Push action to an NLA track so Blender exports every clip cleanly to glTF."""
    if not obj.animation_data:
        obj.animation_data_create()
    track = obj.animation_data.nla_tracks.new()
    track.name = track_name or action.name
    strip = track.strips.new(action.name, int(action.frame_range[0]), action)
    strip.name = action.name
    obj.animation_data.action = None

def export_glb(filepath):
    bpy.context.scene.frame_set(1)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=False,
        export_apply=False,
        export_yup=True,
        export_materials='EXPORT',
        export_animations=True,
        export_nla_strips=True,
        export_nla_strips_merged_animation_name='Merged',
        export_animation_mode='NLA_TRACKS',
        export_force_sampling=True,
        export_texcoords=True,
        export_normals=True,
    )
    print(f"EXPORTED: {filepath}")
