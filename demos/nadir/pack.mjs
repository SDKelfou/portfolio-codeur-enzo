import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raw = path.resolve(process.argv[2]);
const out = fileURLToPath(new URL("../../public/exemples/nadir/assets/", import.meta.url));
if (process.argv[3] !== "hotel") for (const f of ["terrain.bin", "noise.bin", "capsule.glb", "life.glb", "title.glb"]) copyFileSync(path.join(raw, f), path.join(out, f));
copyFileSync(path.join(raw, "station.glb"), path.join(out, "station.glb"));
execFileSync("python", ["-c", `
import sys
from PIL import Image
r,o=sys.argv[1:3]
Image.open(r+"/terrain-n.png").save(o+"/terrain-n.webp",quality=86,method=4)
Image.open(r+"/terrain-m.png").save(o+"/terrain-m.webp",quality=82,method=4)
import numpy as np
for n in "ab":
    a=np.load(r+"/hotel-"+n+".npy").astype(np.float32)
    i=Image.fromarray((np.sqrt(np.clip(a,0,4)/4)*255+.5).astype(np.uint8))
    i.save(o+"/hotel-"+n+".webp",quality=80,method=4)
    if n=="a": i.resize((2048,2048),Image.LANCZOS).save(o+"/hotel-a-m.webp",quality=80,method=4)
`, raw, out], { stdio: "inherit" });
