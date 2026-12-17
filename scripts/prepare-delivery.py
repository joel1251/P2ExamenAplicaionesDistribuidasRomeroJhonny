"""Prepare and audit a publication copy without changing local evidence."""
from pathlib import Path
import datetime
import hashlib
import json
import re
import shutil
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DELIVERY = ROOT / "delivery"
STAMP = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
WHITELIST = [
    "README.md", ".gitignore", "app/package.json", "app/package-lock.json",
    "app/.npmrc", "app/.env.example", "app/src", "app/public", "app/test",
    "database/originales/netflixdb-postgres.sql", "database/originales/PROCEDENCIA.json",
    "database/demo-lumina.sql", "infra/observabilidad/compose.yml",
    "scripts/setup-postgres.ps1", "scripts/verify-runtime.mjs",
    "scripts/verify-terminal.ps1", "scripts/capture-evidence.py",
    "scripts/configure-auth0.mjs", "scripts/prepare-delivery.py",
    "docs/ARQUITECTURA.md", "docs/MATRIZ_REQUISITOS.md",
    "docs/MATRIZ_CUMPLIMIENTO.csv", "docs/GUIA_CAPTURAS.md", "docs/NUMERACION_CAPTURAS.md",
    "evidence/bitacora.md",
    "evidence/resultados/main-seed-baseline-before-ui-crud.json",
]
DELIVERY.mkdir(exist_ok=True)
if len(sys.argv) > 1 and sys.argv[1] == "archive":
    candidate = Path(sys.argv[2]).resolve()
    if not candidate.is_relative_to(DELIVERY.resolve()) or not candidate.is_dir():
        raise ValueError("La copia debe estar dentro de delivery del examen.")
else:
    candidate = DELIVERY / ("LuminaStreaming_" + STAMP)
    candidate.mkdir()
    for relative in WHITELIST:
        source, target = ROOT / relative, candidate / relative
        if not source.exists():
            raise FileNotFoundError(relative)
        target.parent.mkdir(parents=True, exist_ok=True)
        if source.is_dir():
            shutil.copytree(source, target)
        else:
            shutil.copy2(source, target)

private_values = []
env_path = ROOT / "app" / ".env"
if env_path.exists():
    for line in env_path.read_text(encoding="utf-8-sig").splitlines():
        key, sep, value = line.partition("=")
        if sep and key in {"PGPASSWORD", "SESSION_SECRET", "AUTH0_SESSION_SECRET", "AUTH0_CLIENT_SECRET"} and len(value.strip()) >= 12:
            private_values.append(value.strip().strip("\"'").encode())
findings, reviewed_fixtures, payload = [], [], []
for path in sorted(candidate.rglob("*")):
    if not path.is_file():
        continue
    relative = path.relative_to(candidate)
    if any(part in {"node_modules", "runtime", ".git", "delivery"} for part in relative.parts):
        continue
    if relative.parts[:2] in {("evidence", "logs"), ("evidence", "capturas")}:
        continue
    if relative.as_posix() == "docs/PUBLICATION_REVIEW.json":
        continue
    if path.name == ".env" or (path.name.startswith(".env.") and path.name != ".env.example") or path.suffix.lower() in {".key", ".pem", ".pfx", ".png"}:
        findings.append({"file": relative.as_posix(), "rule": "private_or_unreviewed_file"})
    data = path.read_bytes()
    if any(value in data for value in private_values):
        findings.append({"file": relative.as_posix(), "rule": "private_local_value"})
    if re.search(rb"eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{20,}", data):
        findings.append({"file": relative.as_posix(), "rule": "complete_jwt"})
    if re.search(rb"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----", data):
        findings.append({"file": relative.as_posix(), "rule": "private_key"})
    for match in re.finditer(rb"postgres(?:ql)?://([^/\s:@]+):([^@\s/]+)@([^\s/]+)", data):
        synthetic = relative.as_posix() == "app/test/unit/domain.test.mjs" and match[2] == b"PRIVATE" and match[3] in {b"host", b"localhost"}
        finding = {"file": relative.as_posix(), "rule": "database_credentials_in_url"}
        if synthetic:
            reviewed_fixtures.append({**finding, "classification": "synthetic placeholder used to verify redaction"})
        else:
            findings.append(finding)
    payload.append({"path": relative.as_posix(), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
if findings:
    raise ValueError(json.dumps({"publicationBlocked": True, "findings": findings}, ensure_ascii=False))
verification = None
if len(sys.argv) > 3:
    verification = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8-sig"))
    if verification.get("status") != "PASSED":
        raise ValueError("La reproducción debe estar aprobada.")
    for item in verification["testedCodeFiles"]:
        tested_path = candidate / item["path"]
        if hashlib.sha256(tested_path.read_bytes()).hexdigest() != item["sha256"]:
            raise ValueError("El código publicado difiere del probado: " + item["path"])
    verification["publishedApplicationHashesMatched"] = True
review = {"reviewedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
          "candidate": candidate.name, "knownPrivateValuesChecked": len(private_values),
          "findings": [], "payloadFiles": len(payload),
          "reviewedTestFixtures": reviewed_fixtures,
          "excluded": [".env", "runtime", "node_modules", ".git", "evidence/capturas", "evidence/logs"],
          "reproduction": verification, "files": payload}
review_path = candidate / "docs" / "PUBLICATION_REVIEW.json"
review_path.write_text(json.dumps(review, ensure_ascii=False, indent=2), encoding="utf-8")
archive = DELIVERY / (candidate.name + "_" + STAMP + ".zip")
with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as target:
    for item in payload:
        target.write(candidate / item["path"], arcname="lumina-streaming/" + item["path"])
    target.write(review_path, arcname="lumina-streaming/docs/PUBLICATION_REVIEW.json")
if archive.stat().st_size >= 20 * 1024 * 1024:
    raise ValueError("El ZIP supera el límite de 20 MB.")
metadata = {"candidate": str(candidate), "archive": str(archive), "bytes": archive.stat().st_size,
            "sha256": hashlib.sha256(archive.read_bytes()).hexdigest(), "files": len(payload) + 1, "secretFindings": 0}
(ROOT / "runtime" / "delivery-latest.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(metadata, ensure_ascii=False))

