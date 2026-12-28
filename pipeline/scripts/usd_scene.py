"""The scene inside a .usdz, as text or as binary.

Apple's AR files carry their shape as binary USD (.usdc): a fridge written as text is 5 to 7 MB, the same
shape in binary is about 1 MB, so the whole file opens in a third of the time on a phone's connection.
Pixar's library doesn't know Quick Look's `sceneName` field, and a field it doesn't know goes into a binary
file as an "unregistered value", which RealityKit refuses to load (importFailure). usd_scenename/plugInfo.json
declares the field as the string it is, and then the binary file loads like the text one.

usage: tools/usdenv/bin/python -I usd_scene.py text <file.usdz>              prints the scene as text (for the checks)
       tools/usdenv/bin/python -I usd_scene.py binary <in.usdz> <out.usdz>   same file with the scene in binary, or fails
"""
import os
import struct
import sys
import tempfile
import zipfile

from pxr import Plug

HERE = os.path.dirname(os.path.abspath(__file__))
Plug.Registry().RegisterPlugins(os.path.join(HERE, "usd_scenename"))
from pxr import Sdf  # noqa: E402  (after the field is declared)


def write_usdz(entries, out_path):
    """entries: [(name in the zip, bytes)], the scene first. Stored, each file's data on a 64-byte boundary."""
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_STORED) as z:
        for name, data in entries:
            info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_STORED
            pad = (-(z.fp.tell() + 30 + len(name.encode()))) % 64
            if pad and pad < 4:
                pad += 64
            if pad:
                info.extra = struct.pack("<HH", 0x1986, pad - 4) + b"\0" * (pad - 4)
            z.writestr(info, data)
    with zipfile.ZipFile(out_path) as z:
        for info in z.infolist():
            start = info.header_offset + 30 + len(info.filename.encode()) + len(info.extra)
            assert start % 64 == 0, (info.filename, start)


def to_binary(name, data):
    """A text scene as binary USD. Read back and compared line by line: every prim, field and value the same."""
    with tempfile.TemporaryDirectory() as t:
        a = os.path.join(t, "scene.usda")
        c = os.path.join(t, "scene.usdc")
        with open(a, "wb") as f:
            f.write(data)
        layer = Sdf.Layer.FindOrOpen(a)
        if not layer or not layer.Export(c):
            raise SystemExit(f"{name}: could not be written as binary USD")
        back = Sdf.Layer.FindOrOpen(c)
        if back.ExportToString() != layer.ExportToString():
            raise SystemExit(f"{name}: the binary scene isn't the same as the text one")
        for p in (back.GetPrimAtPath("/Root/Scenes") or back.pseudoRoot).nameChildren:
            if p.HasInfo("sceneName") and not isinstance(p.GetInfo("sceneName"), str):
                raise SystemExit(f"{name}: sceneName isn't stored as a string, RealityKit won't load it")
        with open(c, "rb") as f:
            return os.path.splitext(name)[0] + ".usdc", f.read()


def scene_text(usdz_path):
    """The scene of a .usdz as text, whichever way it is stored."""
    with zipfile.ZipFile(usdz_path) as z:
        first = z.infolist()[0]
        data = z.read(first)
    if first.filename.endswith(".usda"):
        return data.decode("utf-8", "replace")
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "scene.usdc")
        with open(p, "wb") as f:
            f.write(data)
        return Sdf.Layer.FindOrOpen(p).ExportToString()


def convert(src, out):
    with zipfile.ZipFile(src) as z:
        entries = [(i.filename, z.read(i)) for i in z.infolist()]
    if entries[0][0].endswith(".usda"):
        entries[0] = to_binary(*entries[0])
    tmp = f"{out}.part"
    write_usdz(entries, tmp)
    os.replace(tmp, out)


if __name__ == "__main__":
    if sys.argv[1] == "text":
        sys.stdout.write(scene_text(sys.argv[2]))
    elif sys.argv[1] == "binary":
        for pair in zip(sys.argv[2::2], sys.argv[3::2]):
            before = os.path.getsize(pair[0])
            convert(*pair)
            print(f"{os.path.basename(pair[1])} {before / 1e6:.2f} -> {os.path.getsize(pair[1]) / 1e6:.2f} MB", flush=True)
    else:
        raise SystemExit(__doc__)
