# Maquette Seismik Taktil — Style Bible

> Museum-grade architectural cutaway maquettes staged atop machined steel laboratory test rigs inside a warm, sunlit drafting studio—combining mineral concrete porosity, hand-laid terracotta brickwork, ribbed structural steel, and clean editorial ink linework.
> References (visual grammar only): Swiss architectural section models, Japanese industrial engineering exhibits, Dieter Rams material honesty, and studio macro photography of physical scale models.

## 1. Essence, and what it is not
- **Core Premise:** Every complex structural principle becomes immediately legible when rendered as a tangible, heavy, physically cut-open architectural scale model photographed in warm natural daylight—where forces are read through physical deflection, material fracture, and disciplined color-coded strain directly on the structure itself.
- **One-Glance Traits:**
  - Warm alabaster-limestone sunlit cyclorama backdrop (`#EAE4D9`) paired with dark brushed gunmetal test machinery (`#242930`) for crisp figure-ground contrast on mobile screens.
  - Micro-beveled mineral surfaces (`RoundedBoxGeometry`, extruded profiles, `InstancedMesh` terracotta courses with recessed mortar seams) catching directional daylight and tight contact ambient occlusion.
  - Exposed interior structural anatomy revealed via razor-clean 90° architectural corner cutaways—showing ribbed steel reinforcement bars, brass tie wires, and layered geological cross-sections.
  - Understated, unboxed modernist editorial typography (`Plus Jakarta Sans` + `IBM Plex Mono`) with thin hairline technical callouts respecting vertical 9:16 mobile safe zones.
- **What it is NOT:**
  - NOT a dark-mode neon-cyan wireframe/hologram void or sci-fi HUD demo.
  - NOT flat glossy plastic or primitive untextured box/cylinder kitbashing.
  - NOT a slide-deck presentation with floating glassmorphic UI cards, rounded pill badges, or emoji icons pasted over the scene.
  - NOT blurry soft-clay toy animation—edges carry crisp architectural precision and realistic material weight.

## 2. Materials & rendering
- **Medium & Render Pipeline:** Vanilla Three.js WebGL2 HDR MSAA (`WebGLRenderTarget`, `HalfFloatType`, `samples: 4`) -> `EffectComposer`: `RenderPass` -> `GTAOPass` (ground-truth contact ambient occlusion tuned for masonry seams, rebar joints, and machine bolts) -> `OutputPass` (`ACESFilmicToneMapping`, `SRGBColorSpace`). Overlaid with a transparent 2D Canvas (`720x1280`) for razor-sharp typography, hairline leaders, and live mechanical telemetry traces.
- **Scale & Form Construction:** Metric scale (`1 unit = 1m`). All architectural slabs, columns, beams, and steel decks use micro-bevels (`radius = 0.008–0.025m`). Rebar cages use curved `TubeGeometry` with authentic 90°/135° bends, never flat intersecting lines. Repeated masonry bricks, stirrups, bolts, and debris fragments use `InstancedMesh` with seeded per-instance tint and micro-offset (`±0.003m`).
- **Surface Finish & Textures:** Paired `512–1024px` procedural `<canvas>` PBR maps (`map` + `roughnessMap` + `bumpMap`):
  - *Cast Architectural Concrete:* `#CFCBC2`, subtle formwork panel seams, aggregate speckles, pinholes, roughness `0.78–0.92`, bump scale `0.015`.
  - *Terracotta Brick & Mortar:* `#B85D43` base with seeded kiln variation (`#9E4B35` to `#C96C4E`), porous clay grain, roughness `0.82–0.94`, recessed pale lime mortar `#DCD6CA`.
  - *Deformed Steel Rebar:* `#3A4048`, `metalness: 0.86`, `roughness: 0.34`, diagonal transverse rib bump pattern; tie wire `#C88A3B` annealed brass (`metalness: 0.88`, `roughness: 0.30`).
  - *Machined Shake-Table Steel & Chrome:* Gunmetal `#242930` directional brushed grain (`metalness: 0.82`, `roughness: 0.36`); hydraulic rods chrome `#DDE4EC` (`metalness: 0.96`, `roughness: 0.14`).
  - *Geological Cross-Section Soil:* Stratified bands (humus `#5C4A3A`, clay `#8E6C4F`, gravel `#B59F82`, bedrock `#4A4E54`), high roughness `0.90–0.98`, granular speckle bump.
  - *Vulcanized Elastomeric Rubber:* Deep charcoal matte `#1E2126`, roughness `0.68`, paired with satin steel shims `#A2ABB5` (`metalness: 0.88`, `roughness: 0.28`) and soft matte lead core `#5B626B` (`metalness: 0.62`, `roughness: 0.48`).
- **Lighting & Shadows:** Procedural Studio PMREM IBL (warm upper studio softbox + cool daylight side panel + neutral limestone bounce floor). One primary `DirectionalLight` (warm daylight `#FFF5E4`, intensity `2.6`, 2048px `PCFSoftShadowMap`, tight frustum, `bias = -0.0004`, `normalBias = 0.025`) at 42° elevation and 35° azimuth; `HemisphereLight` (`#EEF4FA` sky / `#C9BFA8` ground, intensity `0.75`); subtle cool-white rim `DirectionalLight` (`#D8E8FA`, intensity `0.65`, shadowless) separating dark steel edges from the limestone cyclorama.
- **Effects in This Medium:**
  - *Force & Strain Visualization:* Subtle baked physical heat-tinting blended directly onto concrete and steel meshes via custom shader uniforms (compression/shear `#D9532F`, tension `#2B6CB0`, confined safe zone `#2F857A`)—never floating neon arrows.
  - *Fracture & Dust:* Pre-split geometric brick/concrete chunks driven deterministically with gravity + angular tumble, accompanied by soft matte limestone dust puff `InstancedMesh` spheres expanding and fading cleanly.
  - *Inertial Motion Proof:* Physical brass plumb-bob pendulum and rippling translucent water surface inside a matte ceramic bowl resting inside the model.

## 3. Colour logic
- **Color Relationships:** 85% of every frame stays in calm, sunlit mineral neutrals (alabaster cyclorama, warm limestone concrete, dark gunmetal steel, earthy terracotta, natural soil strata). Saturated hues are strictly reserved as an unmistakable scientific legend for mechanical state: vermilion-red for compression/shear/failure, cobalt blue for tensile steel load, and sage-teal for locked/safe ductile confinement.
- **Palette:**

| Role | Hex | Usage & Coverage |
| :--- | :--- | :--- |
| Primary Background / Studio Cyclorama | `#EAE4D9` | Sunlit warm alabaster studio backdrop grading softly to `#D4CCC0` at floor horizon |
| Shadow / Dark Anchor | `#242930` | Brushed gunmetal hydraulic shake table, deep contact shadows, structural ink |
| Midtone / Structure | `#CFCBC2` | Cast architectural concrete (footing, sloof, columns, ring balk) & limestone plinth |
| Hero Subject Accent | `#B85D43` | Terracotta masonry bricks & clay roof tiles (contrasts cleanly against `#EAE4D9` and `#CFCBC2`) |
| Focal Stress: Compression / Failure | `#D9532F` | High-compression zones, 90° failing hook, X-shear crack highlight, conventional failure label |
| Focal Stress: Tension / Rebar Load | `#2B6CB0` | Tensile steel rebar load path during ductile sway, cold steel measurement accents |
| Focal Stress: Safe Confinement | `#2F857A` | 135° locked seismic hook, ductile safe zone, base isolator damped deck label |
| Typography / Caption | `#1C2026` / `#F7F4EE` | Deep charcoal ink over sunlit studio backdrop; warm alabaster over feathered dark scrim (`rgba(24,28,34,0.72)`) for universal mobile subtitle legibility |

## 4. Type & subtitles
- **Self-Hosted Fonts:** `Plus Jakarta Sans` (`400`, `600`, `800`) + `IBM Plex Mono` (`500`) in `assets/fonts/`.
- **Medium-Native Treatment:** Unboxed architectural editorial typography tuned for **Portrait `720x1280` (9:16)** social platforms (TikTok, YT Shorts, Reels):
  - *Opening Title:* Bold tracked uppercase `Plus Jakarta Sans 800` with a fine `1.5px` charcoal architectural rule and monospaced subtitle tag, centered inside `y: 170–310px` (below top 12% UI bar).
  - *Subtitles:* Placed cleanly in the lower-middle mobile safe band (`y: 910–1000px`, safely above the bottom 20% platform caption overlay and clear of right-edge action icons), max 2 lines (`~24–28` chars/line), `Plus Jakarta Sans 600` `27px`, crisp `#F7F4EE` ink over a subtle soft-feathered horizontal scrim (no harsh rectangular border/card).
  - *Diegetic Technical Callouts:* Hairline `1.2px` ink leader lines terminating in a `3px` precision dot anchored to projected 3D coordinates, paired with compact `IBM Plex Mono 500` labels (`135°`, `SLOOF`, `S-WAVE 0.45g`)—strictly inside `x: 36..590px`, `y: 165..875px`.

## 5. Motion quality
- **Cadence & Weight:** Smooth `24 fps` physical inertia with crisp mechanical precision. Heavy concrete and masonry drop with decisive weight, brief impact settle, and micro-dust puff; steel rebar and light trusses snap cleanly with tight damped overshoot; seismic oscillations follow multi-harmonic P-wave (high-frequency vertical) and S-wave (high-amplitude lateral) physical response curves.
- **Contrast Between Layers:** Ground and hydraulic actuators move aggressively with rigid mechanical snap; brittle unreinforced masonry lags, fractures, and tumbles chaotically; ductile reinforced frames flex smoothly in cohesive S-curve shear modes; damped base-isolated upper floors glide almost still above violent ground motion; ambient studio dust drifts slowly (`< 0.04 m/s`) so heavy structures feel monumental.

## 6. Camera grammar
- **Lenses & Framing:** Designed natively for **9:16 portrait (`720x1280`)** with vertical FOV `38°–52°` (35mm–85mm equivalent):
  - *Vertical Establishing (`46°`)*: Stacks geological soil strata -> shake table -> structure -> roof ridge cleanly from bottom to top.
  - *Macro Engineering Insert (`32°–36°`)*: Fills the vertical screen with rebar joints (`90° vs 135°` hooks) and base-isolator rubber/steel laminations.
  - *Dual-Viewport Split (`Top vs Bottom`)*: Two synchronized `720x640` viewports separated by a `2px` hairline steel divider so head-to-head comparisons read at full phone width.
- **Movement Vocabulary:** Motivated vertical cranes (rising along construction layers from footing to roof), smooth macro push-ins onto structural details, locked comparison tripods during violent seismic tests (so building deflection is never confused with camera motion!), and deliberate vertical plunges below ground level into foundation isolation chambers.

## 7. Sound palette
- **Foley & Material Texture:** Tactile studio-lab acoustic honesty combining CC0 real recordings (earth/gravel movement, seismic subterranean rumble, stone/masonry impacts, hydraulic air) with Python physical-modeling DSP (`modal()` steel rebar clinks, terracotta brick taps, viscous concrete pours, deep phase-integrated sub-bass P/S waves, damped vulcanized rubber shear groans).
- **Space, Voice & Silence:** Tight, warm architectural studio convolution reverb (`size=0.32, mix=0.16, damp=0.58`) so impacts sound weighty and physical without muddy hall echo. Narrator voice is clear, articulate, documentary-conversational. Reserve one intentional `0.7s` quiet breath right after the shake table halts before the closing insight.

## 8. Native moves
- **Cold-Open Seismic Jolt Hook:** Starts mid-impact at `t = 0.0s` with a crisp hydraulic pulse fracturing a brittle wall before pulling back to introduce the premise.
- **Vertical Earth-to-Roof Layer Assembly:** Parametric layer-by-layer construction climbing vertically along the 9:16 frame from excavated bedrock to lightweight roof trusses.
- **90° Architectural Corner Cutaway Peel:** Concrete cover smoothly recedes along an exact corner plane to expose internal ribbed rebar, closely spaced stirrups, and 135° inward hooks.
- **Top-vs-Bottom Dual-Viewport Sync Duel:** Splits the vertical frame into two independent WebGL viewports driven by the exact same deterministic seismic waveform so structural contrast is instantaneous on phone screens.
- **In-Material Force Field Tint:** Compression (`#D9532F`) and tension (`#2B6CB0`) bleed organically across the actual 3D concrete and steel surfaces proportional to real-time instantaneous shear stress.
- **Inertial Proof Props:** Physical brass plumb-bob and ceramic water bowl inside the cutaway room translate subtle floor accelerations into immediately intuitive everyday motion.

## 9. Pitfalls of this medium
- **Horizontal 16:9 Side-by-Side Shrinkage on 9:16** -> Never put two full houses far apart horizontally in portrait; use solo vertical hero framing or a full-width Top-vs-Bottom dual-viewport split.
- **Platform UI Occlusion (TikTok/Shorts/Reels)** -> Enforce `SAFE_ZONES` constants in `overlay.js` so no subtitle or callout enters top 12%, bottom 20%, or right 14% action strip.
- **Primitive Box/Cylinder Kitbashing** -> Use micro-beveled `RoundedBoxGeometry`, curved `TubeGeometry` rebar hooks, `InstancedMesh` brick courses with mortar gaps, and detailed hydraulic piston sub-assemblies.
- **Z-Fighting Between Cutaway Concrete & Rebar / Mortar** -> Maintain `>= 0.006m` radial clearance between stirrups, longitudinal bars, and concrete cover faces; offset crack decals and wall layers parametrically.
- **Floating Foundations or Clipping Seismic Waves** -> Derive every structural element's Y position strictly from `TABLE_Y`, `SOIL_H`, and `groundY(x, z)`; couple house base X/Y displacement directly to the shake-table deck transform.
- **Camera Drift Masking Static Physics** -> Lock the camera tripod during peak shake-table comparison beats so 100% of perceived oscillation comes from genuine structural and hydraulic motion.
- **Heavy Software-GL Post-Processing Stalls** -> Keep active draw calls `< 100`, pre-allocate all geometries/materials/scratch vectors once at init, and tune `GTAOPass` (`samples: 8`, `halfRes: true`) for crisp contact AO with fast SwiftShader rendering.
