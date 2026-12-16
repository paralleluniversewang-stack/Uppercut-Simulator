"""Blender 5.3. Run in background with --python-exit-code 1. See README."""
from pathlib import Path
import sys
import argparse
import time
import json
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_set import import_stage
from botany import landscape
from photography import SHOTS, lighting, atmosphere
from animation import timeline

parser = argparse.ArgumentParser()
parser.add_argument('--work', type=Path, required=True)
parser.add_argument('--shots', default=','.join(SHOTS))
parser.add_argument('--samples', type=int, default=12)
parser.add_argument('--width', type=int, default=864)
parser.add_argument('--height', type=int)
parser.add_argument('--mode', choices=['still', 'sequence', 'proof'], default='still')
parser.add_argument('--output', default='proof')
parser.add_argument('--start', type=int, default=1)
parser.add_argument('--stop', type=int)
parser.add_argument('--cpu', action='store_true')
parser.add_argument('--save', type=Path)
parser.add_argument('--resume', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
work = args.work.resolve()
output = work / args.output
output.mkdir(exist_ok=True, parents=True)
shots = args.shots.split(',')
started = time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.render.fps = 24
s.render.resolution_percentage = 100
s.render.resolution_x = args.width
s.render.resolution_y = args.height or round(args.width * .209375) * 2
s.render.use_persistent_data = True
s.render.use_motion_blur = True
s.render.motion_blur_shutter = .42
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
s.render.image_settings.color_depth = '16' if args.width >= 1600 else '8'
s.render.image_settings.compression = 15
s.render.dither_intensity = .74
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
c = s.cycles
c.samples = args.samples
c.max_bounces = 6
c.use_animated_seed = False
c.diffuse_bounces = 3
c.glossy_bounces = 3
c.volume_bounces = 1
c.transparent_max_bounces = 16
c.sample_clamp_indirect = 4.
c.sample_clamp_direct = 18.
c.blur_glossy = .62
c.use_denoising = True
c.use_adaptive_sampling = args.samples > 16
c.adaptive_threshold = .019
c.adaptive_min_samples = 12
c.use_light_tree = True
c.denoiser = 'OPENIMAGEDENOISE'
c.denoising_prefilter = 'ACCURATE'
if not args.cpu:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = dev.type == 'OPTIX'
        if dev.use:
            print('GPU', dev.name, flush=True)
    if not any(d.use for d in prefs.devices):
        raise RuntimeError('OptiX unavailable. Use --cpu for CPU rendering.')
    c.device = 'GPU'
    c.denoising_use_gpu = True

model = import_stage(work / 'stage')
layer, branch, seed = landscape(s)
lighting(s, model)
atmosphere(s)
board = timeline(s, shots, layer, branch, seed)
meta = dict(fps=s.render.fps, width=s.render.resolution_x, height=s.render.resolution_y,
            samples=args.samples, frames=s.frame_end, shots=board)
manifest = output / 'edit.json'
if args.resume and manifest.exists() and json.loads(manifest.read_text('utf8')) != meta:
    raise ValueError('The edit or render settings differ, choose a new output directory')
manifest.write_text(json.dumps(meta, indent=2), encoding='utf8')
print('STAGE ready', round(time.monotonic() - started, 2), flush=True)
if args.save:
    s.render.filepath = '//frames/'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.save.resolve()), compress=True)


def complete(file):
    if not file.is_file() or file.stat().st_size < 1024:
        return False
    with file.open('rb') as stream:
        header = stream.read(24)
        stream.seek(-12, 2)
        return (header.startswith(b'\x89PNG\r\n\x1a\n') and
                int.from_bytes(header[16:20], 'big') == meta['width'] and
                int.from_bytes(header[20:24], 'big') == meta['height'] and
                stream.read() == bytes.fromhex('0000000049454e44ae426082'))


for cut in board:
    frames = cut['frames']
    shot = cut['name']
    if args.mode == 'proof':
        todo = [1, round(frames / 2), frames]
    elif args.mode == 'still':
        todo = [round(frames / 2)]
    else:
        todo = range(args.start, min(args.stop or frames, frames) + 1)
    for frame in todo:
        name = shot + ('' if args.mode == 'still' else f'_{frame:04}')
        file = output / (name + '.png')
        if args.resume and complete(file):
            continue
        s.frame_set(cut['first'] + frame - 1)
        if s.camera.name != cut['camera']:
            raise RuntimeError(f"Camera at {s.frame_current} is {s.camera.name} instead of {shot}")
        s.render.filepath = str(file)
        stamp = time.monotonic()
        bpy.ops.render.render(write_still=True)
        print('SHOT', name, round(time.monotonic() - stamp, 2), flush=True)
print('Elapsed', round(time.monotonic() - started, 2))
