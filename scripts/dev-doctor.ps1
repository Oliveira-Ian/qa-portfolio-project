# Reports every Node.js process that looks like this project's dev servers
# (apps/web on :3000, apps/api on :3001) - which PID is actually bound to
# each port, how much memory it's using, and any process whose command line
# matches a dev-server pattern but isn't part of a tree that owns one of
# those ports (an orphaned duplicate from a server that was never cleanly
# stopped - the exact shape of the slowdown this script exists to catch).
#
# A process is considered "fine" if it IS a listener, or one of its
# descendants is - that's what makes an "npm run dev" wrapper process not a
# false positive: it never binds the port itself, its grandchild does. The
# tree is walked through every process, not only node.exe: on Windows npm
# starts the server through cmd.exe, so npm -> cmd -> node.
#
# The patterns match the command lines as Windows really records them - npm
# is "node npm-cli.js run dev -w apps/api", tsx is "node tsx\dist\cli.mjs
# watch ...", Next is "node next\dist\bin\next dev" - not the words typed in
# the terminal. Orphans of exactly that shape (an "npm run dev -w apps/api"
# and its "tsx watch" whose server had died, eight of them) once left Windows
# unable to start new processes: Turbopack's PostCSS worker failed with
# 0xc0000142 and every page answered 500.
#
# It also answers "is there exactly one of each?": one web server, one API and
# one database. A second "next dev" does not fail when port 3000 is taken, it
# quietly moves to 3002; the compose file can run the API and the web in
# containers beside the dev servers; and another project's Postgres can hold
# port 5432. Each of those is reported, with the memory of the servers and of
# the machine, and the last lines say what to do.
#
# Read-only by default. With -StopOrphans it stops the orphans and the second
# servers of THIS project (never the listeners on 3000/3001, never a server of
# another project, never a container: a container may hold someone's data). See
# .claude/rules/rules-global.md ("Local Development Servers") for when this
# should run and what to do with what it finds.
#
# ASCII only in this file on purpose - PowerShell 5.1 misreads a UTF-8 file
# without a BOM, and non-ASCII characters (em dashes, smart quotes) inside a
# string literal can corrupt the parse in ways that are hard to diagnose.

param([switch]$StopOrphans)

$targetPorts = 3000, 3001
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$composeProject = (Split-Path $projectRoot -Leaf).ToLowerInvariant()
$databasePort = 5432

# Turbopack starts under 1GB and grows with every page (2.5GB after a few screens)
# it compiles; past 3.5GB it is worth a restart. The API has no such excuse.
$memWarningBytes = @{ 3000 = 3500MB; 3001 = 300MB }
$roleOf = @{ 3000 = 'web'; 3001 = 'API' }
$freeMemoryWarning = 0.1

$warnings = New-Object System.Collections.Generic.List[string]

# npm wrapper, tsx watcher, the API server itself, the Next CLI and Next's server.
$pattern = @(
  'run dev -w apps[\\/](web|api)',
  'tsx([\\/]dist[\\/]cli\.mjs"?)?\s+watch',
  'tsx[\\/]dist[\\/]preflight\.cjs.*src[\\/]server\.ts',
  'next([\\/]dist[\\/]bin[\\/]next"?)?\s+dev',
  'next[\\/]dist[\\/]server[\\/]lib[\\/]start-server'
) -join '|'

# The ports a process tree listens on, other than the project's own two.
function Get-TreePort {
  param($ProcessId, $ChildrenOf, $PortsOf, $Visited)

  if ($Visited.Contains($ProcessId)) { return }
  [void]$Visited.Add($ProcessId)

  $PortsOf[$ProcessId]
  foreach ($child in $ChildrenOf[$ProcessId]) {
    Get-TreePort -ProcessId $child -ChildrenOf $ChildrenOf -PortsOf $PortsOf -Visited $Visited
  }
}

# Whether a tree belongs to this repository: some command line in it names the folder.
function Test-IsThisProject {
  param($ProcessId, $ChildrenOf, $CommandLineOf, $Visited)

  if ($Visited.Contains($ProcessId)) { return $false }
  [void]$Visited.Add($ProcessId)

  $line = [string]$CommandLineOf[$ProcessId]
  if ($line.Replace('/', '\').IndexOf($projectRoot + '\', [StringComparison]::OrdinalIgnoreCase) -ge 0) { return $true }

  foreach ($child in $ChildrenOf[$ProcessId]) {
    if (Test-IsThisProject -ProcessId $child -ChildrenOf $ChildrenOf -CommandLineOf $CommandLineOf -Visited $Visited) {
      return $true
    }
  }

  return $false
}

function Test-HasListeningDescendant {
  param($ProcessId, $ChildrenOf, $ListeningPids, $Visited)

  if ($Visited.Contains($ProcessId)) { return $false }
  [void]$Visited.Add($ProcessId)

  if ($ListeningPids -contains $ProcessId) { return $true }

  foreach ($child in $ChildrenOf[$ProcessId]) {
    if (Test-HasListeningDescendant -ProcessId $child -ChildrenOf $ChildrenOf -ListeningPids $ListeningPids -Visited $Visited) {
      return $true
    }
  }

  return $false
}

Write-Host "=== Listening on ports $($targetPorts -join ', ') ===" -ForegroundColor Cyan
$allListeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue)
# One line per process and port: a server bound to IPv4 and IPv6 is still one server.
$listeners = @($allListeners | Where-Object { $targetPorts -contains $_.LocalPort } | Sort-Object LocalPort, OwningProcess -Unique)
$allProcs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
$allNode = $allProcs | Where-Object { $_.Name -eq 'node.exe' }

if (-not $listeners) {
  Write-Host "  (nothing listening - apps/web and/or apps/api are not running)"
} else {
  foreach ($listener in $listeners) {
    $proc = $allNode | Where-Object { $_.ProcessId -eq $listener.OwningProcess }
    $mem = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
    $memMb = if ($mem) { [math]::Round($mem.WorkingSet64 / 1MB, 1) } else { "?" }
    $flag = ""
    $port = [int]$listener.LocalPort
    if ($mem -and $mem.WorkingSet64 -gt $memWarningBytes[$port]) {
      $flag = "  [high, restart it]"
      $warnings.Add("The $($roleOf[$port]) server is using $memMb MB. Stop it and start it again to give the memory back.")
    }

    Write-Host ("  port {0}  PID {1}  {2}MB{3}" -f $listener.LocalPort, $listener.OwningProcess, $memMb, $flag)
    if ($proc) { Write-Host "    $($proc.CommandLine)" }
  }
}

Write-Host ""
Write-Host "=== All node.exe processes matching this project's dev-server patterns ===" -ForegroundColor Cyan

$candidates = $allNode | Where-Object { $_.CommandLine -match $pattern }
$orphans = @()

$portsOf = @{}
foreach ($listener in $allListeners) {
  $owner = [int]$listener.OwningProcess
  if (-not $portsOf.ContainsKey($owner)) { $portsOf[$owner] = @() }
  $portsOf[$owner] += [int]$listener.LocalPort
}
$commandLineOf = @{}
foreach ($proc in $allProcs) { $commandLineOf[[int]$proc.ProcessId] = $proc.CommandLine }

if (-not $candidates) {
  Write-Host "  (none found)"
} else {
  $listeningPids = @($listeners | ForEach-Object { $_.OwningProcess })
  $childrenOf = @{}
  foreach ($proc in $allProcs) {
    $parent = [int]$proc.ParentProcessId
    if (-not $childrenOf.ContainsKey($parent)) { $childrenOf[$parent] = @() }
    $childrenOf[$parent] += [int]$proc.ProcessId
  }

  foreach ($candidate in $candidates) {
    $mem = Get-Process -Id $candidate.ProcessId -ErrorAction SilentlyContinue
    $memMb = if ($mem) { [math]::Round($mem.WorkingSet64 / 1MB, 1) } else { "?" }

    $visited = New-Object 'System.Collections.Generic.HashSet[int]'
    $isFine = Test-HasListeningDescendant -ProcessId ([int]$candidate.ProcessId) -ChildrenOf $childrenOf -ListeningPids $listeningPids -Visited $visited
    $orphanFlag = ""
    if (-not $isFine) {
      $visited = New-Object 'System.Collections.Generic.HashSet[int]'
      $otherPorts = @(Get-TreePort -ProcessId ([int]$candidate.ProcessId) -ChildrenOf $childrenOf -PortsOf $portsOf -Visited $visited | Sort-Object -Unique)
      $visited = New-Object 'System.Collections.Generic.HashSet[int]'
      $isOurs = Test-IsThisProject -ProcessId ([int]$candidate.ProcessId) -ChildrenOf $childrenOf -CommandLineOf $commandLineOf -Visited $visited

      if ($otherPorts.Count -eq 0) {
        $orphanFlag = "  [ORPHAN - not part of any listening tree]"
        $orphans += $candidate
      } elseif ($isOurs) {
        $orphanFlag = "  [DUPLICATE - a second server, on port $($otherPorts -join ', ')]"
        $orphans += $candidate
      } else {
        $orphanFlag = "  [another project's server, on port $($otherPorts -join ', ') - left alone]"
      }
    }

    $commandLine = $candidate.CommandLine
    if ($commandLine.Length -gt 160) { $commandLine = $commandLine.Substring(0, 160) + '...' }
    Write-Host ("  PID {0}  {1}MB{2}" -f $candidate.ProcessId, $memMb, $orphanFlag)
    Write-Host "    $commandLine"
  }
}

Write-Host ""
Write-Host "=== Docker containers ===" -ForegroundColor Cyan

$databaseCount = 0
$running = $null
if (Get-Command docker -ErrorAction SilentlyContinue) {
  $running = @(docker ps --format '{{json .}}' 2>$null | ForEach-Object { $_ | ConvertFrom-Json })
  if ($LASTEXITCODE -ne 0) { $running = $null }
}

if ($null -eq $running) {
  Write-Host "  (Docker is not answering - containers were not checked)"
  if (-not ($allListeners | Where-Object { $_.LocalPort -eq $databasePort })) {
    $warnings.Add("Nothing is listening on port ${databasePort}: the database is down. Start Docker, then: docker compose up -d postgres")
  }
} else {
  foreach ($container in $running) {
    $isOurs = ",$($container.Labels)," -like "*,com.docker.compose.project=$composeProject,*"
    $service = if (",$($container.Labels)," -match ',com\.docker\.compose\.service=([^,]+),') { $Matches[1] } else { '' }
    $isDatabase = $container.Image -match '(^|/)postgres(:|$)'
    $holdsDatabasePort = $container.Ports -match ":$databasePort->"
    $note = ''

    if ($isOurs -and $service -eq 'postgres') {
      $databaseCount++
      $note = '  [the project database]'
    } elseif ($holdsDatabasePort) {
      $note = "  [holds port $databasePort, but is not this project's database]"
      $warnings.Add("Port $databasePort belongs to the container $($container.Names), not to this project. The API would talk to the wrong database: docker stop $($container.Names)")
    } elseif ($isDatabase) {
      $note = '  [another Postgres]'
      $warnings.Add("A second Postgres is running: $($container.Names). If you are not using it: docker stop $($container.Names)")
    } elseif ($isOurs -and $service -in 'api', 'web') {
      $note = '  [a second copy of a dev server]'
      $warnings.Add("The $service also runs in a container, beside the dev server: docker compose stop $service")
    }

    Write-Host ("  {0}  {1}  {2}{3}" -f $container.Names, $container.Image, $container.Status, $note)
  }
  if ($running.Count -eq 0) { Write-Host "  (none running)" }
  if ($databaseCount -eq 0) {
    $warnings.Add("The project database is not running: docker compose up -d postgres")
  }
}

Write-Host ""
Write-Host "=== Machine memory ===" -ForegroundColor Cyan
$system = Get-CimInstance Win32_OperatingSystem
$freeGb = [math]::Round($system.FreePhysicalMemory / 1MB, 1)
$totalGb = [math]::Round($system.TotalVisibleMemorySize / 1MB, 1)
Write-Host "  $freeGb GB free of $totalGb GB"
if ($system.FreePhysicalMemory -lt $system.TotalVisibleMemorySize * $freeMemoryWarning) {
  $warnings.Add("Only $freeGb GB of memory is free on this machine. Close what you are not using.")
}

if ($orphans.Count -gt 0) {
  Write-Host ""
  if ($StopOrphans) {
    foreach ($orphan in $orphans) {
      try {
        Stop-Process -Id $orphan.ProcessId -Force -ErrorAction Stop
        Write-Host "  stopped PID $($orphan.ProcessId)"
      } catch {
        Write-Host "  PID $($orphan.ProcessId) already gone"
      }
    }
    Write-Host "$($orphans.Count) orphaned or duplicate process(es) stopped." -ForegroundColor Green
  } else {
    $warnings.Add("$($orphans.Count) orphaned or duplicate process(es). Stop them all: npm run dev:doctor -- -StopOrphans   (or one: taskkill /F /PID <pid>)")
  }
}

Write-Host ""
Write-Host "=== Summary ===" -ForegroundColor Cyan
$webCount = @($listeners | Where-Object { $_.LocalPort -eq 3000 }).Count
$apiCount = @($listeners | Where-Object { $_.LocalPort -eq 3001 }).Count
$databaseText = if ($null -eq $running) { '? (Docker not checked)' } else { $databaseCount }
Write-Host "  web: $webCount   API: $apiCount   database: $databaseText   (expected: 1 of each)"

if ($warnings.Count -eq 0) {
  Write-Host "  Nothing to fix." -ForegroundColor Green
} else {
  foreach ($warning in $warnings) { Write-Host "  - $warning" -ForegroundColor Yellow }
}
