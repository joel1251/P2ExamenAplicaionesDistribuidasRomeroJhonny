"""Collect newly generated native screenshots without changing the originals."""
from pathlib import Path
import datetime
import hashlib
import json
import re
import shutil
import struct
import sys
import time

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(r"C:\Users\JR\Pictures\Screenshots")
PENDING = ROOT / "runtime" / "pending-capture.json"
MANIFEST = ROOT / "evidence" / "manifiesto.json"
DESTINATION = ROOT / "evidence" / "capturas"

def utc(value):
    return datetime.datetime.fromtimestamp(value, datetime.timezone.utc).isoformat()

def describe(path):
    stat = path.stat()
    data = path.read_bytes()
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("El archivo no es PNG nativo.")
    width, height = struct.unpack(">II", data[16:24])
    return {"source": str(path), "createdAt": utc(getattr(stat, "st_birthtime", stat.st_ctime)),
            "modifiedAt": utc(stat.st_mtime), "bytes": len(data), "width": width,
            "height": height, "sha256": hashlib.sha256(data).hexdigest()}

command = sys.argv[1]
if command == "begin":
    slug, procedure, requirements = sys.argv[2:5]
    if not re.fullmatch(r"[a-z0-9_]+", slug):
        raise ValueError("Nombre descriptivo no válido.")
    existing = [int(m[1]) for p in DESTINATION.glob("*.png") if (m := re.match(r"(\d+)_", p.name))]
    filename = str(max(existing, default=0) + 1).zfill(3) + "_" + slug + ".png"
    state = {"started": time.time(), "existingSources": [p.name for p in SOURCE.glob("*.png")],
             "filename": filename, "procedure": procedure, "requirements": requirements.split(","),
             "plannedCapture": sys.argv[5] if len(sys.argv) > 5 else None}
    PENDING.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"startedAt": utc(state["started"]), "destination": filename}, ensure_ascii=False))
elif command == "begin-batch":
    plans = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8-sig"))
    existing = [int(m[1]) for p in DESTINATION.glob("*.png") if (m := re.match(r"(\d+)_", p.name))]
    first_number = max(existing, default=0) + 1
    slots = []
    for index, plan in enumerate(plans):
        if not re.fullmatch(r"[a-z0-9_]+", plan["slug"]):
            raise ValueError("Nombre descriptivo no válido.")
        slots.append({"filename": str(first_number + index).zfill(3) + "_" + plan["slug"] + ".png",
                      "procedure": plan["procedure"], "requirements": plan["requirements"],
                      "plannedCapture": plan.get("plannedCapture")})
    state = {"started": time.time(), "existingSources": [p.name for p in SOURCE.glob("*.png")], "slots": slots}
    PENDING.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"startedAt": utc(state["started"]), "slots": slots}, ensure_ascii=False))
elif command in {"scan", "commit"}:
    state = json.loads(PENDING.read_text(encoding="utf-8"))
    candidates = [p for p in SOURCE.glob("*.png") if p.name not in state["existingSources"]
                  and getattr(p.stat(), "st_birthtime", p.stat().st_ctime) >= state["started"] - 1
                  and p.stat().st_mtime >= state["started"] - 1]
    candidates.sort(key=lambda p: p.stat().st_mtime)
    if command == "scan":
        print(json.dumps([describe(p) for p in candidates], ensure_ascii=False, indent=2))
    else:
        if "slots" in state:
            if len(sys.argv) < 7:
                raise ValueError("Indica el número de paso del lote después del tipo de verificación.")
            slot = int(sys.argv[6])
            if slot < 1 or slot > len(state["slots"]):
                raise ValueError("Paso de lote no válido.")
            state = {**state, **state["slots"][slot - 1]}
        chosen = Path(sys.argv[2]).resolve()
        if chosen not in [p.resolve() for p in candidates]:
            raise ValueError("La imagen no es una captura nueva del procedimiento pendiente.")
        metadata = describe(chosen)
        target = DESTINATION / state["filename"]
        if target.exists():
            raise FileExistsError("No se sobrescriben evidencias.")
        shutil.copy2(chosen, target)
        if hashlib.sha256(target.read_bytes()).hexdigest() != metadata["sha256"]:
            raise ValueError("La copia no coincide con el original.")
        metadata.update({"file": target.name, "format": "PNG", "originalPreserved": chosen.exists(),
                         "recordedAt": utc(time.time()), "requirements": state["requirements"],
                         "plannedCapture": state["plannedCapture"], "procedure": state["procedure"],
                         "observed": sys.argv[3], "technicalExplanation": sys.argv[4],
                         "verificationType": sys.argv[5] if len(sys.argv) > 5 else "real_browser",
                         "captureMethod": "Native Windows screenshot; byte-identical copy from Pictures/Screenshots; no image editing.",
                         "review": "Fecha, procedimiento y legibilidad revisados antes de copiar."})
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        manifest["captures"].append(metadata)
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        with (ROOT / "evidence" / "bitacora.md").open("a", encoding="utf-8") as log:
            log.write("\n### " + metadata["recordedAt"] + " — " + target.name + "\n")
            log.write(state["procedure"] + "\n\n" + metadata["observed"] + "\n\n")
            log.write(metadata["technicalExplanation"] + "\n\nOriginal conservado: " + str(chosen) +
                      ". Copia SHA-256 idéntica; PNG " + str(metadata["width"]) + "x" + str(metadata["height"]) + ".\n")
        print(json.dumps({"copied": str(target), "originalPreserved": chosen.exists(), "width": metadata["width"],
                          "height": metadata["height"], "sha256": metadata["sha256"]}, ensure_ascii=False))
else:
    raise ValueError("Uso: begin, scan o commit.")
