# Gavin Stretch Library: handoff

A static web viewer for 46 stretching and mobility exercises, performed by a 3D character ("Gavin") and rotatable in the browser. It has no server code: host these files on any static host and open `index.html`.

## What's in this folder

| Path | What it is |
|---|---|
| `index.html` | The viewer HTML. It loads the included three.js modules from `lib/three/`. |
| `gavin.json` | The character: glTF 2.0 with the geometry buffer embedded as base64. It holds the body, face, hair, fitted top and tights, and a 342-bone skeleton. |
| `tex0.jpg` … `tex7.png` | Textures referenced by `gavin.json` (skin, face, outfit, hair). |
| `exercises.json` | Manifest of all 46 exercises: title, family, sided or not, duration, phases, cues, camera framing and clip files. |
| `anim/*.json` | One animation clip per exercise, per side (`_R` / `_L` for sided exercises). |

## Data formats

**exercises.json** is an array. Each entry looks like this:

```json
{
  "id": "pigeon", "family": "Lunges & hips", "title": "Pigeon",
  "sided": true, "duration": 30.1,
  "phases": [{"label": "Tabletop", "start": 0.0, "end": 1.0}, ...],
  "cues": ["Start on your hands and knees", ...],
  "view": "three", "focus": [x, y, z], "scale": 1.2,
  "files": {"R": "anim/pigeon_R.json", "L": "anim/pigeon_L.json"}
}
```

Exercises that aren't sided use `"files": {"_": "anim/<id>.json"}`.

- `phases`: labelled time ranges in seconds, for the step label and the timeline segments.
- `cues`: the written instructions. They were written fresh, not copied from Pliability.
- `view`, `focus` and `scale`: the default camera angle and framing.

**anim/<clip>.json** holds the following:

- `bones`: names of the animated bones, in order.
- `fps`: frames per second (30).
- `frames`: the frame count, T.
- `q`: base64 of an `Int16Array` with T × bones × 4 values. These are local bone rotations as quaternions (x, y, z, w), each multiplied by 32767. Index = (frame × bones + bone) × 4.
- `p`: base64 of a `Float32Array` with T × 3 values: the `pelvis` bone's local position per frame.

`loadClip()` in `index.html` turns a clip into a `THREE.AnimationClip`. The same data can drive the skeleton in Unity, Unreal, Godot or React Native (expo-three / react-three-fiber). The bone names are the MetaHuman skeleton names.

**Skinning.** The body uses dual-quaternion skinning, a shader patch in `index.html`, so joints keep their volume. Standard linear skinning also works, with slightly thinner elbows and hips.

## Hosting on DigitalOcean

Any of these three works.

**A. App Platform, static site (simplest):**
1. Put this folder in a GitHub repo.
2. In DigitalOcean, go to Apps, then Create App, and pick the repo.
3. Set the component type to Static Site and the output directory to `/`. Leave the build command empty.
4. Deploy. The static site has its own CDN and compresses the JSON files, so `gavin.json` and the clips download quickly.

**B. Spaces with the CDN:**
1. Create a Space and enable its CDN.
2. Upload the folder, keeping the `anim/` path, and make the files public.
3. Set `Content-Type: application/json` on the `.json` files.

**C. A Droplet with nginx:**
1. Copy the folder to `/var/www/stretch`.
2. Serve it as a static root.
3. Turn on `gzip on; gzip_types application/json;`, since the JSON compresses about 3×.

It must be served over http(s). Opening `index.html` straight from disk (`file://`) won't work, because the browser blocks the data fetches.

## Notes for the developer

- **Size:** about 7 MB for the character, plus 0.45 to 0.9 MB per clip. Clips load on demand when an exercise is picked.
- **Cache-busting:** `ASSET_V` in `index.html` is added to every asset request. Bump it whenever the model or clips change.
- **Test hooks:** `window.__ex(id, side)`, `__seek(t)`, `__view(name)` and `__cam(pos, target)`.
- **Licence:** Gavin is the free MetaHuman sample from Fab, exported from Unreal Engine. Check the Fab / MetaHuman licence terms before a commercial launch outside Unreal.
- **Known minor issues:** Extended Leg Supine Twist dips through the mat for about a second while the knee is hugged in. Toe Saddle sits about 2 cm into the mat. There are faint creases in the top in the deepest folds.

## How the clips were made

The motion comes from a custom solver, not motion capture or keyframing. It uses a 17-joint anatomical skeleton with real joint limits. Each exercise is defined as key poses (contacts with the floor, joint-angle targets, hand-to-foot links) plus the transitions between them. Every frame is solved with least squares, checked for floor penetration, self-collision and foot or hand slip, and then mapped onto Gavin's skeleton. A final contact pass presses hands and feet onto the mat.

The source code is supplied separately:
- `solver/`: the solver and one definition file per exercise in `ex/defs/`.
- `gavin/`: mapping onto Gavin and the contact pass.

To add an exercise, write a new definition, solve it, convert it onto Gavin, and add its entry to `exercises.json`.


## Bundled libraries

`lib/three/` is three.js 0.160.0 (MIT, see lib/three/LICENSE.txt) and `lib/fflate/` is fflate 0.8.2 (MIT). They ship with the site so it needs no outside CDN.
