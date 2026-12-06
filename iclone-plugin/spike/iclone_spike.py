"""
World Builder for iClone 8.2 - feasibility spike.

Run this once inside iClone (see README.md). It does two things:
  1. Checks what iClone's Python allows and writes a report.
  2. Builds a small test terrain as an OBJ file and tries to import it.

Everything is wrapped so one failure never stops the rest. The report is
saved to  Documents/WorldBuilderSpike/report.txt
"""
import math
import os
import random
import sys
import traceback

OUT_DIR = os.path.join(os.path.expanduser("~"), "Documents", "WorldBuilderSpike")
os.makedirs(OUT_DIR, exist_ok=True)
REPORT = os.path.join(OUT_DIR, "report.txt")
_lines = []


def log(text=""):
    print(text)
    _lines.append(str(text))


def save_report():
    with open(REPORT, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines))


def section(title):
    log("")
    log("=== " + title + " ===")


def attempt(label, fn):
    try:
        result = fn()
        log("[OK]   %s %s" % (label, "" if result is None else "-> %s" % (result,)))
        return result
    except Exception as exc:  # noqa: BLE001
        log("[FAIL] %s -> %s" % (label, exc))
        log(traceback.format_exc(limit=2))
        return None


# --------------------------------------------------------------------------
# Part 1: what does iClone allow?
# --------------------------------------------------------------------------
def check_environment():
    section("Python")
    log("Python version: " + sys.version.replace("\n", " "))

    import RLPy  # noqa: F401  (only exists inside iClone)

    section("RLPy API (searching for things we need)")
    names = dir(RLPy)
    log("RLPy has %d names in total" % len(names))
    wanted = ("mouse", "event", "pick", "ray", "viewport", "camera", "import",
              "obj", "fbx", "prop", "mesh", "terrain", "particle", "water",
              "ui", "dock", "menu", "timer", "callback")
    for key in wanted:
        hits = sorted(n for n in names if key in n.lower())
        log("%-10s %s" % (key, ", ".join(hits) if hits else "(none)"))

    section("RLPy.RFileIO (import functions)")
    if hasattr(RLPy, "RFileIO"):
        log(", ".join(n for n in dir(RLPy.RFileIO) if not n.startswith("_")))
    else:
        log("RFileIO not found")

    section("RLPy.RUi (UI functions)")
    if hasattr(RLPy, "RUi"):
        log(", ".join(n for n in dir(RLPy.RUi) if not n.startswith("_")))
    else:
        log("RUi not found")

    section("PySide2 / Qt")
    attempt("import PySide2", lambda: __import__("PySide2").__version__)
    attempt("import PySide2.QtWidgets", lambda: __import__("PySide2.QtWidgets"))
    attempt("import PySide2.QtWebEngineWidgets (lets us reuse the app's panels)",
            lambda: __import__("PySide2.QtWebEngineWidgets"))
    attempt("import PySide2.QtOpenGL", lambda: __import__("PySide2.QtOpenGL"))

    section("Show a test window (proves we can add our own panels)")

    def show_window():
        from PySide2 import QtWidgets
        global _window
        _window = QtWidgets.QDialog()
        _window.setWindowTitle("World Builder spike")
        layout = QtWidgets.QVBoxLayout(_window)
        layout.addWidget(QtWidgets.QLabel("If you can see this, panels work."))
        _window.resize(320, 100)
        _window.show()
        return "window shown"

    attempt("show a Qt window", show_window)


# --------------------------------------------------------------------------
# Part 2: a tiny terrain with the same kind of brushes as the app
# --------------------------------------------------------------------------
GRID = 64          # cells per side
CELL = 20.0        # centimetres per cell (iClone works in cm)


def new_height_grid():
    random.seed(7)
    grid = [[0.0] * (GRID + 1) for _ in range(GRID + 1)]
    return grid


def brush(grid, cx, cz, radius, strength, mode):
    """mode: 'raise', 'lower' or 'smooth'. Same idea as the app's sculpt tools."""
    for z in range(GRID + 1):
        for x in range(GRID + 1):
            d = math.hypot(x - cx, z - cz)
            if d > radius:
                continue
            falloff = 0.5 * (1 + math.cos(math.pi * d / radius))
            if mode == "raise":
                grid[z][x] += strength * falloff
            elif mode == "lower":
                grid[z][x] -= strength * falloff
            elif mode == "smooth":
                total, count = 0.0, 0
                for dz in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nz, nx = z + dz, x + dx
                        if 0 <= nz <= GRID and 0 <= nx <= GRID:
                            total += grid[nz][nx]
                            count += 1
                grid[z][x] += (total / count - grid[z][x]) * falloff * 0.5


def build_test_terrain():
    grid = new_height_grid()
    # hill, valley, hill, then smooth it all
    brush(grid, 20, 20, 14, 60.0, "raise")
    brush(grid, 44, 40, 12, 45.0, "lower")
    brush(grid, 42, 18, 9, 35.0, "raise")
    for _ in range(3):
        brush(grid, 32, 32, 40, 1.0, "smooth")
    return grid


def write_obj(grid, path):
    mtl = os.path.splitext(path)[0] + ".mtl"
    with open(mtl, "w") as f:
        f.write("newmtl terrain\nKd 0.35 0.55 0.25\n")
    half = GRID * CELL / 2.0
    with open(path, "w") as f:
        f.write("mtllib %s\nusemtl terrain\n" % os.path.basename(mtl))
        for z in range(GRID + 1):
            for x in range(GRID + 1):
                f.write("v %.3f %.3f %.3f\n" % (x * CELL - half, grid[z][x], z * CELL - half))
        for z in range(GRID + 1):
            for x in range(GRID + 1):
                f.write("vt %.4f %.4f\n" % (x / GRID, 1.0 - z / GRID))
        stride = GRID + 1
        for z in range(GRID):
            for x in range(GRID):
                a = z * stride + x + 1
                b = a + 1
                c = a + stride
                d = c + 1
                f.write("f %d/%d %d/%d %d/%d\n" % (a, a, c, c, b, b))
                f.write("f %d/%d %d/%d %d/%d\n" % (b, b, c, c, d, d))


def try_import(path):
    import RLPy
    section("Trying to bring the terrain into iClone")
    log("OBJ file: " + path)
    candidates = []
    for owner_name in ("RFileIO", "RGlobal"):
        owner = getattr(RLPy, owner_name, None)
        if owner is None:
            continue
        for name in dir(owner):
            low = name.lower()
            if "obj" in low or "fbx" in low or "import" in low or "load" in low:
                candidates.append((owner_name, name))
    log("Possible import functions: " + (", ".join("%s.%s" % c for c in candidates) or "none"))

    # Best guesses first. Whichever works tells us the right call.
    guesses = [
        ("RFileIO", "LoadObj"),
        ("RFileIO", "LoadFBX"),
        ("RFileIO", "LoadFbx"),
        ("RFileIO", "ImportObj"),
    ]
    for owner_name, name in guesses:
        fn = getattr(getattr(RLPy, owner_name, object()), name, None)
        if fn is None:
            continue
        ok = attempt("%s.%s(path)" % (owner_name, name), lambda fn=fn: fn(path))
        if ok is not None:
            log("Import call that responded: %s.%s" % (owner_name, name))
            return
    log("No import call worked automatically. The OBJ is still in the output")
    log("folder; you can drag it into iClone by hand to confirm it looks right.")


def main():
    log("World Builder feasibility spike")
    try:
        check_environment()
    except ImportError:
        log("RLPy not found - this script must be run INSIDE iClone.")
    except Exception:  # noqa: BLE001
        log(traceback.format_exc())

    section("Terrain test")
    obj_path = os.path.join(OUT_DIR, "test_terrain.obj")
    attempt("build and write terrain OBJ", lambda: write_obj(build_test_terrain(), obj_path))
    try:
        try_import(obj_path)
    except Exception:  # noqa: BLE001
        log(traceback.format_exc())

    save_report()
    log("")
    log("Report saved to: " + REPORT)


main()
