# EMRM-CAD — parametric 3D CAD for mechanical design

[日本語](README.ja.md)

EMRM-CAD is a Windows desktop 3D CAD for designing mechanical parts. Build parts with features from constrained and
dimensioned sketches, put parts together with constraints and joints and move the mechanism, and make drawings
(orthographic and section views, dimensions, tolerances, annotations) that you can export to PDF and DXF. The workflow is
close to Autodesk Inventor, and the mouse operations can follow the major CAD packages.

This repository hosts the **downloads, the user manual and the issue tracker** of EMRM-CAD. It does not contain the
source code. EMRM-CAD is **free of charge** and there is no restriction on the purpose of use (commercial use included).

**User manual (HTML, Japanese): https://takuyanatsui.github.io/EMRM-CAD/** (in the application: Help -> User Manual)

## Features

- **Sketches**: lines, arcs, splines, text and more; geometric constraints and dimensions; constraint-state colors and
  diagnosis; projection of model edges; typing values while drawing; DXF import
- **Parts**: extrude, revolve, sweep, loft, helix (coils and springs), holes placed by clicking a face (JIS
  standard holes, counterbores that fit the bolt, tapped holes, threads), fillets, chamfers, shell, draft, ribs, patterns and mirrors, work planes / axes / points, multiple bodies
  with Booleans and split, a parameter table with equations, configurations (part families), live preview and drag
  handles
- **Assemblies**: placing and grounding parts, constraints (mate, flush, angle, tangent, insert, ...), joints with
  limits, degrees-of-freedom display, dragging mechanisms, subassemblies, multiple instances, component patterns,
  constraint diagnosis and reference repair, standard parts (hex bolts, socket head cap screws, nuts, washers, deep
  groove ball bearings), interference analysis (thread engagements and contacts classified) and clearance, bills of
  materials (structured and parts-only, CSV export), exploded views, view representations (visibility, color,
  transparency) and positions, in-place editing of parts with references to other components, external part and
  subassembly files with update and relink, saving parts made in the assembly to their own files, transparent
  components (marked in the browser), smooth display of 1,000-component assemblies
- **Drawings**: projected, section, detail, break-out, auxiliary, broken and shaded views; dimensions (including
  pitch circle diameters and dimensions from centerlines), tolerances and fits; hole notes and hole tables (also for
  round holes of imported shapes) and thread representation; text, leaders, surface texture, geometric tolerances and
  weld symbols; borders and title blocks; assembly drawings (sections that do not cut bolts and nuts, parts lists,
  balloons, revision tags); PDF / DXF / SVG export and printing; DXF import
- **Inspection**: measurement (distance, angle), mass properties (mass, center of gravity, inertia), shape check,
  materials (JIS materials and your own) and appearance, section views
- **Data exchange**: import (with repair) and export of STEP (AP242 with part names), IGES, BREP and STL; STL, OBJ,
  PLY and 3MF export; DXF of flat faces and sketches; structured STEP of assemblies (hierarchy, names, colors) for export and import
- One `.mcad` file holds any number of parts, assemblies and drawings, one tab each. Open it by double-clicking
  (after registering) or by dropping it on the window
- Japanese and English user interface. HTML user manual included, with pages for beginners (currently Japanese)

## Requirements

| | |
|---|---|
| OS | Windows 11 (64-bit). Not tested by the author on Windows 10 |
| Memory | 8 GB or more recommended |
| Graphics | OpenGL 3.2 or later (for the 3D view). It may not work over Remote Desktop or in some virtual machines |
| Disk | about 1 GB for the extracted folder |

No installation or administrator rights are needed.

## Download and start

1. Download `EMRM-CAD-<version>-win64.zip` from [Releases](https://github.com/TakuyaNatsui/EMRM-CAD/releases).
2. (Optional) Check the file against `SHA256SUMS.txt`:
   `certutil -hashfile EMRM-CAD-<version>-win64.zip SHA256`
3. Extract the zip into a local folder (for example `C:\EMRM-CAD`). Avoid folders synchronized to the cloud
   (OneDrive, Dropbox, ...) because the folder contains many files.
4. Open the `EMRM-CAD` folder created there and run `EMRM-CAD.exe`. At the first start, choose which CAD the mouse operations follow.
   Open a sample (`samples\*.mcad`) with **File -> Open** to try it right away.

The executable is **not code-signed yet**. If "Windows protected your PC" appears, check where you downloaded it from
and click **More info** -> **Run anyway**. Newly published executables are sometimes falsely flagged by antivirus
software; please let us know in [Issues](https://github.com/TakuyaNatsui/EMRM-CAD/issues).

Settings, cache and logs are kept in `%APPDATA%\mcad` and `%LOCALAPPDATA%\mcad`. To uninstall, first
press **File -> Options -> Files -> Remove Registration** if you registered `.mcad` for double-clicking, then delete the
extracted folder and these two folders.

## Licenses of the included components

- EMRM-CAD itself is proprietary software (© 2026 Takuya Natsui), provided free of charge under the
  [License Agreement](EULA.en.md) (the [Japanese version](EULA.ja.md) governs).
- The application includes third-party open-source components (Qt / PySide6, Open CASCADE / OCP, VTK / PyVista,
  NumPy, SciPy, planegcs and others). Their licenses and copyright notices are in `THIRD_PARTY_NOTICES.txt` in the
  application folder. The LGPL libraries are shipped as separate files and can be replaced (see
  `LGPL_REPLACEMENT.txt`).

## Privacy

EMRM-CAD does not collect or transmit usage or other information. Your models and drawings stay on your computer.

## Support

Please report bugs, questions and requests in [Issues](https://github.com/TakuyaNatsui/EMRM-CAD/issues). For a bug,
include the contents of Help -> About EMRM-CAD and, if possible, a `.mcad` file that reproduces it. Support is not guaranteed.

---

© 2026 Takuya Natsui. All rights reserved (except the third-party components; see above).
