import os
import sys
import math
import bpy
import bmesh

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from common import (
    clear_scene, make_mat, make_uv_sphere, make_box, make_cylinder,
    make_torus, make_empty, make_lathe, export_glb, create_mesh_obj
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def add_pitched_roof(parent, width, depth, height, z_base, mat_roof, mat_trim):
    """Creates a clean gabled roof prism with overhanging eaves and trim fascia."""
    hw = width * 0.54
    hd = depth * 0.56
    bm = bmesh.new()
    v0 = bm.verts.new((-hw, -hd, 0))
    v1 = bm.verts.new((hw, -hd, 0))
    v2 = bm.verts.new((hw, hd, 0))
    v3 = bm.verts.new((-hw, hd, 0))
    v4 = bm.verts.new((0, -hd, height))
    v5 = bm.verts.new((0, hd, height))
    bm.faces.new((v0, v3, v2, v1))
    bm.faces.new((v0, v1, v4))
    bm.faces.new((v2, v3, v5))
    bm.faces.new((v1, v2, v5, v4))
    bm.faces.new((v3, v0, v4, v5))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    create_mesh_obj("Roof", bm, mat=mat_roof, parent=parent, location=(0, 0, z_base), smooth=False)
    # Ridge beam & trim
    make_box("RoofRidge", size=(0.24, depth * 1.14, 0.22), mat=mat_trim, parent=parent, location=(0, 0, z_base + height + 0.04), bevel=0.03)
    # Chimney
    make_box("Chimney", size=(0.75, 0.75, 1.55), mat=make_mat("ChimneyBrick", (0.62, 0.31, 0.24), roughness=0.88), parent=parent, location=(width * 0.24, depth * 0.16, z_base + height * 0.78), bevel=0.04)
    make_box("ChimneyCap", size=(0.92, 0.92, 0.18), mat=mat_trim, parent=parent, location=(width * 0.24, depth * 0.16, z_base + height * 0.78 + 0.80), bevel=0.02)


def add_window(parent, x, y, z, mat_frame, mat_glass, mat_shutter, w=1.05, h=1.25, rot_z=0):
    piv = make_empty(f"Win_{x:.1f}_{z:.1f}", parent=parent, location=(x, y, z), rotation=(0, 0, rot_z))
    make_box("WinFrame", size=(w + 0.2, 0.2, h + 0.2), mat=mat_frame, parent=piv, location=(0, 0, 0), bevel=0.02)
    make_box("WinGlass", size=(w, 0.22, h), mat=mat_glass, parent=piv, location=(0, -0.02, 0))
    make_box("WinMullionV", size=(0.08, 0.26, h), mat=mat_frame, parent=piv, location=(0, -0.03, 0))
    make_box("WinMullionH", size=(w, 0.26, 0.08), mat=mat_frame, parent=piv, location=(0, -0.03, 0))
    make_box("WinSill", size=(w + 0.36, 0.34, 0.14), mat=mat_frame, parent=piv, location=(0, -0.10, -h * 0.52), bevel=0.02)
    make_box("ShutterL", size=(0.32, 0.10, h + 0.05), mat=mat_shutter, parent=piv, location=(-w * 0.68, -0.08, 0), bevel=0.015)
    make_box("ShutterR", size=(0.32, 0.10, h + 0.05), mat=mat_shutter, parent=piv, location=(w * 0.68, -0.08, 0), bevel=0.015)


def add_door(parent, x, y, z, mat_door, mat_frame, mat_brass):
    piv = make_empty("DoorPiv", parent=parent, location=(x, y, z))
    make_box("DoorFrame", size=(1.68, 0.32, 2.55), mat=mat_frame, parent=piv, location=(0, 0, 1.275), bevel=0.04)
    make_box("DoorLeaf", size=(1.34, 0.22, 2.34), mat=mat_door, parent=piv, location=(0, -0.06, 1.17), bevel=0.025)
    make_uv_sphere("DoorKnob", radius=0.08, mat=mat_brass, parent=piv, location=(0.45, -0.22, 1.12))
    make_box("DoorStep", size=(2.0, 0.85, 0.22), mat=mat_frame, parent=piv, location=(0, -0.35, 0.11), bevel=0.03)


def add_awning(parent, y, z, width, mat_a, mat_b):
    stripes = 7
    sw = width / stripes
    for i in range(stripes):
        sx = -width * 0.5 + sw * (i + 0.5)
        make_box(f"Awning_{i}", size=(sw * 0.99, 1.55, 0.14), mat=mat_a if i % 2 == 0 else mat_b, parent=parent, location=(sx, y - 0.62, z), rotation=(math.radians(22), 0, 0), bevel=0.015)


def build_town_building(name, filename, w, d, h, wall_c, roof_c, trim_c, door_c, shutter_c, style="cottage", awning_c=None):
    clear_scene()
    root = make_empty(name)
    mat_wall = make_mat(f"{name}_wall", wall_c, roughness=0.84)
    mat_roof = make_mat(f"{name}_roof", roof_c, roughness=0.72)
    mat_trim = make_mat(f"{name}_trim", trim_c, roughness=0.78)
    mat_door = make_mat(f"{name}_door", door_c, roughness=0.58)
    mat_shut = make_mat(f"{name}_shut", shutter_c, roughness=0.70)
    mat_stone = make_mat("FoundationStone", (0.56, 0.54, 0.50), roughness=0.90)
    mat_glass = make_mat("WarmWindow", (0.98, 0.84, 0.54), roughness=0.14, metalness=0.15, emission=(0.98, 0.78, 0.42), emission_strength=0.45)
    mat_brass = make_mat("BrassTrim", (0.86, 0.68, 0.24), roughness=0.25, metalness=0.85)
    mat_cream = make_mat("CreamStripe", (0.96, 0.92, 0.84), roughness=0.78)

    # Stone foundation plinth (y_front = -d/2 -> faces +Z in Three.js)
    make_box("Foundation", size=(w + 0.36, d + 0.36, 0.48), mat=mat_stone, parent=root, location=(0, 0, 0.24), bevel=0.04)
    # Main wall block
    make_box("MainWall", size=(w, d, h), mat=mat_wall, parent=root, location=(0, 0, 0.48 + h * 0.5), bevel=0.06)
    # Corner timber/stone pilasters
    for sx in (-w * 0.495, w * 0.495):
        for sy in (-d * 0.495, d * 0.495):
            make_box(f"Pilaster_{sx:.1f}_{sy:.1f}", size=(0.38, 0.38, h + 0.1), mat=mat_trim, parent=root, location=(sx, sy, 0.48 + h * 0.5), bevel=0.03)
    # Horizontal cornice belt
    make_box("Cornice", size=(w + 0.35, d + 0.35, 0.28), mat=mat_trim, parent=root, location=(0, 0, 0.48 + h), bevel=0.03)

    if style == "museum":
        # Grand classical museum facade with columns & dome!
        make_box("Steps1", size=(w * 0.72, 1.8, 0.28), mat=mat_stone, parent=root, location=(0, -d * 0.5 - 0.8, 0.14), bevel=0.03)
        make_box("Steps2", size=(w * 0.62, 1.1, 0.28), mat=mat_stone, parent=root, location=(0, -d * 0.5 - 0.45, 0.42), bevel=0.03)
        for cx in (-3.2, -1.6, 1.6, 3.2):
            make_cylinder(f"Column_{cx}", radius1=0.34, radius2=0.30, depth=h, mat=mat_cream, parent=root, location=(cx, -d * 0.5 - 0.95, 0.48 + h * 0.5))
            make_box(f"Cap_{cx}", size=(0.88, 0.88, 0.24), mat=mat_trim, parent=root, location=(cx, -d * 0.5 - 0.95, 0.48 + h - 0.12), bevel=0.02)
        # Pediment & copper dome
        add_pitched_roof(root, w, d, 2.2, 0.48 + h + 0.12, mat_roof, mat_trim)
        make_cylinder("DomeBase", radius1=2.6, radius2=2.45, depth=1.1, mat=mat_cream, parent=root, location=(0, 0, 0.48 + h + 1.9))
        make_uv_sphere("CopperDome", radius=2.45, scale=(1, 1, 0.72), mat=mat_roof, parent=root, location=(0, 0, 0.48 + h + 2.4))
        make_uv_sphere("DomeFinial", radius=0.25, mat=mat_brass, parent=root, location=(0, 0, 0.48 + h + 4.25))
        make_box("MuseumSign", size=(4.6, 0.24, 0.82), mat=mat_brass, parent=root, location=(0, -d * 0.5 - 1.1, 0.48 + h - 0.18), bevel=0.03)
    elif style == "police":
        # Flat parapet with clock tower / crest!
        make_box("Parapet", size=(w + 0.28, d + 0.28, 0.85), mat=mat_trim, parent=root, location=(0, 0, 0.48 + h + 0.42), bevel=0.04)
        make_box("Tower", size=(2.6, 2.6, 2.8), mat=mat_wall, parent=root, location=(0, -0.4, 0.48 + h + 1.8), bevel=0.05)
        add_pitched_roof(root, 2.7, 2.7, 1.5, 0.48 + h + 3.2, mat_roof, mat_trim)
        make_cylinder("ClockFace", radius1=0.72, radius2=0.72, depth=0.2, mat=mat_cream, parent=root, location=(0, -1.72, 0.48 + h + 1.9), rotation=(math.radians(90), 0, 0))
        make_torus("ClockRim", major_radius=0.72, minor_radius=0.07, mat=mat_brass, parent=root, location=(0, -1.78, 0.48 + h + 1.9), rotation=(math.radians(90), 0, 0))
        # Blue police globes flanking doorway
        mat_lamp = make_mat("PoliceBlueGlow", (0.28, 0.60, 0.98), roughness=0.15, emission=(0.25, 0.58, 0.98), emission_strength=1.2)
        for lx in (-1.55, 1.55):
            make_uv_sphere(f"PoliceLamp_{lx}", radius=0.24, mat=mat_lamp, parent=root, location=(lx, -d * 0.5 - 0.35, 2.55))
    else:
        add_pitched_roof(root, w, d, 2.6 if h > 4 else 2.2, 0.48 + h + 0.12, mat_roof, mat_trim)

    # Front Door
    add_door(root, 0, -d * 0.5 - 0.04, 0.48, mat_door, mat_trim, mat_brass)

    # Windows on front, back, sides
    win_y = -d * 0.5 - 0.02
    add_window(root, -w * 0.32, win_y, 2.15, mat_cream, mat_glass, mat_shut)
    add_window(root, w * 0.32, win_y, 2.15, mat_cream, mat_glass, mat_shut)
    if h >= 5.2:
        add_window(root, -w * 0.32, win_y, 4.35, mat_cream, mat_glass, mat_shut, w=0.95, h=1.05)
        add_window(root, 0, win_y, 4.35, mat_cream, mat_glass, mat_shut, w=0.95, h=1.05)
        add_window(root, w * 0.32, win_y, 4.35, mat_cream, mat_glass, mat_shut, w=0.95, h=1.05)
    # Side windows
    add_window(root, -w * 0.5 - 0.02, 0, 2.25, mat_cream, mat_glass, mat_shut, rot_z=math.radians(90))
    add_window(root, w * 0.5 + 0.02, 0, 2.25, mat_cream, mat_glass, mat_shut, rot_z=math.radians(-90))

    # Optional striped shop awning + sign board
    if awning_c:
        mat_awn = make_mat(f"{name}_awning", awning_c, roughness=0.72)
        add_awning(root, -d * 0.5, 3.12, w * 0.86, mat_awn, mat_cream)
        make_box("SignBoard", size=(3.2, 0.18, 0.72), mat=mat_trim, parent=root, location=(0, -d * 0.5 - 0.25, 3.85), bevel=0.03)
        make_box("SignInset", size=(2.9, 0.22, 0.54), mat=mat_awn, parent=root, location=(0, -d * 0.5 - 0.27, 3.85), bevel=0.02)

    export_glb(os.path.join(OUT_DIR, filename))


def build_props():
    """Exports town fountain, lamps, benches, trees, pergola, cafe set, and clue props."""
    # 1. Town Fountain
    clear_scene()
    root = make_empty("Fountain")
    mat_stone = make_mat("FntStone", (0.78, 0.76, 0.70), roughness=0.82)
    mat_stone_d = make_mat("FntStoneDark", (0.58, 0.56, 0.52), roughness=0.88)
    mat_water = make_mat("FntWater", (0.24, 0.64, 0.82), roughness=0.08, metalness=0.15)
    mat_brass = make_mat("FntBrass", (0.86, 0.68, 0.22), roughness=0.28, metalness=0.85)
    make_cylinder("BasinOuter", radius1=3.2, radius2=3.05, depth=0.68, segments=24, mat=mat_stone, parent=root, location=(0, 0, 0.34))
    make_torus("BasinRim", major_radius=3.05, minor_radius=0.22, major_seg=28, mat=mat_stone_d, parent=root, location=(0, 0, 0.68))
    make_cylinder("WaterDisc", radius1=2.92, radius2=2.92, depth=0.10, segments=28, mat=mat_water, parent=root, location=(0, 0, 0.69))
    make_lathe("CenterPedestal", [
        (0.85, 0.0), (0.72, 0.35), (0.42, 0.85), (0.55, 1.35),
        (1.38, 1.58), (1.35, 1.72), (0.34, 1.62), (0.28, 2.35), (0.42, 2.55), (0.14, 2.75)
    ], segments=24, mat=mat_stone, parent=root, location=(0, 0, 0.25))
    make_cylinder("WaterDiscUpper", radius1=1.24, radius2=1.24, depth=0.06, segments=24, mat=mat_water, parent=root, location=(0, 0, 1.98))
    # Cute golden duck statue on top of fountain!
    make_uv_sphere("StatueBody", radius=0.34, scale=(0.95, 1.25, 0.85), mat=mat_brass, parent=root, location=(0, 0, 3.15))
    make_uv_sphere("StatueHead", radius=0.22, mat=mat_brass, parent=root, location=(0, -0.22, 3.50))
    make_uv_sphere("StatueBill", radius=0.11, scale=(1.0, 1.3, 0.35), mat=mat_brass, parent=root, location=(0, -0.42, 3.46))
    export_glb(os.path.join(OUT_DIR, "prop_fountain.glb"))

    # 2. Street Lamp
    clear_scene()
    root = make_empty("StreetLamp")
    mat_iron = make_mat("IronDark", (0.14, 0.16, 0.18), roughness=0.45, metalness=0.78)
    mat_glow = make_mat("LampWarm", (1.0, 0.88, 0.58), roughness=0.18, emission=(1.0, 0.84, 0.45), emission_strength=2.2)
    make_cylinder("LampBase", radius1=0.24, radius2=0.16, depth=0.55, segments=12, mat=mat_iron, parent=root, location=(0, 0, 0.275))
    make_cylinder("LampPole", radius1=0.085, radius2=0.06, depth=3.4, segments=12, mat=mat_iron, parent=root, location=(0, 0, 2.2))
    make_box("LampArm", size=(0.14, 0.65, 0.10), mat=mat_iron, parent=root, location=(0, -0.2, 3.72), bevel=0.02)
    make_cylinder("LampCap", radius1=0.32, radius2=0.08, depth=0.24, segments=6, mat=mat_iron, parent=root, location=(0, -0.42, 3.64))
    make_uv_sphere("LampGlobe", radius=0.20, scale=(0.9, 0.9, 1.15), mat=mat_glow, parent=root, location=(0, -0.42, 3.38))
    export_glb(os.path.join(OUT_DIR, "prop_lamp.glb"))

    # 3. Park Bench
    clear_scene()
    root = make_empty("Bench")
    mat_wood = make_mat("BenchWood", (0.54, 0.34, 0.18), roughness=0.78)
    mat_iron = make_mat("IronDark", (0.14, 0.16, 0.18), roughness=0.45, metalness=0.78)
    for sx in (-0.82, 0.82):
        make_box(f"LegF_{sx}", size=(0.10, 0.56, 0.48), mat=mat_iron, parent=root, location=(sx, 0, 0.24), bevel=0.02)
        make_box(f"BackPost_{sx}", size=(0.09, 0.10, 0.68), mat=mat_iron, parent=root, location=(sx, 0.26, 0.68), rotation=(math.radians(14), 0, 0), bevel=0.015)
    for sy in (-0.18, 0.0, 0.18):
        make_box(f"Seat_{sy}", size=(1.95, 0.15, 0.07), mat=mat_wood, parent=root, location=(0, sy, 0.50), bevel=0.015)
    for sz in (0.72, 0.90):
        make_box(f"Back_{sz}", size=(1.95, 0.07, 0.14), mat=mat_wood, parent=root, location=(0, 0.29 + (sz - 0.72) * 0.22, sz), rotation=(math.radians(14), 0, 0), bevel=0.015)
    export_glb(os.path.join(OUT_DIR, "prop_bench.glb"))

    # 4. Stylized Oak Tree
    clear_scene()
    root = make_empty("OakTree")
    mat_bark = make_mat("Bark", (0.38, 0.24, 0.14), roughness=0.92)
    mat_leaf1 = make_mat("LeafLight", (0.28, 0.56, 0.24), roughness=0.80)
    mat_leaf2 = make_mat("LeafMid", (0.20, 0.46, 0.19), roughness=0.82)
    make_cylinder("Trunk", radius1=0.44, radius2=0.26, depth=2.8, segments=10, mat=mat_bark, parent=root, location=(0, 0, 1.4))
    make_uv_sphere("CanopyMain", radius=1.95, scale=(1.1, 1.05, 0.92), segments=14, rings=10, mat=mat_leaf1, parent=root, location=(0, 0, 3.8))
    make_uv_sphere("CanopyL", radius=1.35, scale=(1.0, 0.95, 0.85), segments=12, rings=8, mat=mat_leaf2, parent=root, location=(-1.15, 0.4, 3.35))
    make_uv_sphere("CanopyR", radius=1.28, scale=(1.0, 1.0, 0.88), segments=12, rings=8, mat=mat_leaf2, parent=root, location=(1.10, -0.5, 3.45))
    make_uv_sphere("CanopyTop", radius=1.18, scale=(1.0, 1.0, 0.82), segments=12, rings=8, mat=mat_leaf1, parent=root, location=(0.2, 0.25, 4.9))
    export_glb(os.path.join(OUT_DIR, "prop_tree_oak.glb"))

    # 5. Cafe Table & Umbrella
    clear_scene()
    root = make_empty("CafeTable")
    mat_iron = make_mat("IronDark", (0.14, 0.16, 0.18), roughness=0.45, metalness=0.78)
    mat_top = make_mat("MarbleTop", (0.94, 0.91, 0.86), roughness=0.35)
    mat_umb1 = make_mat("UmbRed", (0.76, 0.22, 0.20), roughness=0.78)
    mat_umb2 = make_mat("UmbCream", (0.96, 0.92, 0.84), roughness=0.78)
    make_cylinder("TblBase", radius1=0.36, radius2=0.14, depth=0.12, mat=mat_iron, parent=root, location=(0, 0, 0.06))
    make_cylinder("TblLeg", radius1=0.06, radius2=0.06, depth=0.76, mat=mat_iron, parent=root, location=(0, 0, 0.44))
    make_cylinder("TblTop", radius1=0.78, radius2=0.78, depth=0.07, mat=mat_top, parent=root, location=(0, 0, 0.84))
    make_cylinder("UmbPole", radius1=0.04, radius2=0.04, depth=2.3, mat=mat_iron, parent=root, location=(0, 0, 1.98))
    make_cylinder("UmbCanopy", radius1=1.45, radius2=0.08, depth=0.55, segments=8, mat=mat_umb1, parent=root, location=(0, 0, 2.95))
    make_torus("UmbTrim", major_radius=1.42, minor_radius=0.05, major_seg=16, mat=mat_umb2, parent=root, location=(0, 0, 2.68))
    # Two little chairs
    for sx in (-1.02, 1.02):
        make_cylinder(f"ChairSeat_{sx}", radius1=0.26, radius2=0.26, depth=0.05, mat=mat_umb2, parent=root, location=(sx, 0, 0.48))
        make_cylinder(f"ChairLeg_{sx}", radius1=0.04, radius2=0.18, depth=0.46, mat=mat_iron, parent=root, location=(sx, 0, 0.24))
    export_glb(os.path.join(OUT_DIR, "prop_cafe_table.glb"))

    # 6. Clue Pedestal / Sparkling Mystery Prop (Golden Croissant, Velvet Key, Night Lantern, etc.)
    clear_scene()
    root = make_empty("ClueMarker")
    mat_gold = make_mat("ClueGold", (0.98, 0.78, 0.16), roughness=0.22, metalness=0.82, emission=(0.98, 0.74, 0.12), emission_strength=0.6)
    mat_wood = make_mat("ClueWood", (0.50, 0.31, 0.16), roughness=0.72)
    mat_velvet = make_mat("ClueVelvet", (0.72, 0.16, 0.20), roughness=0.85)
    make_box("EvidenceCrate", size=(0.68, 0.52, 0.38), mat=mat_wood, parent=root, location=(0, 0, 0.19), bevel=0.03)
    make_box("VelvetCloth", size=(0.56, 0.40, 0.06), mat=mat_velvet, parent=root, location=(0, 0, 0.40), bevel=0.02)
    make_torus("ClueLensRim", major_radius=0.18, minor_radius=0.032, mat=mat_gold, parent=root, location=(0, 0, 0.68), rotation=(math.radians(90), 0, 0))
    make_uv_sphere("ClueGem", radius=0.09, mat=mat_gold, parent=root, location=(0, 0, 0.68))
    export_glb(os.path.join(OUT_DIR, "prop_clue_crate.glb"))


if __name__ == "__main__":
    build_town_building("Bakery", "building_bakery.glb", 7.4, 5.8, 5.6, (0.96, 0.87, 0.70), (0.72, 0.30, 0.20), (0.48, 0.30, 0.16), (0.62, 0.34, 0.18), (0.76, 0.36, 0.22), style="shop", awning_c=(0.82, 0.28, 0.22))
    build_town_building("PoliceStation", "building_police.glb", 8.2, 6.2, 5.8, (0.74, 0.78, 0.84), (0.18, 0.26, 0.42), (0.36, 0.40, 0.48), (0.16, 0.24, 0.40), (0.20, 0.30, 0.48), style="police")
    build_town_building("DetectiveOffice", "building_detective_office.glb", 6.8, 5.6, 5.4, (0.68, 0.56, 0.42), (0.34, 0.22, 0.14), (0.40, 0.26, 0.16), (0.46, 0.22, 0.14), (0.30, 0.36, 0.26), style="shop", awning_c=(0.24, 0.40, 0.28))
    build_town_building("Cafe", "building_cafe.glb", 7.2, 5.6, 5.2, (0.90, 0.84, 0.76), (0.28, 0.42, 0.36), (0.38, 0.28, 0.20), (0.20, 0.36, 0.28), (0.26, 0.46, 0.36), style="shop", awning_c=(0.20, 0.48, 0.34))
    build_town_building("Museum", "building_museum.glb", 10.6, 7.6, 6.2, (0.92, 0.88, 0.79), (0.28, 0.54, 0.48), (0.72, 0.66, 0.56), (0.46, 0.26, 0.14), (0.32, 0.48, 0.44), style="museum")
    build_town_building("HouseA", "building_house_a.glb", 6.2, 5.4, 4.8, (0.94, 0.80, 0.72), (0.64, 0.28, 0.22), (0.46, 0.32, 0.20), (0.34, 0.52, 0.42), (0.34, 0.52, 0.42), style="cottage")
    build_town_building("HouseB", "building_house_b.glb", 6.2, 5.4, 5.0, (0.82, 0.88, 0.82), (0.34, 0.40, 0.48), (0.42, 0.34, 0.26), (0.66, 0.36, 0.20), (0.28, 0.38, 0.48), style="cottage")
    build_props()
    print("ALL WORLD ASSETS GENERATED!")
