"""Packs a .usda and its textures into a .usdz, then runs Pixar's validators on it.

The scene goes in as binary USD (usd_scene.py, which also says why a plain conversion made files RealityKit
refused): the same content, checked field by field, in about a fifth of the space, so an iPhone gets a fridge in
2 to 3 MB instead of 6 to 8. USDZ is an uncompressed zip whose first file is the scene and whose file data starts
on 64-byte boundaries.
usage: tools/usdenv/bin/python package_usdz.py <scene.usda> <out.usdz>
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from usd_scene import to_binary, write_usdz  # noqa: E402


def pack(usda_path, out_path):
    base = os.path.dirname(usda_path)
    text = open(usda_path, encoding="utf-8").read()
    assets = sorted(set(re.findall(r"@([^@]+)@", text)))
    entries = [to_binary(os.path.basename(usda_path), text.encode("utf-8"))] + [(a, open(os.path.join(base, a), "rb").read()) for a in assets]
    write_usdz(entries, out_path)
    return entries


def check(out_path):
    try:
        from pxr import Usd, UsdValidation
    except ImportError:
        print("  (pxr not available, skipped compliance check)")
        return
    stage = Usd.Stage.Open(out_path)
    validators = UsdValidation.ValidationRegistry().GetOrLoadAllValidators()
    errors = UsdValidation.ValidationContext(validators).Validate(stage)
    seen = set()
    for e in errors:
        key = (e.GetName(), e.GetMessage()[:120])
        if key in seen:
            continue
        seen.add(key)
        print(f"  {e.GetType()}: {e.GetName()}: {e.GetMessage()[:200]}")
    print(f"  validation: {len(errors)} issue(s)")


if __name__ == "__main__":
    usda, out = sys.argv[1], sys.argv[2]
    entries = pack(usda, out)
    print(f"packed {out} ({os.path.getsize(out) / 1024:.0f} KB): {', '.join(a for a, _ in entries)}")
    check(out)
