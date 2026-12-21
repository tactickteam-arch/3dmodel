"""Textures for the Lloyd GLWF703TSGGB: the same script as the GLWF903TAGGB's (tex_lloyd_glwf903.py), run for the 703."""
import os, runpy, sys
sys.argv = sys.argv[:4] + ["703"]
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_lloyd_glwf903.py"), run_name="__main__")
