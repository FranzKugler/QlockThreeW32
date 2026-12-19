"""Word clock - port of body.scad to build123d.

`body()`, `grid()` and `lid()` are the printed parts; running this module
writes every one of them to step/ as a STEP file, the body once per letter
panel panels.scad offers.

The parameters, the variable names and the order of the operations follow the
original OpenSCAD/BOSL2 source so the two can be compared side by side:

* BOSL2 `anchor=` becomes an `Align` tuple (see the anchor constants below),
  BOSL2 anchors the object so the named side sits in the origin, which is
  `Align.MIN` for BOTTOM/FRONT/LEFT and `Align.MAX` for TOP/BACK/RIGHT.
* `cuboid(..., chamfer=c, except=TOP)` becomes an explicit edge selection -
  every edge but the four of the top face, i.e. the vertical ones plus the
  ones of the bottom face - passed to `chamfer()` in a single call, which is
  what gives the flat corner facet BOSL2 produces where three chamfers meet.
* A negative BOSL2 chamfer or rounding flares the shape outward instead of
  cutting it back; `chamfered_box()` and `cyl()` do that by adding a loft, a
  cone or a torus-trimmed ring.
* `text(..., halign="center", valign="baseline")` becomes
  `text_align=(TextAlign.CENTER, TextAlign.BOTTOM)`, which places the glyph
  on its baseline and centres it on its advance width just like OpenSCAD.
  OpenSCAD's `size` is not the em though - it sizes the face at 100 dpi
  against 72 pt/inch - so it has to be scaled by OPENSCAD_TEXT_SIZE below or
  the letters come out 28% too small.
* `$fn` has no meaning here - holes and roundings are exact B-rep geometry
  instead of OpenSCAD's inscribed polygons, so holes come out a few
  hundredths of a millimetre wider than in the .scad version. For the same
  reason `m3_flat_head_hole()` uses the nominal M3 clearance diameters rather
  than the slightly oversized ones BOSL2 builds its polygons from.
"""

from __future__ import annotations

import math
import re
import sys
import time
from functools import lru_cache
from pathlib import Path

from build123d import *

# ----------------------------------------------------------------- parameters

size_x = 250                # separate adjustable x and y sizes ...
size_y = 250                # ... in case the acrylic glas is not exact to size
pcb_size = 240              # size of the PCB
wall = 14                   # the wall thickness of the frame
diffusor_thickness = 0.4    # thickness of the first diffusor layer
mask_thickness = 3          # thickness of mask (white PETG)
led_to_diffusor = 15

ldx = 1000 / 60             # LED distance in x
ldy = ldx * 11 / 10         # calculated for a square panel
lettersize = ldy * 4 / 9    # calculated letter size (height) - rel. to cell
grid_thickness = 1.2
grid_floor_height = 1.2
chamfer_size = 3            # `chamfer` in body.scad, renamed: chamfer() is an operation
tol = 0.5                   # Tolerance

# calculated values
pcb_to_diffusor = math.ceil(led_to_diffusor + 1.7)
grid_height = pcb_to_diffusor - 1 - tol      # at least 1mm mask before grove
lid_thickness = chamfer_size                 # the edge of the chamfer sits on the body
overall_height = math.ceil(diffusor_thickness + pcb_to_diffusor + 1.6 + 11)
body_height = overall_height - lid_thickness - diffusor_thickness

font = "Arial"
font_style = FontStyle.BOLD   # "Arial:style=Bold" - OpenSCAD's font string has no build123d equivalent

# OpenSCAD renders a face at 100 dpi with 72 pt/inch, so its text size is
# 72/100 of the em that build123d's font_size sets. Scaling by this makes a
# capital letter come out `lettersize` tall, which is what body.scad gets.
OPENSCAD_TEXT_SIZE = 100 / 72

# BOSL2 anchors as Align tuples
CENTER = (Align.CENTER, Align.CENTER, Align.CENTER)
BOTTOM = (Align.CENTER, Align.CENTER, Align.MIN)
TOP = (Align.CENTER, Align.CENTER, Align.MAX)
FRONT = (Align.CENTER, Align.MIN, Align.CENTER)
FRONT_BOTTOM = (Align.CENTER, Align.MIN, Align.MIN)
BACK_BOTTOM = (Align.CENTER, Align.MAX, Align.MIN)


# --------------------------------------------------------------- letter panel

def load_panels(path: Path | str | None = None) -> dict[str, list[list[str]]]:
    """The letter panels out of panels.scad, keyed by language code.

    Read from the .scad rather than copied, for the same reason the letters
    are not written out in body.scad: a second copy is a copy that is not
    checked.
    """
    if path is None:
        path = Path(__file__).with_name("panels.scad")
    src = Path(path).read_text(encoding="utf-8")
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)     # strip comments
    src = re.sub(r"//.*", "", src)

    tables = {
        name: [re.findall(r'"([^"]*)"', row)
               for row in re.findall(r"\[([^\[\]]*)\]", rows)]
        for name, rows in re.findall(r"(panel_\w+)\s*=\s*\[(.*?)\]\s*;", src, re.S)
    }
    listing = re.search(r"\bpanels\s*=\s*\[(.*?)\]\s*;", src, re.S).group(1)
    return {
        code: tables[name]
        for code, name in re.findall(r'\[\s*"([^"]+)"\s*,\s*(panel_\w+)\s*\]', listing)
    }


def panel(code: str) -> list[list[str]]:
    """The letters of one language, e.g. panel("de-DE")."""
    return load_panels()[code]


# The panel to cut, by the code the firmware uses.
display = panel("de-BA")  # de-BA


# -------------------------------------------------------- BOSL2 shape helpers

def aligned(part: Part, align) -> Part:
    """Move a part so the given Align tuple holds for its bounding box."""
    box = part.bounding_box()
    offset = [
        -{Align.MIN: lo, Align.CENTER: mid, Align.MAX: hi}[a]
        for a, lo, mid, hi in zip(align, box.min, box.center(), box.max)
    ]
    return Pos(*offset) * part


def chamfered_box(length: float, width: float, height: float, size: float,
                  edges: str = "except_top", align=BOTTOM) -> Part:
    """cuboid([l, w, h], chamfer=size, ...), with `edges` naming the edge set:

    "except_top"    - BOSL2 except=TOP:    the vertical and the bottom edges
    "except_bottom" - BOSL2 except=BOTTOM: the vertical and the top edges
    "bottom", "top" - BOSL2 edges=BOTTOM/TOP: only that face's four edges

    One `chamfer()` call for the whole set, so three chamfers meeting in a
    corner blend into the flat facet BOSL2 makes. A negative size flares the
    box outward instead of cutting it back.
    """
    box = Box(length, width, height, align=align)
    bounds = box.bounding_box()

    if size < 0:
        if edges not in ("bottom", "top"):
            raise ValueError("a negative chamfer needs edges='bottom' or 'top'")
        flare, sign = -size, 1 if edges == "bottom" else -1
        z = bounds.min.Z if edges == "bottom" else bounds.max.Z
        centre = bounds.center()
        return box + loft([
            Pos(centre.X, centre.Y, z) * Rectangle(length + 2 * flare, width + 2 * flare),
            Pos(centre.X, centre.Y, z + sign * flare) * Rectangle(length, width),
        ], ruled=True)

    faces = box.faces().sort_by(Axis.Z)
    selection = {
        "except_top": box.edges().filter_by(Axis.Z) + faces[0].edges(),
        "except_bottom": box.edges().filter_by(Axis.Z) + faces[-1].edges(),
        "bottom": faces[0].edges(),
        "top": faces[-1].edges(),
    }[edges]
    return chamfer(selection, size)


def rounded_box(length: float, width: float, height: float, radius: float,
                except_: str = "bottom", align=BOTTOM) -> Part:
    """cuboid([l, w, h], rounding=radius, except=BOTTOM|TOP)."""
    box = Box(length, width, height, align=align)
    keep = box.faces().sort_by(Axis.Z)[-1 if except_ == "bottom" else 0]
    return fillet(box.edges().filter_by(Axis.Z) + keep.edges(), radius)


def rounded_box_z(length: float, width: float, height: float, radius: float,
                  align=BOTTOM) -> Part:
    """cuboid([l, w, h], rounding=radius, edges="Z") - only the vertical edges."""
    if 2 * radius >= min(length, width):
        # the roundings meet in the middle: a stadium, which RectangleRounded
        # rejects, and SlotOverall aligns before it rotates - so align here
        profile = SlotOverall(max(length, width), min(length, width),
                              rotation=0 if length >= width else 90)
    else:
        profile = RectangleRounded(length, width, radius)
    return aligned(extrude(profile, height), align)


def cyl(radius: float, height: float, chamfer1: float = 0.0, chamfer2: float = 0.0,
        rounding1: float = 0.0, rounding2: float = 0.0, align=BOTTOM) -> Part:
    """BOSL2 cyl(): ...1 works on the bottom end, ...2 on the top end.

    A negative value flares the end outward - a cone for a chamfer, a ring
    filleting the cylinder into its base plane for a rounding.
    """
    part = Cylinder(radius, height, align=align)
    bounds = part.bounding_box()
    rims = part.edges().filter_by(GeomType.CIRCLE).sort_by(Axis.Z)

    if chamfer1 > 0:
        part = chamfer(rims[0], chamfer1)
    if chamfer2 > 0:
        part = chamfer(part.edges().filter_by(GeomType.CIRCLE).sort_by(Axis.Z)[-1], chamfer2)
    if rounding1 > 0:
        part = fillet(part.edges().filter_by(GeomType.CIRCLE).sort_by(Axis.Z)[0], rounding1)
    if rounding2 > 0:
        part = fillet(part.edges().filter_by(GeomType.CIRCLE).sort_by(Axis.Z)[-1], rounding2)

    for value, z, sign in ((chamfer1, bounds.min.Z, 1), (chamfer2, bounds.max.Z, -1)):
        if value < 0:
            cone = Cone(radius - value, radius, -value,
                        align=BOTTOM if sign > 0 else TOP)
            part += Pos(0, 0, z) * cone
    for value, z, sign in ((rounding1, bounds.min.Z, 1), (rounding2, bounds.max.Z, -1)):
        if value < 0:
            fillet_radius = -value
            ring = (Cylinder(radius + fillet_radius, fillet_radius, align=BOTTOM)
                    - Cylinder(radius, fillet_radius, align=BOTTOM)
                    - Pos(0, 0, fillet_radius) * Torus(radius + fillet_radius, fillet_radius))
            part += Pos(0, 0, z) * (ring if sign > 0 else Rot(180, 0, 0) * ring)
    return part


def wedge(width: float, thickness: float, height: float) -> Part:
    """BOSL2 wedge([width, thickness, height], spin=180, anchor=BACK+BOTTOM):
    a ramp, `width` wide and centred on X, tapering from a knife edge at
    Y=0 up to full `height` at Y=thickness. Only the one placement this file
    uses, not the general BOSL2 primitive (which anchors and spins a wedge
    that starts out centred on the origin).
    """
    plane = Plane(origin=(0, 0, 0), x_dir=(0, 1, 0), z_dir=(1, 0, 0))
    profile = plane * Polygon((0, 0), (thickness, 0), (thickness, height), align=None)
    return extrude(profile, amount=width / 2, both=True)


def m3_flat_head_hole(length: float) -> Part:
    """BOSL2 screw_hole("M3", length, head="flat").

    An ISO M3 clearance hole, 3 + 0.4 normal fit, with the 90 degree
    countersink its 6.3 sharp head diameter needs, widened by the same 0.4.
    The head opening sits at z=0 and the shaft runs up to z=length.
    """
    shaft_radius = (3 + 0.4) / 2
    head_radius = (6.3 + 0.4) / 2
    return (Cylinder(shaft_radius, length, align=BOTTOM)
            # the 90 degree cone is as deep as it is wide
            + Cone(head_radius, shaft_radius, head_radius - shaft_radius, align=BOTTOM)
            + Pos(0, 0, -0.01) * Cylinder(head_radius, 0.01, align=BOTTOM))


# ----------------------------------------------------------------------- grid

@lru_cache(maxsize=None)
def grid(gt: float, h: float, ltol: float = 0.0) -> Part:
    """The separation grid between PCB and mask.

    `gt` is the fin thickness, `h` the fin height; grown by `ltol` the same
    part serves as the cutter that mills its grooves into the body. Cached -
    body() asks for the same cutter once per letter panel, and nothing in
    build123d modifies a part in place.
    """
    cham = grid_thickness / 3
    parts: list[Part] = []

    # grid-fins running up-down
    fin_ud_outer = chamfered_box(gt, 12 * ldy + grid_thickness, h, cham, edges="except_bottom")
    fin_ud_inner = chamfered_box(gt, size_y - 2 * wall + 6 + 2 * ltol, h, cham,
                                 edges="except_bottom")
    for x in range(14):
        fin = fin_ud_outer if x in (0, 13) else fin_ud_inner
        parts.append(Pos((6.5 - x) * ldx, 0, 0) * fin)

    # grid-fins running left-right
    fin_lr_outer = chamfered_box(13 * ldx + grid_thickness, gt, h, cham, edges="except_bottom")
    fin_lr_inner = chamfered_box(size_x - 2 * wall + 6 + 2 * ltol, gt, h, cham,
                                 edges="except_bottom")
    for y in range(13):
        fin = fin_lr_outer if y in (0, 12) else fin_lr_inner
        parts.append(Pos(0, (6 - y) * ldy, 0) * fin)

    # base plate sitting directly on PCB
    parts.append(Box(13 * ldx, 12 * ldy, grid_floor_height, align=BOTTOM))

    # filled cells to hold the M3 inserts
    for x in (-6 * ldx, 6 * ldx):
        for y in (-3.5 * ldy, 3.5 * ldy):
            parts.append(Pos(x, y, 0) * Box(ldx, ldy, 7, align=BOTTOM))

    dz = 1.0   # blinds sit 1mm above the mask
    di = 1.0   # how far the funnel reaches into the cell
    blind_z = pcb_to_diffusor - mask_thickness - 3 - dz
    # a cell wall that funnels out towards the mask
    funnel = Pos(0, 0, 3.001) * chamfered_box(
        ldx, ldy, 4, grid_thickness / 2 + di, edges="top", align=TOP)
    blind = Box(ldx, ldy, 3, align=BOTTOM) - funnel
    # blinds for letters
    for x in range(11):
        for y in range(10):
            parts.append(Pos((5 - x) * ldx, (4.5 - y) * ldy, blind_z) * blind)
    # blinds for corner leds
    for x in (-6 * ldx, 6 * ldx):
        for y in (-5.5 * ldy, 5.5 * ldy):
            parts.append(Pos(x, y, blind_z) * blind)

    result = parts[0] + parts[1:]

    cutters: list[Part] = []
    # cutout for letter LEDs with capacitors
    for x in range(11):
        for y in range(10):
            cutters.append(Pos((5 - x) * ldx, (4.5 - y) * ldy, -1)
                           * Box(7, 7, grid_floor_height + 2, align=BOTTOM))
            cutters.append(Pos((5 - x) * ldx + 5, (4.5 - y) * ldy, -1)
                           * Box(2, 3.4, 2.6, align=BOTTOM))
    # cutout for corner LEDs with capacitors
    for x in (0, 1):
        for y in (0, 1):
            cutters.append(Pos(6 * ldx * (2 * x - 1), 5.5 * ldy * (2 * y - 1), -1)
                           * Box(6.5, 6.5, grid_floor_height + 2, align=BOTTOM))
            cutters.append(Pos(6 * ldx * (2 * x - 1) + 5, 5.5 * ldy * (2 * y - 1), -1)
                           * Box(1.6, 3, 2.6, align=BOTTOM))
    # cutouts for light sensor, line driver and capacitor
    for x, y in ((0, 5.5 * ldy), (4 * ldx, -5.5 * ldy), (5 * ldx, -5.5 * ldy)):
        cutters.append(Pos(x, y, -1) * Box(ldx - grid_thickness, ldy - grid_thickness,
                                           grid_floor_height + 2, align=BOTTOM))
    # cutout for USB connector - centred, this one reaches through the floor
    cutters.append(Pos(0, -6.5 * ldy, -1)
                   * Box(3 * ldx - grid_thickness, 3 * ldy - grid_thickness, 40))
    # holes for M3 inserts
    for x in (-6 * ldx - 3, 6 * ldx + 3):
        for y in (-3.5 * ldy, 3.5 * ldy):
            cutters.append(Pos(x, y, -1) * Cylinder(2, 6, align=BOTTOM))

    return result - cutters


# ----------------------------------------------------------------------- body

def _letters(letters: list[list[str]]) -> Part:
    """The letters of one panel, extruded into a cutter for the mask.

    They start at z=0, not at the bottom of the mask - the diffusor layer
    below stays closed.
    """
    font_size = lettersize * OPENSCAD_TEXT_SIZE

    # we're adjusted to baseline, so calculate offset that the baseline is in
    # the middle of the cell (textmetrics("A", lettersize).size[1] / 2)
    dy = Text("A", font_size, font=font, font_style=font_style,
              text_align=(TextAlign.CENTER, TextAlign.BOTTOM)).bounding_box().size.Y / 2

    faces = []
    for x in range(11):
        for y in range(10):
            glyph = Text(letters[y][x], font_size, font=font, font_style=font_style,
                         text_align=(TextAlign.CENTER, TextAlign.BOTTOM))
            # now place the correct letter at its place
            placed = Pos((5 - x) * ldx, (4.5 - y) * ldy - dy) * mirror(glyph, Plane.YZ)
            faces.extend(placed.faces())

    return extrude(faces, amount=mask_thickness + 2)


def body(letters: list[list[str]] | None = None) -> Part:
    """The white main body: mask plate with the letters plus the frame.

    `letters` is a panel as `panel()` returns it, the module level `display`
    by default.
    """
    # masking plate
    mask = Pos(0, 0, -diffusor_thickness) * chamfered_box(
        size_x, size_y, mask_thickness + diffusor_thickness + chamfer_size, chamfer_size)
    # everything above the mask is frame, cut it off (+2 only to avoid
    # coincident side faces, the plate is never wider than size_x)
    mask -= Pos(0, 0, mask_thickness) * Box(size_x + 2, size_y + 2, chamfer_size + 1, align=BOTTOM)

    holes: list[Part] = [_letters(display if letters is None else letters)]
    # corners
    for x in (0, 1):
        for y in (0, 1):
            holes.append(Pos(6 * ldx * (2 * x - 1), 5.5 * ldy * (2 * y - 1), 0)
                         * Cylinder(2, mask_thickness + 2, align=BOTTOM))
    # light sensor
    holes.append(Pos(0, 5.5 * ldy, -diffusor_thickness + 0.4) * Cylinder(5, 5, align=BOTTOM))
    mask -= holes

    # frame
    frame = Pos(0, 0, -diffusor_thickness) * chamfered_box(
        size_x, size_y, body_height + diffusor_thickness + lid_thickness, chamfer_size)
    frame -= [
        # the lid sits on top, cut the frame off at body_height
        Pos(0, 0, body_height) * Box(size_x + 1, size_y + 1, lid_thickness + 1, align=BOTTOM),
        # hollow it out
        Pos(0, 0, -1) * Box(size_x - 2 * wall, size_y - 2 * wall, body_height + 2, align=BOTTOM),
        # PCB sitting at height 15mm, 3mm mask thickness, 2mm LED height
        Pos(0, 0, pcb_to_diffusor) * rounded_box(pcb_size + 1, pcb_size + 1, 30, 4),
    ]

    result = mask + frame

    cutters: list[Part] = [
        # make cutouts for the grid
        Pos(0, 0, pcb_to_diffusor) * Rot(180, 0, 180)
        * grid(grid_thickness + 2 * tol, grid_height + tol, tol),
    ]
    # holes for M3 inserts
    for x in (120 - 4, -120 + 4):
        for y in (120 - 4, -120 + 4):
            cutters.append(Pos(x, y, 3) * Cylinder(2, 20, align=BOTTOM))

    # cutout for USB cable
    usb = Box(16, 30, 30, align=BACK_BOTTOM)
    cutters.append(Pos(0, -size_y / 2 + 24, pcb_to_diffusor)
                   * fillet(usb.edges().filter_by(Axis.Y), 2))
    usb = Box(16, 30, 30, align=FRONT_BOTTOM)
    cutters.append(Pos(0, (-pcb_size - 1) / 2, mask_thickness) * fillet(usb.edges(), 2))

    return result - cutters


# ------------------------------------------------------------------------ lid

def lid() -> Part:
    """The back plate: PCB standoffs, reset buttons and the keyhole mount."""
    # parameters for mounting keyhole
    head_dia = 10               # for a screw head of max 10mm
    shaft_dia = 5               # diameter of shaft
    wall_thickness = 2
    screw_y = size_y / 2 - 30   # y position of inserted screw

    # backplate
    plate = chamfered_box(size_x, size_y, lid_thickness + chamfer_size, chamfer_size)
    plate -= Pos(0, 0, lid_thickness) * Box(size_x + 1, size_y + 1,
                                            lid_thickness + chamfer_size, align=BOTTOM)

    parts: list[Part] = [
        # inner body
        rounded_box_z(pcb_size + 1 - 2 * tol, pcb_size + 1 - 2 * tol, 10, 4),
    ]
    # standoffs for PCB, 0.2 mm gap
    standoff = overall_height - pcb_to_diffusor - diffusor_thickness - chamfer_size - 1.6 - 0.2
    for x in (-120 + 4, 120 - 4):
        for y in (-120 + 4, 120 - 4):
            parts.append(Pos(x, y, chamfer_size) * Cylinder(4, standoff, align=BOTTOM))

    result = plate + parts

    cutters: list[Part] = []
    # mounting screw holes
    for x in (-120 + 4, 120 - 4):
        for y in (-120 + 4, 120 - 4):
            # the countersunk screw
            cutters.append(Pos(x, y, 0) * m3_flat_head_hole(10))
            # and a bit wider hole to make mounting easier
            cutters.append(Pos(x, y, 0) * Cylinder(2, 12, align=BOTTOM))

    # make room for the screws holding the grid
    for x in (-6 * ldx - 3, 6 * ldx + 3):
        for y in (-3.5 * ldy, 3.5 * ldy):
            cutters.append(Pos(x, y, 3) * Cylinder(4, 20, align=BOTTOM))

    # make room for the esp32
    esp32 = Box(20, 33, 20, align=BACK_BOTTOM)
    cutters.append(Pos(0, -size_y / 2 + 55, 4) * fillet(esp32.edges(), 2))
    # and the antenna
    antenna = Box(30, 90, 20, align=FRONT_BOTTOM)
    cutters.append(Pos(0, -size_y / 2 + 55 - 2, 8) * fillet(antenna.edges(), 2))
    # and the usb cable
    usb = Box(16, 30, 20, align=BACK_BOTTOM)
    cutters.append(Pos(0, -size_y / 2 + 24, -5) * fillet(usb.edges(), 2))

    # cutout for reset buttons
    for x in (-11.8 / 2, 11.8 / 2):
        at = Pos(x, -240 / 2 + 25.6, -0.001)
        cutters.append(at * cyl(3.5, 10, chamfer1=-0.4))
        cutters.append(at * chamfered_box(5, 10, 10, -0.4, edges="bottom", align=FRONT_BOTTOM))

    # pocket for key-hole mounting
    cutters.append(Pos(0, screw_y - head_dia / 2, -1)
                   * rounded_box_z(head_dia, 2.5 * head_dia, 10 + 1 - wall_thickness,
                                   head_dia / 2, align=BACK_BOTTOM))

    result -= cutters

    # reset buttons - a disc on a springy tongue, sitting in the cutouts above
    added: list[Part] = []
    pin_height = body_height + lid_thickness - pcb_to_diffusor - 3.4 - 2
    for x in (-11.8 / 2, 11.8 / 2):
        at = Pos(x, -240 / 2 + 25.6, 0)
        # cylinder pressing on button
        added.append(at * Pos(0, 0, 2) * cyl(1.2, pin_height, rounding1=-0.7, rounding2=0.4))
        # small fingers holding the cylinder
        added.append(at * chamfered_box(3, 12, 2, 0.4, edges="bottom", align=FRONT_BOTTOM))
        # thickened where the finger is rooted, tapering to nothing at the tip
        added.append(at * Pos(0, 0, 2) * wedge(3, 12, 2))
        added.append(at * cyl(2.5, 2, chamfer1=0.4))

    # rest of keyhole
    keyhole = Box(head_dia + 1, 2.5 * head_dia, wall_thickness, align=BACK_BOTTOM)
    keyhole -= [
        Pos(0, -2 * head_dia, -1) * Cylinder(head_dia / 2, 2 + wall_thickness, align=BOTTOM),
        Pos(0, -head_dia / 2 + shaft_dia / 2, -1)
        * rounded_box_z(shaft_dia, 2 * head_dia, 4, shaft_dia / 2, align=BACK_BOTTOM),
    ]
    added.append(Pos(0, screw_y - head_dia / 2, 0) * keyhole)

    return result + added


def stand() -> Part:
    """A stand to prop the clock up - work in progress, not yet printed.

    Mirrors body.scad's stand(), which is likewise defined but not called
    from its build (the commented-out `//stand();` at the bottom); not in
    `panels_to_print()`/`build_all()` below for the same reason.
    """
    width = 160
    depth = 80
    height = 20
    wall = 5
    tol = 0.2

    # baseplate, and the holder standing on it, chamfered like the body/lid
    result = (
        chamfered_box(width, depth, wall, chamfer_size, edges="except_bottom")
        + chamfered_box(width, overall_height + 2 * wall + 2 * tol, height,
                        chamfer_size, edges="except_bottom")
    )

    # the slot the clock's body slides down into, `wall` thick on both sides
    slot = Box(width + 3 * chamfer_size, overall_height + 2 * tol,
               height + chamfer_size, align=BOTTOM)
    slot = chamfer(slot.edges(), chamfer_size - 1)
    # a handle/cable slot through the front, rounded all round
    handle = Box(11.5, depth / 2 + 4, height + 8, align=FRONT_BOTTOM)
    handle = fillet(handle.edges(), 2)
    result -= [Pos(0, 0, wall) * slot, Pos(0, 0, -4) * handle]

    # a pair of feet at the back, flattened to sit flush and against the
    # clock's own back panel, split by the same width as the handle slot
    foot = Rot(0, 90, 0) * cyl(12, 15.5, chamfer1=1, chamfer2=1, align=CENTER)
    foot -= [
        Pos(0, 0, -wall) * Box(30, 30, 30, align=TOP),
        Pos(0, wall, 0) * Box(30, 30, 30, align=FRONT),
        Box(11.5, 30, 30, align=CENTER),
    ]
    result += Pos(0, overall_height / 2 + tol, wall) * foot

    return result


# ------------------------------------------------------------------ assembly

def board() -> Compound:
    """The PCB with its LEDs - exported from KiCad, not built by this module.

    body.scad's assembly() module imports it from stl/board.stl; the
    build123d side reads the STEP export from the same directory build_all()
    writes the printed parts into instead, since a mesh has no exact edges
    to check anything against and build123d reads STEP natively.
    """
    return import_step(Path(__file__).with_name("step") / "board.step")


def assembly() -> list[Shape]:
    """The whole clock stacked and coloured for a look, not for a print -
    body.scad's assembly() module, ported part for part. For `show_assembly()`
    below; `build_all()` is still what exports for printing.
    """
    parts = [
        body(),
        Pos(0, 0, pcb_to_diffusor) * Rot(180, 0, 180)
        * grid(grid_thickness, grid_height),
        Pos(0, 0, pcb_to_diffusor + 1.6) * Rot(180, 0, 180) * board(),
        Pos(0, 0, body_height + lid_thickness) * Rot(180, 0, 180) * lid(),
    ]
    for part, label, color in zip(
        parts, ("body", "grid", "board", "lid"),
        ("white", "black", "lime", "lightblue"),
    ):
        part.label, part.color = label, Color(color)
    return parts


def show_assembly() -> None:
    """Render the assembly in the OCP CAD Viewer instead of exporting it."""
    from ocp_vscode import show

    show(*assembly())


# ---------------------------------------------------------------------- build

def panels_to_print() -> list[tuple[str, list[str], list[list[str]]]]:
    """One entry per distinct panel: (name, the codes sharing it, the letters).

    Several language codes render the same letters - Schwaebisch, Bayrisch and
    Saechsisch are all cut as Deutsch - and those are one and the same part.
    """
    groups: dict[tuple, list[str]] = {}
    for code, letters in load_panels().items():
        groups.setdefault(tuple(map(tuple, letters)), []).append(code)
    return [(codes[0], codes, [list(row) for row in key]) for key, codes in groups.items()]


def build_all(directory: Path | str | None = None) -> None:
    """Write every printed part to `directory` as a STEP file."""
    out = Path(directory) if directory else Path(__file__).with_name("step")
    out.mkdir(parents=True, exist_ok=True)

    jobs: list[tuple[str, callable, str]] = [
        (f"body-{name}", lambda letters=letters: body(letters),
         "" if len(codes) == 1 else "also " + ", ".join(codes[1:]))
        for name, codes, letters in panels_to_print()
    ]
    jobs.append(("lid", lid, ""))
    jobs.append(("grid", lambda: grid(grid_thickness, grid_height), ""))

    for name, make, note in jobs:
        started = time.monotonic()
        part = make()
        path = out / f"{name}.step"
        export_step(part, str(path))
        print(f"{path.name:<16} {part.volume:10.1f} mm^3  "
              f"{time.monotonic() - started:5.1f}s  {note}")

    print(f"\n{len(jobs)} STEP files in {out}")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "show":
        show_assembly()
    else:
        build_all()
