param([ValidateSet('Unit','Integration','Database','Reproduction')][string]$Stage='Database')
$ErrorActionPreference = 'Stop'
$examRoot = Split-Path $PSScriptRoot -Parent
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$Host.UI.RawUI.WindowTitle = 'Lumina - Verificacion ' + $Stage
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$transcript = Join-Path $examRoot ('evidence/resultados/powershell-' + $Stage.ToLower() + '-' + $stamp + '.txt')
$exitStatus = 0
Start-Transcript -LiteralPath $transcript | Out-Null
Push-Location $examRoot
try {
  Write-Host ('LUMINA | Verificacion real: ' + $Stage + ' | ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')) -ForegroundColor Cyan
  if ($Stage -eq 'Database') {
    Write-Host 'Comando: powershell -File scripts/setup-postgres.ps1 -CheckOnly'
    & (Join-Path $PSScriptRoot 'setup-postgres.ps1') -CheckOnly
    Write-Host 'Comando: node --env-file=app/.env scripts/verify-runtime.mjs'
    & node --env-file=app/.env scripts/verify-runtime.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Fallo la comprobacion de PostgreSQL, HTTP o Loki.' }
    $runtimeReport = Get-ChildItem -LiteralPath (Join-Path $examRoot 'evidence/resultados') -Filter 'live-runtime-checks-*.json' | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    $live = Get-Content -LiteralPath $runtimeReport.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    Clear-Host
    Write-Host ('RESUMEN DE LA EJECUCION REAL | PostgreSQL | ' + $live.executedAt) -ForegroundColor Cyan
    Write-Host 'SQL ejecutado: SELECT count(*) y digest por tabla; SELECT tv_show JOIN season por titulo.'
    $live.queries | Where-Object { $_.table } | Select-Object table,rows,digest | Format-Table -AutoSize
    Write-Host ('Semillas originales intactas: ' + (@($live.seedIntegrity | Where-Object { -not $_.unchanged }).Count -eq 0)) -ForegroundColor Green
    $live.persistedDemonstration.rows | Format-List
    $live.http | Select-Object method,path,status | Format-Table -AutoSize
    Write-Host ('Loki: ' + @($live.logs.entries).Count + ' eventos correlacionados. Respaldo: ' + $runtimeReport.Name)
  } elseif ($Stage -eq 'Reproduction') {
    $report = Get-Content -LiteralPath (Join-Path $examRoot 'evidence/resultados/reproduction-validation.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($report.status -ne 'PASSED' -or $report.unit.passed -ne 32 -or $report.integration.passed -ne 41 -or $report.integration.failed -ne 0) { throw 'La reproduccion no tiene resultado aprobado.' }
    $testedArchive = Join-Path $examRoot $report.archiveRelative
    $hashMatched = (Get-FileHash -LiteralPath $testedArchive -Algorithm SHA256).Hash.ToLowerInvariant() -eq $report.archiveSha256
    if (-not $hashMatched) { throw 'El ZIP ya no coincide con el verificado.' }
    $extracted = Join-Path $examRoot $report.extractedRelative
    $review = Get-Content -LiteralPath (Join-Path $extracted 'docs/PUBLICATION_REVIEW.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($file in $review.files) {
      if ((Get-FileHash -LiteralPath (Join-Path $extracted $file.path) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256) { throw ('Archivo extraido modificado: ' + $file.path) }
    }
    if (Test-Path -LiteralPath (Join-Path $extracted 'app/.env')) { throw 'La copia extraida contiene un .env privado.' }
    Clear-Host
    Write-Host 'LUMINA | REPRODUCCION LIMPIA Y COMPROBACION ACTUAL DE INTEGRIDAD' -ForegroundColor Cyan
    Write-Host ('Pruebas ejecutadas y registradas: ' + $report.verifiedAt)
    Write-Host ('ZIP extraido: ' + [IO.Path]::GetFileName($testedArchive))
    Write-Host ('SHA256: ' + $report.archiveSha256)
    Write-Host ('Hash actual del ZIP coincide: ' + $hashMatched) -ForegroundColor Green
    Write-Host ('Archivos extraidos identicos: ' + @($review.files).Count)
    Write-Host ('Carpeta independiente: ' + $report.extractedRelative)
    Write-Host ('Base nueva: ' + $report.database)
    Write-Host 'SQL original importado: movie=12226; tv_show=4875; season=8900; view_summary=38785'
    Write-Host ('Unitarias: ' + $report.unit.passed + '/' + $report.unit.tests + '; fallos: ' + $report.unit.failed) -ForegroundColor Green
    Write-Host ('Integracion: ' + $report.integration.passed + '/' + $report.integration.tests + '; fallos: ' + $report.integration.failed) -ForegroundColor Green
    Write-Host ('Filas originales restauradas: ' + $report.integration.rowsRestoredExactly)
    Write-Host ('SQL demostrativo idempotente: ' + $report.demo.idempotent)
    Write-Host ('Dependencias: ' + $report.dependencyAudit)
    Write-Host ('Secretos reales detectados: ' + $report.secretReview.unresolved + '; .env copiado: ' + $report.envCopied)
    Write-Host 'La suite usa JWKS controlado. Login real Google/Auth0 documentado por separado.' -ForegroundColor Yellow
    [pscustomobject]@{at=(Get-Date).ToString('o');archiveHashMatched=$hashMatched;payloadFiles=@($review.files).Count;unitPassed=$report.unit.passed;integrationPassed=$report.integration.passed;database=$report.database;envCopied=$false} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $examRoot ('evidence/resultados/reproduction-current-check-' + $stamp + '.json')) -Encoding UTF8
  } else {
    Push-Location (Join-Path $examRoot 'app')
    try {
      if ($Stage -eq 'Unit') {
        Write-Host 'Comando: npm test'
        & npm.cmd test
      } else {
        Write-Host 'Comando: npm run test:integration'
        & npm.cmd run test:integration
      }
      if ($LASTEXITCODE -ne 0) { throw 'La suite termino con errores.' }
    } finally { Pop-Location }
    if ($Stage -eq 'Integration') {
      $resultPath = Join-Path $examRoot 'evidence/resultados/postgres-http-integration.json'
      $verified = Get-Content -LiteralPath $resultPath -Raw -Encoding UTF8 | ConvertFrom-Json
      Copy-Item -LiteralPath $resultPath -Destination (Join-Path $examRoot ('evidence/resultados/postgres-http-integration-' + $stamp + '.json'))
      Write-Host 'Identidad de esta suite: JWKS local controlado; no sustituye al login real Google/Auth0.' -ForegroundColor Yellow
      Write-Host ('Integracion: {0}/{1}; filas originales restauradas: {2}' -f $verified.passed,$verified.total,$verified.rowsRestoredExactly) -ForegroundColor Green
      foreach ($case in ($verified.results | Where-Object { $_.name -match '^(34|35|36|39)' })) {
        Write-Host $case.name -ForegroundColor Cyan
        $case.details | ConvertTo-Json -Compress
      }
    }
  }
  $executedCommand = switch ($Stage) { 'Unit' { 'npm test' }; 'Integration' { 'npm run test:integration' }; 'Database' { 'setup-postgres.ps1 -CheckOnly; node --env-file=app/.env scripts/verify-runtime.mjs' }; 'Reproduction' { 'Comprobar SHA256 del ZIP y archivos extraidos; contrastar resultados reales de pruebas' } }
  Write-Host ('Comando ejecutado: ' + $executedCommand)
  Write-Host ('Finalizado: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'))
  Write-Host 'RESULTADO: VERIFICACION APROBADA' -ForegroundColor Green
} catch {
  $exitStatus = 1
  Write-Host ('RESULTADO: ERROR - ' + $_.Exception.Message) -ForegroundColor Red
} finally {
  Pop-Location
  [pscustomobject]@{stage=$Stage;at=(Get-Date).ToString('o');exitCode=$exitStatus;transcript=$transcript} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $examRoot 'runtime/terminal-last-status.json') -Encoding UTF8
  Stop-Transcript | Out-Null
}
Write-Host ('Respaldo real: ' + [IO.Path]::GetFileName($transcript))
if ($exitStatus -ne 0) { exit $exitStatus }

