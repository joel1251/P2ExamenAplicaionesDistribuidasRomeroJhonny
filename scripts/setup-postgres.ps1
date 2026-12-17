param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$examRoot = Split-Path $PSScriptRoot -Parent
$runtimeDir = Join-Path $examRoot 'runtime'
$pgBin = 'C:\Program Files\PostgreSQL\18\bin'
$clusterDir = Join-Path $runtimeDir 'postgres'
$privateConfig = Join-Path $runtimeDir 'database-private.json'
New-Item -ItemType Directory -Path $runtimeDir -Force | Out-Null
function New-Secret {
  $bytes = New-Object byte[] 48
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  [Convert]::ToBase64String($bytes)
}
if (-not (Test-Path -LiteralPath $privateConfig)) {
  if ($CheckOnly) { throw 'La base del examen no está inicializada.' }
  @{ password=(New-Secret); user='lumina_owner'; port=55435 } | ConvertTo-Json | Set-Content -LiteralPath $privateConfig -Encoding UTF8
}
$privateDb = Get-Content -LiteralPath $privateConfig -Raw | ConvertFrom-Json
$pgNames = @('PGPASSWORD','PGHOST','PGPORT','PGUSER','PGDATABASE')
$savedPg = @{}
foreach ($pgName in $pgNames) { $savedPg[$pgName] = [Environment]::GetEnvironmentVariable($pgName, 'Process') }
try {
$env:PGPASSWORD = $privateDb.password
$env:PGHOST='127.0.0.1'; $env:PGPORT='55435'; $env:PGUSER='lumina_owner'; $env:PGDATABASE='postgres'
if (-not (Test-Path -LiteralPath (Join-Path $clusterDir 'PG_VERSION'))) {
  if ($CheckOnly) { throw 'No existe el clúster del examen.' }
  $pwFile = Join-Path $runtimeDir 'initdb-password.tmp'
  [IO.File]::WriteAllText($pwFile, $privateDb.password + "`n", [Text.Encoding]::ASCII)
  & "$pgBin\initdb.exe" -D $clusterDir -U lumina_owner --pwfile=$pwFile --auth-host=scram-sha-256 --auth-local=scram-sha-256 --encoding=UTF8 --locale=C
  if ($LASTEXITCODE -ne 0) { throw 'initdb falló.' }
}
& "$pgBin\pg_ctl.exe" -D $clusterDir status *> $null
if ($LASTEXITCODE -ne 0) {
  $startArgs = @('-D', ('"' + $clusterDir + '"'), '-l', ('"' + (Join-Path $runtimeDir 'postgres.log') + '"'), '-o', '"-h 127.0.0.1 -p 55435"', '-w', 'start')
  $started = Start-Process -FilePath "$pgBin\pg_ctl.exe" -ArgumentList $startArgs -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput (Join-Path $runtimeDir 'pgctl-start.out') -RedirectStandardError (Join-Path $runtimeDir 'pgctl-start.err')
  if ($started.ExitCode -ne 0) { throw 'No se pudo iniciar PostgreSQL del examen.' }
  Get-Content -LiteralPath (Join-Path $runtimeDir 'pgctl-start.out')
}
$exists = & "$pgBin\psql.exe" -X -tAc "SELECT 1 FROM pg_database WHERE datname='netflix_exam'"
if (-not $exists) {
  if ($CheckOnly) { throw 'No existe netflix_exam.' }
  & "$pgBin\createdb.exe" -T template0 -E UTF8 netflix_exam
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear netflix_exam.' }
  $env:PGDATABASE='netflix_exam'
  & "$pgBin\psql.exe" -X -v ON_ERROR_STOP=1 --single-transaction -f (Join-Path $examRoot 'database\originales\netflixdb-postgres.sql')
  if ($LASTEXITCODE -ne 0) { throw 'Falló la importación; no reintentar sobre datos parciales.' }
}
$env:PGDATABASE='netflix_exam'
& "$pgBin\psql.exe" -X -v ON_ERROR_STOP=1 -c "SELECT 'movie' AS tabla, count(*) AS filas FROM movie UNION ALL SELECT 'tv_show',count(*) FROM tv_show UNION ALL SELECT 'season',count(*) FROM season UNION ALL SELECT 'view_summary',count(*) FROM view_summary;"
if ($LASTEXITCODE -ne 0) { throw 'Falló la verificación de tablas.' }
$env:PGDATABASE='postgres'
$testExists = & "$pgBin\psql.exe" -X -tAc "SELECT 1 FROM pg_database WHERE datname='netflix_exam_test'"
if (-not $testExists -and -not $CheckOnly) {
  & "$pgBin\createdb.exe" -T netflix_exam netflix_exam_test
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la copia de pruebas.' }
}
$envFile = Join-Path $examRoot 'app\.env'
if (-not (Test-Path -LiteralPath $envFile)) {
  $envText = Get-Content -LiteralPath (Join-Path $examRoot 'app\.env.example') -Raw
  $envText = $envText -replace '(?m)^PGPASSWORD=.*$', ('PGPASSWORD=' + $privateDb.password)
  $envText = $envText -replace '(?m)^SESSION_SECRET=.*$', ('SESSION_SECRET=' + (New-Secret))
  $envText = $envText -replace '(?m)^AUTH0_SESSION_SECRET=.*$', ('AUTH0_SESSION_SECRET=' + (New-Secret))
  [IO.File]::WriteAllText($envFile,$envText,[Text.UTF8Encoding]::new($false))
}
Write-Output 'PostgreSQL aislado: 127.0.0.1:55435; netflix_exam y netflix_exam_test. Secretos omitidos.'
} finally {
  foreach ($pgName in $pgNames) { [Environment]::SetEnvironmentVariable($pgName, $savedPg[$pgName], 'Process') }
}
