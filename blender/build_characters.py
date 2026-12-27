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
    make_torus, make_empty, make_lathe, keyframe_transform,
    push_action_to_nla, export_glb, create_mesh_obj
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)

def build_duck_detective():
    """Builds the hero Yellow Rubber Duck Detective with 6 distinct Blender Actions."""
    clear_scene()
    root = make_empty("DuckRoot")
    body_piv = make_empty("BodyPivot", parent=root, location=(0, 0.56, 0))
    head_piv = make_empty("HeadPivot", parent=body_piv, location=(0, 0.44, 0.06))
    wing_l = make_empty("WingLPivot", parent=body_piv, location=(-0.38, 0.08, 0.02))
    wing_r = make_empty("WingRPivot", parent=body_piv, location=(0.38, 0.08, 0.02))
    foot_l = make_empty("FootLPivot", parent=root, location=(-0.16, 0.12, 0.05))
    foot_r = make_empty("FootRPivot", parent=root, location=(0.16, 0.12, 0.05))
    tail_piv = make_empty("TailPivot", parent=body_piv, location=(0, 0.06, -0.44))

    mat_yellow = make_mat("DuckYellow", (0.98, 0.78, 0.11), roughness=0.38, metalness=0.0)
    mat_orange = make_mat("DuckOrange", (0.95, 0.42, 0.08), roughness=0.45, metalness=0.0)
    mat_eye_w = make_mat("EyeWhite", (0.98, 0.98, 0.96), roughness=0.2)
    mat_eye_k = make_mat("EyeBlack", (0.06, 0.07, 0.10), roughness=0.12)
    mat_trench = make_mat("TrenchCoat", (0.52, 0.36, 0.21), roughness=0.82)
    mat_trench_d = make_mat("TrenchDark", (0.34, 0.22, 0.12), roughness=0.85)
    mat_hat = make_mat("DetectiveHat", (0.36, 0.23, 0.13), roughness=0.78)
    mat_band = make_mat("HatBand", (0.68, 0.17, 0.15), roughness=0.70)
    mat_brass = make_mat("Brass", (0.85, 0.66, 0.22), roughness=0.28, metalness=0.85)
    mat_lens = make_mat("GlassLens", (0.76, 0.92, 0.98), roughness=0.08, metalness=0.1)
    mat_bow = make_mat("BowTie", (0.72, 0.16, 0.16), roughness=0.65)
    mat_shirt = make_mat("ShirtCream", (0.96, 0.92, 0.84), roughness=0.75)

    # Note: In Blender Z is up, -Y is forward (which maps to +Z forward in Three.js Y-up export!)
    # Let's build character facing +Y in Blender? Wait: export_yup=True maps Blender (X, Y, Z) -> glTF (X, Z, -Y).
    # So facing -Y in Blender becomes facing +Z in Three.js (standard Three.js forward!).
    # Let's place front/beak on -Y axis!
    # Re-center head & tail for -Y forward
    head_piv.location = (0, -0.05, 0.44)
    wing_l.location = (-0.37, 0.0, 0.06)
    wing_r.location = (0.37, 0.0, 0.06)
    tail_piv.location = (0, 0.42, 0.05)
    foot_l.location = (-0.16, -0.05, 0.08)
    foot_r.location = (0.16, -0.05, 0.08)
    body_piv.location = (0, 0.0, 0.50)

    # Plump rubber-duck body tucked cleanly inside the trench coat (front Y reaches -0.306)
    make_uv_sphere("DuckBody", radius=0.36, scale=(0.95, 0.96, 0.92), mat=mat_yellow, parent=body_piv, location=(0, 0.04, -0.02))
    # Subtle neck/upper chest fluff sitting neatly above the collar opening (never punches through coat!)
    make_uv_sphere("DuckChest", radius=0.18, scale=(0.82, 0.52, 0.65), mat=mat_yellow, parent=body_piv, location=(0, -0.14, 0.21))

    # Cute curled duck tail
    make_uv_sphere("DuckTail", radius=0.16, scale=(0.9, 1.5, 0.75), mat=mat_yellow, parent=tail_piv, location=(0, 0.1, 0.07), rotation=(math.radians(32), 0, 0))

    # Full-coverage trench coat cleanly enveloping front chest, sides, and back (front Y reaches -0.435)
    make_lathe("TrenchBody", [
        (0.43, -0.20),
        (0.455, -0.02),
        (0.43, 0.14),
        (0.34, 0.25),
        (0.26, 0.28),
    ], segments=28, mat=mat_trench, parent=body_piv, location=(0, 0.02, 0.02))
    # Coat belt & proud brass buckle
    make_torus("TrenchBelt", major_radius=0.455, minor_radius=0.036, mat=mat_trench_d, parent=body_piv, location=(0, 0.02, -0.04))
    make_box("BeltBuckle", size=(0.12, 0.055, 0.09), mat=mat_brass, parent=body_piv, location=(0, -0.44, -0.04), bevel=0.012)
    # Shirt collar + red bowtie seated cleanly on the front chest
    make_cylinder("ShirtFront", radius1=0.155, radius2=0.125, depth=0.18, mat=mat_shirt, parent=body_piv, location=(0, -0.31, 0.20), rotation=(math.radians(22), 0, 0))
    make_box("BowL", size=(0.095, 0.045, 0.075), mat=mat_bow, parent=body_piv, location=(-0.068, -0.405, 0.235), rotation=(0, math.radians(-12), 0), bevel=0.012)
    make_box("BowR", size=(0.095, 0.045, 0.075), mat=mat_bow, parent=body_piv, location=(0.068, -0.405, 0.235), rotation=(0, math.radians(12), 0), bevel=0.012)
    make_uv_sphere("BowKnot", radius=0.035, mat=mat_bow, parent=body_piv, location=(0, -0.42, 0.235))
    # Lapels hugging the front slope of the trench coat
    make_box("LapelL", size=(0.11, 0.048, 0.24), mat=mat_trench_d, parent=body_piv, location=(-0.155, -0.38, 0.175), rotation=(math.radians(18), math.radians(-22), math.radians(-18)), bevel=0.01)
    make_box("LapelR", size=(0.11, 0.048, 0.24), mat=mat_trench_d, parent=body_piv, location=(0.155, -0.38, 0.175), rotation=(math.radians(18), math.radians(22), math.radians(18)), bevel=0.01)
    # Double-breasted coat buttons following coat curvature
    for z, by in ((-0.12, -0.428), (-0.01, -0.448), (0.09, -0.436)):
        make_uv_sphere(f"CoatBtnL_{z:.2f}", radius=0.027, mat=mat_trench_d, parent=body_piv, location=(-0.105, by, z))
        make_uv_sphere(f"CoatBtnR_{z:.2f}", radius=0.027, mat=mat_trench_d, parent=body_piv, location=(0.105, by, z))

    # Head
    make_uv_sphere("DuckHead", radius=0.33, scale=(1.04, 1.0, 0.96), mat=mat_yellow, parent=head_piv, location=(0, 0, 0.16))
    # Tuft of feathers on forehead
    make_uv_sphere("CheekL", radius=0.11, scale=(1.0, 0.65, 0.7), mat=mat_yellow, parent=head_piv, location=(-0.22, -0.20, 0.06))
    make_uv_sphere("CheekR", radius=0.11, scale=(1.0, 0.65, 0.7), mat=mat_yellow, parent=head_piv, location=(0.22, -0.20, 0.06))

    # Flat sculpted rubber-duck bill (upper + lower)
    make_uv_sphere("BillUpper", radius=0.18, scale=(1.05, 1.25, 0.36), mat=mat_orange, parent=head_piv, location=(0, -0.33, 0.09))
    make_uv_sphere("BillLower", radius=0.14, scale=(0.95, 1.12, 0.25), mat=mat_orange, parent=head_piv, location=(0, -0.30, 0.02))

    # Expressive cartoon detective eyes + determined brows
    for side, sx in (("L", -0.14), ("R", 0.14)):
        make_uv_sphere(f"EyeW_{side}", radius=0.072, scale=(0.92, 0.55, 1.05), mat=mat_eye_w, parent=head_piv, location=(sx, -0.29, 0.21))
        make_uv_sphere(f"EyeK_{side}", radius=0.044, scale=(0.88, 0.6, 1.0), mat=mat_eye_k, parent=head_piv, location=(sx * 0.96, -0.325, 0.205))
        make_uv_sphere(f"EyeShine_{side}", radius=0.016, mat=mat_eye_w, parent=head_piv, location=(sx - 0.018, -0.348, 0.228))
        brow_tilt = 0.22 if side == "L" else -0.22
        make_box(f"Brow_{side}", size=(0.11, 0.035, 0.028), mat=mat_trench_d, parent=head_piv, location=(sx, -0.30, 0.30), rotation=(0, brow_tilt, 0), bevel=0.008)

    # Iconic Detective Deerstalker / Classic Fedora Hat
    make_cylinder("HatBrim", radius1=0.44, radius2=0.40, depth=0.04, mat=mat_hat, parent=head_piv, location=(0, 0.01, 0.42))
    # Front/back visor flaps for iconic detective silhouette
    make_uv_sphere("HatVisorF", radius=0.22, scale=(1.1, 0.95, 0.18), mat=mat_hat, parent=head_piv, location=(0, -0.24, 0.40), rotation=(math.radians(10), 0, 0))
    make_uv_sphere("HatVisorB", radius=0.20, scale=(1.05, 0.9, 0.18), mat=mat_hat, parent=head_piv, location=(0, 0.25, 0.40), rotation=(math.radians(-10), 0, 0))
    make_lathe("HatCrown", [
        (0.28, 0.0),
        (0.295, 0.08),
        (0.265, 0.20),
        (0.20, 0.28),
        (0.10, 0.31),
        (0.01, 0.315),
    ], segments=24, mat=mat_hat, parent=head_piv, location=(0, 0.01, 0.42))
    make_torus("HatBand", major_radius=0.29, minor_radius=0.032, mat=mat_band, parent=head_piv, location=(0, 0.01, 0.46))
    make_uv_sphere("HatPin", radius=0.035, mat=mat_brass, parent=head_piv, location=(0.28, -0.08, 0.47))

    # Helper: closed oval tapered loft (rx, ry, z) so sleeves match the flattened duck wing cleanly
    def make_oval_lathe(name, profile, segments=24, mat=None, parent=None, location=(0, 0, 0), rotation=(0, 0, 0)):
        bm = bmesh.new()
        rings = []
        for rx, ry, z in profile:
            ring = []
            for i in range(segments):
                ang = 2.0 * math.pi * i / segments
                ring.append(bm.verts.new((rx * math.cos(ang), ry * math.sin(ang), z)))
            rings.append(ring)
        for k in range(len(rings) - 1):
            r0, r1 = rings[k], rings[k + 1]
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
        if profile[0][0] > 0.001 and profile[0][1] > 0.001:
            bm.faces.new(list(reversed(rings[0])))
        if profile[-1][0] > 0.001 and profile[-1][1] > 0.001:
            bm.faces.new(rings[-1])
        return create_mesh_obj(name, bm, mat=mat, parent=parent, location=location, rotation=rotation, smooth=True)

    # Wings & tailored sleeves — aligned along a shared ArmAxis so zero gaps or wall piercing can occur!
    wing_axes = {}
    for side, piv, s in (("L", wing_l, -1.0), ("R", wing_r, 1.0)):
        # In Blender right-hand rule around +Y: negative rot_y tilts -Z outward toward +X (right side)
        ax = make_empty(
            f"ArmAxis_{side}",
            parent=piv,
            location=(s * 0.025, 0.0, 0.015),
            rotation=(math.radians(-6), -s * math.radians(22), 0),
        )
        wing_axes[side] = ax

        # Seamless shoulder cap blending smoothly into the trench coat torso
        make_uv_sphere(
            f"ShoulderCap_{side}",
            radius=0.145,
            scale=(0.88, 1.05, 0.88),
            mat=mat_trench,
            parent=ax,
            location=(0, 0, 0.055),
        )
        # Solid oval trench coat sleeve (wider in Y than X to enclose the flipper cleanly)
        make_oval_lathe(
            f"Sleeve_{side}",
            [
                (0.114, 0.136, -0.105),
                (0.120, 0.142, -0.02),
                (0.126, 0.148, 0.08),
            ],
            segments=24,
            mat=mat_trench,
            parent=ax,
        )
        # Rolled cuff band + recessed solid dark lining cap so looking underneath never shows a hole
        make_oval_lathe(
            f"CuffBand_{side}",
            [
                (0.120, 0.142, -0.118),
                (0.129, 0.151, -0.100),
                (0.129, 0.151, -0.068),
                (0.121, 0.143, -0.056),
            ],
            segments=24,
            mat=mat_trench_d,
            parent=ax,
        )
        make_oval_lathe(
            f"CuffLining_{side}",
            [
                (0.108, 0.130, -0.116),
                (0.108, 0.130, -0.092),
            ],
            segments=24,
            mat=mat_trench_d,
            parent=ax,
        )
        # Brass coat-cuff button on outer front face
        make_uv_sphere(
            f"CuffBtn_{side}",
            radius=0.019,
            mat=mat_brass,
            parent=ax,
            location=(s * 0.128, -0.042, -0.086),
        )
        # Sculpted yellow wing/arm emerging cleanly from the center of the cuff lining (strictly smaller than cuff)
        make_oval_lathe(
            f"Wing{side}Mesh",
            [
                (0.042, 0.062, -0.275),
                (0.068, 0.096, -0.220),
                (0.074, 0.104, -0.140),
                (0.070, 0.098, -0.065),
                (0.058, 0.080, 0.020),
            ],
            segments=22,
            mat=mat_yellow,
            parent=ax,
        )
        # Rounded flipper tip / mitten pad
        make_uv_sphere(
            f"Wing{side}Hand",
            radius=0.075,
            scale=(0.82, 1.05, 0.88),
            mat=mat_yellow,
            parent=ax,
            location=(0.0, -0.018, -0.258),
        )

    # Magnifying glass held properly in the RIGHT hand — handle clasped forward-up, lens clear of arm & coat
    mag_ax = wing_axes["R"]
    # Small yellow thumb/feather wrap curling over the handle so it reads as firmly gripped
    make_uv_sphere(
        "WingRThumb",
        radius=0.036,
        scale=(0.95, 1.15, 0.82),
        mat=mat_yellow,
        parent=mag_ax,
        location=(0.032, -0.088, -0.238),
        rotation=(math.radians(35), 0, math.radians(-18)),
    )
    # Grip sits right against the outer-front edge of WingRHand; +X rot swings +Z forward (-Y), +Y rot leans +Z outward (+X)
    mag_piv = make_empty(
        "Magnifier",
        parent=mag_ax,
        location=(0.068, -0.094, -0.250),
        rotation=(math.radians(54), math.radians(20), 0),
    )
    # Brass end pommel, dark polished wood handle, and brass collar ferrule
    make_uv_sphere("MagPommel", radius=0.026, mat=mat_brass, parent=mag_piv, location=(0, 0, -0.048))
    make_cylinder("MagHandle", radius1=0.022, radius2=0.026, depth=0.19, mat=mat_trench_d, parent=mag_piv, location=(0, 0, 0.045))
    make_cylinder("MagFerrule", radius1=0.031, radius2=0.028, depth=0.030, mat=mat_brass, parent=mag_piv, location=(0, 0, 0.148))
    # Brass rim & glossy lens seated directly atop the ferrule (bottom of rim z = 0.270 - 0.108 = 0.162)
    make_torus("MagRim", major_radius=0.108, minor_radius=0.017, mat=mat_brass, parent=mag_piv, location=(0, 0, 0.270), rotation=(math.radians(90), 0, 0))
    make_cylinder("MagLens", radius1=0.100, radius2=0.100, depth=0.015, mat=mat_lens, parent=mag_piv, location=(0, 0, 0.270), rotation=(math.radians(90), 0, 0))

    # Webbed orange feet
    for side, piv in (("L", foot_l), ("R", foot_r)):
        make_uv_sphere(f"FootPad_{side}", radius=0.13, scale=(0.95, 1.45, 0.36), mat=mat_orange, parent=piv, location=(0, -0.05, -0.03))
        make_cylinder(f"Ankle_{side}", radius1=0.055, radius2=0.055, depth=0.14, mat=mat_orange, parent=piv, location=(0, 0.02, 0.04))

    # ===== Create 6 Real Blender Animation Actions (isolated Action per pivot!) =====
    def new_clip(obj, clip_name):
        if not obj.animation_data:
            obj.animation_data_create()
        act = bpy.data.actions.new(f"{obj.name}_{clip_name}")
        obj.animation_data.action = act
        return act

    def finish_clip(items, clip_name):
        for obj, act in items:
            push_action_to_nla(obj, act, clip_name)

    # 1. Idle (gentle breathing & curious head tilt)
    a_b = new_clip(body_piv, "Idle")
    keyframe_transform(body_piv, 1, location=(0, 0.0, 0.50), rotation=(0, 0, 0), scale=(1, 1, 1))
    keyframe_transform(body_piv, 24, location=(0, 0.0, 0.535), rotation=(0.02, 0, 0), scale=(1.01, 1.01, 0.99))
    keyframe_transform(body_piv, 48, location=(0, 0.0, 0.50), rotation=(0, 0, 0), scale=(1, 1, 1))
    a_h = new_clip(head_piv, "Idle")
    keyframe_transform(head_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(head_piv, 18, rotation=(0.04, 0.14, 0.12))
    keyframe_transform(head_piv, 36, rotation=(-0.02, -0.08, -0.10))
    keyframe_transform(head_piv, 48, rotation=(0, 0, 0))
    a_wl = new_clip(wing_l, "Idle")
    keyframe_transform(wing_l, 1, rotation=(0, 0, 0))
    keyframe_transform(wing_l, 24, rotation=(0, 0.08, 0))
    keyframe_transform(wing_l, 48, rotation=(0, 0, 0))
    a_wr = new_clip(wing_r, "Idle")
    keyframe_transform(wing_r, 1, rotation=(0, 0, 0))
    keyframe_transform(wing_r, 24, rotation=(-0.08, -0.08, 0))
    keyframe_transform(wing_r, 48, rotation=(0, 0, 0))
    a_tl = new_clip(tail_piv, "Idle")
    keyframe_transform(tail_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(tail_piv, 12, rotation=(0, 0, 0.16))
    keyframe_transform(tail_piv, 36, rotation=(0, 0, -0.16))
    keyframe_transform(tail_piv, 48, rotation=(0, 0, 0))
    finish_clip([(body_piv, a_b), (head_piv, a_h), (wing_l, a_wl), (wing_r, a_wr), (tail_piv, a_tl)], "Idle")

    # 2. Walk (adorable duck waddle!)
    a_b = new_clip(body_piv, "Walk")
    a_fl = new_clip(foot_l, "Walk")
    a_fr = new_clip(foot_r, "Walk")
    a_wl = new_clip(wing_l, "Walk")
    a_wr = new_clip(wing_r, "Walk")
    a_h = new_clip(head_piv, "Walk")
    a_tl = new_clip(tail_piv, "Walk")
    for f, yw, bz, fl_y, fr_y, fr_r in [
        (1, 0.11, 0.50, -0.14, 0.06, -0.35),
        (7, 0.0, 0.56, -0.04, -0.04, 0.0),
        (13, -0.11, 0.50, 0.06, -0.14, 0.35),
        (19, 0.0, 0.56, -0.04, -0.04, 0.0),
        (25, 0.11, 0.50, -0.14, 0.06, -0.35),
    ]:
        keyframe_transform(body_piv, f, location=(0, 0, bz), rotation=(0.06, yw, yw * 0.45))
        keyframe_transform(foot_l, f, location=(-0.16, fl_y, 0.08 + max(0, -fr_r) * 0.08), rotation=(fr_r, 0, 0))
        keyframe_transform(foot_r, f, location=(0.16, fr_y, 0.08 + max(0, fr_r) * 0.08), rotation=(-fr_r, 0, 0))
        keyframe_transform(wing_l, f, rotation=(-fr_r * 0.7, 0.1, 0))
        keyframe_transform(wing_r, f, rotation=(fr_r * 0.7, -0.1, 0))
        keyframe_transform(head_piv, f, rotation=(-0.03, -yw * 0.7, 0))
        keyframe_transform(tail_piv, f, rotation=(0, 0, -yw * 1.8))
    finish_clip([
        (body_piv, a_b), (foot_l, a_fl), (foot_r, a_fr),
        (wing_l, a_wl), (wing_r, a_wr), (head_piv, a_h), (tail_piv, a_tl),
    ], "Walk")

    # 3. Run (energetic lean-forward flap waddle)
    a_b = new_clip(body_piv, "Run")
    a_fl = new_clip(foot_l, "Run")
    a_fr = new_clip(foot_r, "Run")
    a_wl = new_clip(wing_l, "Run")
    a_wr = new_clip(wing_r, "Run")
    a_h = new_clip(head_piv, "Run")
    a_tl = new_clip(tail_piv, "Run")
    for f, yw, bz, fl_y, fr_y, fr_r in [
        (1, 0.18, 0.49, -0.22, 0.12, -0.65),
        (5, 0.0, 0.62, -0.05, -0.05, 0.0),
        (9, -0.18, 0.49, 0.12, -0.22, 0.65),
        (13, 0.0, 0.62, -0.05, -0.05, 0.0),
        (17, 0.18, 0.49, -0.22, 0.12, -0.65),
    ]:
        keyframe_transform(body_piv, f, location=(0, 0, bz), rotation=(0.20, yw, yw * 0.5))
        keyframe_transform(foot_l, f, location=(-0.16, fl_y, 0.09 + max(0, -fr_r) * 0.11), rotation=(fr_r, 0, 0))
        keyframe_transform(foot_r, f, location=(0.16, fr_y, 0.09 + max(0, fr_r) * 0.11), rotation=(-fr_r, 0, 0))
        keyframe_transform(wing_l, f, rotation=(-0.3, 0.55 + yw * 0.8, 0))
        keyframe_transform(wing_r, f, rotation=(-0.3, -0.55 + yw * 0.8, 0))
        keyframe_transform(head_piv, f, rotation=(-0.16, -yw * 0.6, 0))
        keyframe_transform(tail_piv, f, rotation=(0.1, 0, -yw * 2.2))
    finish_clip([
        (body_piv, a_b), (foot_l, a_fl), (foot_r, a_fr),
        (wing_l, a_wl), (wing_r, a_wr), (head_piv, a_h), (tail_piv, a_tl),
    ], "Run")

    # 4. Turn (quick inquisitive pivot look)
    a_b = new_clip(body_piv, "Turn")
    keyframe_transform(body_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(body_piv, 8, rotation=(0.05, 0.14, -0.22))
    keyframe_transform(body_piv, 16, rotation=(0, 0, 0))
    a_h = new_clip(head_piv, "Turn")
    keyframe_transform(head_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(head_piv, 7, rotation=(0, 0.08, -0.35))
    keyframe_transform(head_piv, 16, rotation=(0, 0, 0))
    finish_clip([(body_piv, a_b), (head_piv, a_h)], "Turn")

    # 5. Investigate (lean down, raise magnifying glass FORWARD to inspect clues!)
    a_b = new_clip(body_piv, "Investigate")
    keyframe_transform(body_piv, 1, location=(0, 0, 0.50), rotation=(0, 0, 0))
    keyframe_transform(body_piv, 14, location=(0, -0.06, 0.44), rotation=(0.34, 0, 0))
    keyframe_transform(body_piv, 34, location=(0, -0.06, 0.44), rotation=(0.32, 0.05, 0.06))
    keyframe_transform(body_piv, 46, location=(0, 0, 0.50), rotation=(0, 0, 0))
    a_h = new_clip(head_piv, "Investigate")
    keyframe_transform(head_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(head_piv, 14, rotation=(-0.18, 0.10, -0.15))
    keyframe_transform(head_piv, 34, rotation=(-0.22, -0.12, 0.14))
    keyframe_transform(head_piv, 46, rotation=(0, 0, 0))
    a_wr = new_clip(wing_r, "Investigate")
    keyframe_transform(wing_r, 1, rotation=(0, 0, 0))
    # Negative X rotation swings the hanging right arm (-Z) FORWARD (-Y) and up
    keyframe_transform(wing_r, 14, rotation=(-1.05, 0.18, 0.0))
    keyframe_transform(wing_r, 34, rotation=(-1.08, 0.12, -0.06))
    keyframe_transform(wing_r, 46, rotation=(0, 0, 0))
    finish_clip([(body_piv, a_b), (head_piv, a_h), (wing_r, a_wr)], "Investigate")

    # 6. Discovery (excited hop & wings up!)
    a_b = new_clip(body_piv, "Discovery")
    keyframe_transform(body_piv, 1, location=(0, 0, 0.50), rotation=(0, 0, 0), scale=(1, 1, 1))
    keyframe_transform(body_piv, 6, location=(0, 0, 0.41), scale=(1.12, 1.12, 0.84))
    keyframe_transform(body_piv, 14, location=(0, 0, 0.84), rotation=(-0.12, 0, 0), scale=(0.92, 0.92, 1.14))
    keyframe_transform(body_piv, 24, location=(0, 0, 0.50), rotation=(0, 0, 0), scale=(1.08, 1.08, 0.92))
    keyframe_transform(body_piv, 32, location=(0, 0, 0.50), rotation=(0, 0, 0), scale=(1, 1, 1))
    a_wl = new_clip(wing_l, "Discovery")
    keyframe_transform(wing_l, 1, rotation=(0, 0, 0))
    keyframe_transform(wing_l, 14, rotation=(0, 1.35, 0.2))
    keyframe_transform(wing_l, 32, rotation=(0, 0, 0))
    a_wr = new_clip(wing_r, "Discovery")
    keyframe_transform(wing_r, 1, rotation=(0, 0, 0))
    keyframe_transform(wing_r, 14, rotation=(-0.45, -1.25, -0.2))
    keyframe_transform(wing_r, 32, rotation=(0, 0, 0))
    finish_clip([(body_piv, a_b), (wing_l, a_wl), (wing_r, a_wr)], "Discovery")

    # Reset pivots cleanly to their rest transforms before exporting
    bpy.context.scene.frame_set(1)
    head_piv.location = (0, -0.05, 0.44)
    wing_l.location = (-0.37, 0.0, 0.06)
    wing_r.location = (0.37, 0.0, 0.06)
    tail_piv.location = (0, 0.42, 0.05)
    foot_l.location = (-0.16, -0.05, 0.08)
    foot_r.location = (0.16, -0.05, 0.08)
    body_piv.location = (0, 0.0, 0.50)

    export_glb(os.path.join(OUT_DIR, "duck_detective.glb"))


def add_npc_idle_walk(body_piv, head_piv, arm_l, arm_r, leg_l, leg_r, base_z=0.58):
    def new_clip(obj, clip_name):
        if not obj.animation_data:
            obj.animation_data_create()
        act = bpy.data.actions.new(f"{obj.name}_{clip_name}")
        obj.animation_data.action = act
        return act

    # Idle (each pivot keeps its exact rest location!)
    ab_i = new_clip(body_piv, "Idle")
    keyframe_transform(body_piv, 1, location=(0, 0, base_z))
    keyframe_transform(body_piv, 24, location=(0, 0, base_z + 0.03))
    keyframe_transform(body_piv, 48, location=(0, 0, base_z))
    ah_i = new_clip(head_piv, "Idle")
    keyframe_transform(head_piv, 1, rotation=(0, 0, 0))
    keyframe_transform(head_piv, 20, rotation=(0.02, 0.08, 0.14))
    keyframe_transform(head_piv, 40, rotation=(-0.02, -0.05, -0.10))
    keyframe_transform(head_piv, 48, rotation=(0, 0, 0))
    push_action_to_nla(body_piv, ab_i, "Idle")
    push_action_to_nla(head_piv, ah_i, "Idle")

    # Walk (swings arms & legs smoothly around their own proper pivots!)
    ab_w = new_clip(body_piv, "Walk")
    al_w = new_clip(arm_l, "Walk")
    ar_w = new_clip(arm_r, "Walk")
    ll_w = new_clip(leg_l, "Walk")
    lr_w = new_clip(leg_r, "Walk")
    for f, bz, lr in [(1, base_z, -0.38), (9, base_z + 0.045, 0.0), (17, base_z, 0.38), (25, base_z + 0.045, 0.0), (33, base_z, -0.38)]:
        keyframe_transform(body_piv, f, location=(0, 0, bz), rotation=(0.03, lr * 0.12, 0))
        keyframe_transform(leg_l, f, rotation=(lr, 0, 0))
        keyframe_transform(leg_r, f, rotation=(-lr, 0, 0))
        keyframe_transform(arm_l, f, rotation=(-lr * 0.75, 0, 0))
        keyframe_transform(arm_r, f, rotation=(lr * 0.75, 0, 0))
    for obj, act in [(body_piv, ab_w), (arm_l, al_w), (arm_r, ar_w), (leg_l, ll_w), (leg_r, lr_w)]:
        push_action_to_nla(obj, act, "Walk")


def build_animal_npc(cfg):
    clear_scene()
    root = make_empty(f"NPC_{cfg['id']}")
    scale = cfg.get("scale", 1.0)
    base_z = cfg.get("base_z", 0.62)
    bw, bd, bh = cfg.get("body_scale", (1.0, 0.95, 1.05))
    body_piv = make_empty("BodyPivot", parent=root, location=(0, 0, base_z))
    head_piv = make_empty("HeadPivot", parent=body_piv, location=(0, -0.02, 0.38 * bh))
    arm_x = 0.35 * bw + 0.11
    arm_l = make_empty("ArmLPivot", parent=body_piv, location=(-arm_x, 0, 0.20))
    arm_r = make_empty("ArmRPivot", parent=body_piv, location=(arm_x, 0, 0.20))
    leg_l = make_empty("LegLPivot", parent=root, location=(-0.18, 0, 0.36))
    leg_r = make_empty("LegRPivot", parent=root, location=(0.18, 0, 0.36))

    mat_fur = make_mat(f"{cfg['id']}_fur", cfg["fur"], roughness=0.78)
    mat_sec = make_mat(f"{cfg['id']}_sec", cfg["secondary"], roughness=0.75)
    mat_cloth = make_mat(f"{cfg['id']}_cloth", cfg["outfit"], roughness=0.82)
    mat_acc = make_mat(f"{cfg['id']}_acc", cfg["accent"], roughness=0.45, metalness=cfg.get("accent_metal", 0.1))
    mat_eye_w = make_mat("EyeW", (0.97, 0.97, 0.95), roughness=0.2)
    mat_eye_k = make_mat("EyeK", (0.06, 0.06, 0.08), roughness=0.12)
    mat_nose = make_mat("Nose", cfg.get("nose", (0.14, 0.10, 0.09)), roughness=0.28)
    mat_gold = make_mat("Gold", (0.88, 0.68, 0.22), roughness=0.25, metalness=0.88)

    # Torso / Outfit
    make_uv_sphere("Torso", radius=0.38, scale=(bw, bd, bh), mat=mat_cloth, parent=body_piv, location=(0, 0, 0.08))
    # Belly / Apron / Vest detail
    make_uv_sphere("FrontPanel", radius=0.29, scale=(0.82, 0.48, 0.96), mat=mat_sec, parent=body_piv, location=(0, -0.22 * bd, 0.04))
    # Limbs
    for side, piv in (("L", arm_l), ("R", arm_r)):
        make_uv_sphere(f"Arm_{side}", radius=0.115, scale=(0.95, 0.95, 1.85), mat=mat_fur, parent=piv, location=(0, 0, -0.17))
        make_cylinder(f"Sleeve_{side}", radius1=0.115, radius2=0.13, depth=0.19, mat=mat_cloth, parent=piv, location=(0, 0, -0.05))
    for side, piv in (("L", leg_l), ("R", leg_r)):
        make_cylinder(f"Leg_{side}", radius1=0.105, radius2=0.12, depth=0.30, mat=mat_cloth, parent=piv, location=(0, 0, -0.14))
        make_uv_sphere(f"Shoe_{side}", radius=0.13, scale=(0.98, 1.45, 0.68), mat=mat_acc, parent=piv, location=(0, -0.06, -0.27))

    # Head
    hr = cfg.get("head_radius", 0.34)
    make_uv_sphere("Head", radius=hr, scale=(1.04, 0.98, 0.95), mat=mat_fur, parent=head_piv, location=(0, 0, 0.22))
    # Snout / beak / muzzle
    if cfg["species"] == "owl":
        make_cylinder("Beak", radius1=0.08, radius2=0.015, depth=0.16, mat=mat_acc, parent=head_piv, location=(0, -hr * 0.98, 0.16), rotation=(math.radians(-98), 0, 0))
    else:
        snout_s = (0.95, 1.15, 0.68) if cfg["species"] in ("dog", "fox") else (0.95, 0.72, 0.68)
        make_uv_sphere("Snout", radius=hr * 0.44, scale=snout_s, mat=mat_sec, parent=head_piv, location=(0, -hr * 0.85, 0.14))
        make_uv_sphere("NoseTip", radius=0.055 if cfg["species"] != "pig" else 0.085, scale=(1.2, 0.8, 0.85), mat=mat_nose, parent=head_piv, location=(0, -hr * 1.18 if cfg["species"] in ("dog", "fox") else -hr * 1.05, 0.17))

    # Eyes
    for side, sx in (("L", -0.13), ("R", 0.13)):
        make_uv_sphere(f"EyeW_{side}", radius=0.062, scale=(0.95, 0.55, 1.05), mat=mat_eye_w, parent=head_piv, location=(sx, -hr * 0.88, 0.27))
        make_uv_sphere(f"EyeK_{side}", radius=0.036, mat=mat_eye_k, parent=head_piv, location=(sx, -hr * 0.96, 0.27))
        if cfg.get("glasses"):
            make_torus(f"Glass_{side}", major_radius=0.088, minor_radius=0.012, mat=mat_gold, parent=head_piv, location=(sx, -hr * 0.97, 0.27), rotation=(math.radians(90), 0, 0))
    if cfg.get("glasses"):
        make_box("GlassBridge", size=(0.08, 0.015, 0.015), mat=mat_gold, parent=head_piv, location=(0, -hr * 0.97, 0.27))

    # Species-specific ears & tails
    sp = cfg["species"]
    if sp == "bear":
        for sx in (-0.25, 0.25):
            make_uv_sphere(f"Ear_{sx}", radius=0.11, scale=(1, 0.65, 1), mat=mat_fur, parent=head_piv, location=(sx, 0.04, 0.49))
            make_uv_sphere(f"EarIn_{sx}", radius=0.06, scale=(1, 0.4, 1), mat=mat_sec, parent=head_piv, location=(sx, -0.02, 0.49))
    elif sp == "dog":
        for sx, rot in ((-0.31, 0.35), (0.31, -0.35)):
            make_uv_sphere(f"FlopEar_{sx}", radius=0.11, scale=(0.55, 0.9, 1.65), mat=mat_sec, parent=head_piv, location=(sx, 0.02, 0.22), rotation=(0.1, rot, 0))
        make_uv_sphere("DogTail", radius=0.07, scale=(0.7, 1.8, 0.8), mat=mat_fur, parent=body_piv, location=(0, 0.38, -0.05), rotation=(0.6, 0, 0))
    elif sp == "owl":
        for sx, rot in ((-0.21, -0.35), (0.21, 0.35)):
            make_cylinder(f"Tuft_{sx}", radius1=0.09, radius2=0.02, depth=0.18, mat=mat_fur, parent=head_piv, location=(sx, 0.04, 0.52), rotation=(0, rot, 0))
        # Rounded tail feathers
        make_uv_sphere("OwlTail", radius=0.18, scale=(1.1, 0.9, 0.35), mat=mat_fur, parent=body_piv, location=(0, 0.36, -0.15), rotation=(-0.5, 0, 0))
    elif sp == "cat":
        for sx, rot in ((-0.20, -0.25), (0.20, 0.25)):
            make_cylinder(f"CatEar_{sx}", radius1=0.10, radius2=0.015, depth=0.22, mat=mat_fur, parent=head_piv, location=(sx, 0.0, 0.54), rotation=(0, rot, 0))
        make_cylinder("CatTail", radius1=0.055, radius2=0.04, depth=0.58, mat=mat_fur, parent=body_piv, location=(0, 0.36, 0.10), rotation=(math.radians(-42), 0, 0))
    elif sp == "rabbit":
        for sx, rot in ((-0.12, -0.12), (0.12, 0.15)):
            make_uv_sphere(f"RabEar_{sx}", radius=0.085, scale=(0.68, 0.55, 2.8), mat=mat_fur, parent=head_piv, location=(sx, 0.04, 0.66), rotation=(0.08, rot, 0))
            make_uv_sphere(f"RabEarIn_{sx}", radius=0.05, scale=(0.6, 0.3, 2.3), mat=mat_sec, parent=head_piv, location=(sx, -0.01, 0.66), rotation=(0.08, rot, 0))
        make_uv_sphere("RabTail", radius=0.12, mat=mat_sec, parent=body_piv, location=(0, 0.36, -0.12))
    elif sp == "fox":
        for sx, rot in ((-0.22, -0.28), (0.22, 0.28)):
            make_cylinder(f"FoxEar_{sx}", radius1=0.11, radius2=0.015, depth=0.25, mat=mat_fur, parent=head_piv, location=(sx, 0.0, 0.55), rotation=(0, rot, 0))
        make_uv_sphere("FoxTail", radius=0.16, scale=(0.8, 2.1, 0.9), mat=mat_fur, parent=body_piv, location=(0, 0.48, -0.02), rotation=(math.radians(24), 0, 0))
        make_uv_sphere("FoxTailTip", radius=0.11, scale=(0.75, 1.0, 0.8), mat=mat_sec, parent=body_piv, location=(0, 0.72, 0.09))
    elif sp == "pig":
        for sx, rot in ((-0.24, -0.5), (0.24, 0.5)):
            make_uv_sphere(f"PigEar_{sx}", radius=0.10, scale=(0.9, 0.4, 1.1), mat=mat_fur, parent=head_piv, location=(sx, 0.0, 0.45), rotation=(0.2, rot, 0))
        make_torus("PigTail", major_radius=0.06, minor_radius=0.02, mat=mat_fur, parent=body_piv, location=(0, 0.39, -0.08), rotation=(0, math.radians(90), 0))
    elif sp == "raccoon":
        for sx in (-0.23, 0.23):
            make_uv_sphere(f"RacEar_{sx}", radius=0.095, scale=(1, 0.55, 1.05), mat=mat_fur, parent=head_piv, location=(sx, 0.02, 0.49))
        # Eye mask
        make_box("RacMask", size=(0.48, 0.12, 0.14), mat=make_mat("RacMaskMat", (0.14, 0.14, 0.17), roughness=0.75), parent=head_piv, location=(0, -hr * 0.80, 0.27), bevel=0.04)
        make_uv_sphere("RacTail", radius=0.14, scale=(0.85, 2.0, 0.85), mat=mat_fur, parent=body_piv, location=(0, 0.46, -0.06), rotation=(0.25, 0, 0))

    # Signature hat / accessory
    hat = cfg.get("hat")
    if hat == "chef":
        make_cylinder("ChefBand", radius1=0.27, radius2=0.28, depth=0.16, mat=make_mat("ChefWhite", (0.97, 0.96, 0.92), roughness=0.75), parent=head_piv, location=(0, 0.0, 0.55))
        make_uv_sphere("ChefPuff", radius=0.28, scale=(1.1, 1.1, 0.72), mat=make_mat("ChefWhite", (0.97, 0.96, 0.92), roughness=0.75), parent=head_piv, location=(0, 0.0, 0.70))
    elif hat == "police":
        make_cylinder("PoliceCap", radius1=0.29, radius2=0.33, depth=0.14, mat=mat_cloth, parent=head_piv, location=(0, 0.0, 0.50))
        make_uv_sphere("PoliceBrim", radius=0.24, scale=(1.05, 0.85, 0.15), mat=make_mat("VisorBlk", (0.08, 0.10, 0.14), roughness=0.35), parent=head_piv, location=(0, -0.22, 0.44))
        make_uv_sphere("PoliceBadge", radius=0.045, scale=(1, 0.4, 1.2), mat=mat_gold, parent=head_piv, location=(0, -0.31, 0.51))
        make_uv_sphere("ChestBadge", radius=0.055, scale=(1, 0.35, 1.15), mat=mat_gold, parent=body_piv, location=(-0.15, -0.34, 0.22))
    elif hat == "tophat":
        make_cylinder("TopBrim", radius1=0.36, radius2=0.36, depth=0.04, mat=make_mat("TopBlk", (0.11, 0.10, 0.13), roughness=0.55), parent=head_piv, location=(0, 0.0, 0.48))
        make_cylinder("TopCrown", radius1=0.24, radius2=0.26, depth=0.36, mat=make_mat("TopBlk", (0.11, 0.10, 0.13), roughness=0.55), parent=head_piv, location=(0, 0.0, 0.67))
        make_torus("TopRibbon", major_radius=0.245, minor_radius=0.028, mat=mat_acc, parent=head_piv, location=(0, 0.0, 0.53))
    elif hat == "sunhat":
        make_cylinder("SunBrim", radius1=0.45, radius2=0.42, depth=0.04, mat=make_mat("Straw", (0.86, 0.72, 0.42), roughness=0.85), parent=head_piv, location=(0, 0.02, 0.49))
        make_uv_sphere("SunDome", radius=0.24, scale=(1.0, 1.0, 0.68), mat=make_mat("Straw", (0.86, 0.72, 0.42), roughness=0.85), parent=head_piv, location=(0, 0.02, 0.56))
        make_torus("SunRib", major_radius=0.24, minor_radius=0.026, mat=mat_acc, parent=head_piv, location=(0, 0.02, 0.53))
    elif hat == "mailcap":
        make_cylinder("MailCap", radius1=0.26, radius2=0.28, depth=0.14, mat=mat_cloth, parent=head_piv, location=(0, 0.04, 0.49))
        make_uv_sphere("MailBrim", radius=0.21, scale=(1.0, 0.75, 0.16), mat=mat_acc, parent=head_piv, location=(0, -0.20, 0.44))
        # Satchel
        make_box("MailBag", size=(0.28, 0.16, 0.24), mat=make_mat("Leather", (0.48, 0.29, 0.16), roughness=0.72), parent=body_piv, location=(0.35, -0.05, -0.06), bevel=0.03)
    elif hat == "fedora":
        make_cylinder("FedBrim", radius1=0.40, radius2=0.36, depth=0.035, mat=make_mat("FedDark", (0.14, 0.16, 0.20), roughness=0.72), parent=head_piv, location=(0, 0.0, 0.49))
        make_cylinder("FedCrown", radius1=0.24, radius2=0.21, depth=0.22, mat=make_mat("FedDark", (0.14, 0.16, 0.20), roughness=0.72), parent=head_piv, location=(0, 0.0, 0.60))
        make_torus("FedBand", major_radius=0.24, minor_radius=0.024, mat=mat_acc, parent=head_piv, location=(0, 0.0, 0.52))
    elif hat == "bowtie":
        make_box("BowL", size=(0.10, 0.04, 0.07), mat=mat_acc, parent=body_piv, location=(-0.06, -0.34, 0.34), bevel=0.01)
        make_box("BowR", size=(0.10, 0.04, 0.07), mat=mat_acc, parent=body_piv, location=(0.06, -0.34, 0.34), bevel=0.01)
        make_uv_sphere("BowC", radius=0.03, mat=mat_acc, parent=body_piv, location=(0, -0.35, 0.34))

    if cfg.get("apron"):
        make_box("ApronBib", size=(0.42, 0.08, 0.46), mat=cfg["apron_color_mat"] if "apron_color_mat" in cfg else make_mat(f"{cfg['id']}_apron", cfg["apron"], roughness=0.78), parent=body_piv, location=(0, -0.31 * bd, 0.04), bevel=0.02)

    root.scale = (scale, scale, scale)
    add_npc_idle_walk(body_piv, head_piv, arm_l, arm_r, leg_l, leg_r, base_z=base_z)
    export_glb(os.path.join(OUT_DIR, f"npc_{cfg['id']}.glb"))


NPCS = [
    {
        "id": "baker_bear", "species": "bear", "scale": 1.16,
        "fur": (0.50, 0.30, 0.16), "secondary": (0.78, 0.62, 0.44),
        "outfit": (0.94, 0.90, 0.84), "accent": (0.68, 0.24, 0.18),
        "body_scale": (1.18, 1.05, 1.08), "hat": "chef",
        "apron": (0.96, 0.94, 0.90),
    },
    {
        "id": "officer_dog", "species": "dog", "scale": 1.08,
        "fur": (0.76, 0.56, 0.28), "secondary": (0.92, 0.82, 0.64),
        "outfit": (0.14, 0.22, 0.38), "accent": (0.12, 0.14, 0.18),
        "hat": "police",
    },
    {
        "id": "curator_owl", "species": "owl", "scale": 1.02,
        "fur": (0.42, 0.32, 0.24), "secondary": (0.88, 0.82, 0.72),
        "outfit": (0.46, 0.16, 0.20), "accent": (0.86, 0.62, 0.18),
        "glasses": True, "hat": "bowtie",
    },
    {
        "id": "barista_cat", "species": "cat", "scale": 0.96,
        "fur": (0.20, 0.21, 0.26), "secondary": (0.94, 0.92, 0.90),
        "outfit": (0.22, 0.38, 0.28), "accent": (0.38, 0.22, 0.14),
        "apron": (0.18, 0.44, 0.30),
    },
    {
        "id": "postman_rabbit", "species": "rabbit", "scale": 0.98,
        "fur": (0.92, 0.87, 0.80), "secondary": (0.94, 0.72, 0.72),
        "outfit": (0.22, 0.40, 0.66), "accent": (0.82, 0.26, 0.20),
        "hat": "mailcap",
    },
    {
        "id": "florist_fox", "species": "fox", "scale": 0.99,
        "fur": (0.84, 0.38, 0.14), "secondary": (0.96, 0.92, 0.86),
        "outfit": (0.26, 0.56, 0.50), "accent": (0.90, 0.60, 0.20),
        "hat": "sunhat", "apron": (0.24, 0.60, 0.48),
    },
    {
        "id": "mayor_pig", "species": "pig", "scale": 1.12,
        "fur": (0.95, 0.68, 0.72), "secondary": (0.98, 0.78, 0.82),
        "outfit": (0.20, 0.22, 0.30), "accent": (0.78, 0.18, 0.22),
        "nose": (0.88, 0.50, 0.56), "body_scale": (1.22, 1.10, 1.02),
        "glasses": True, "hat": "tophat",
    },
    {
        "id": "night_raccoon", "species": "raccoon", "scale": 1.02,
        "fur": (0.46, 0.48, 0.52), "secondary": (0.84, 0.84, 0.86),
        "outfit": (0.18, 0.20, 0.26), "accent": (0.84, 0.62, 0.24),
        "hat": "fedora",
    },
]

if __name__ == "__main__":
    build_duck_detective()
    for npc in NPCS:
        build_animal_npc(npc)
    print("ALL CHARACTERS GENERATED!")
