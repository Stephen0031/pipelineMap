param(
  [switch]$InstallTask,
  [switch]$Check
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$utf8 = New-Object System.Text.UTF8Encoding $false

function Search-Epmc([string]$Query, [string]$Sort, [int]$PageSize) {
  $qs = "query=$([uri]::EscapeDataString($Query))&format=json&resultType=lite&pageSize=$PageSize&sort=$([uri]::EscapeDataString($Sort))"
  $url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?$qs"
  $last = $null
  for ($try = 0; $try -lt 2; $try++) {
    try {
      return Invoke-RestMethod -Uri $url -TimeoutSec 50 -Headers @{ "User-Agent" = "ShengxinGuide/1.0" }
    } catch {
      $last = $_
      Start-Sleep -Milliseconds 700
    }
  }
  throw $last
}

function Clean-Text([string]$Value) {
  if (-not $Value) { return "" }
  $s = [System.Net.WebUtility]::HtmlDecode($Value)
  $s = [regex]::Replace($s, "<[^>]+>", "")
  $s = [regex]::Replace($s, "\s+", " ")
  return $s.Trim()
}

function Json-String([string]$Value) {
  if ($null -eq $Value) { $Value = "" }
  $t = $Value.Replace("\", "\\").Replace('"', '\"').Replace("`r", "").Replace("`n", "\n").Replace("`t", "\t")
  return '"' + $t + '"'
}

function Get-Papers($Response) {
  $rows = @()
  if ($null -eq $Response.resultList -or $null -eq $Response.resultList.result) { return $rows }
  $seen = @{}
  foreach ($x in @($Response.resultList.result)) {
    $title = Clean-Text ([string]$x.title)
    if (-not $title) { continue }
    $doi = [string]$x.doi
    $pmid = [string]$x.pmid
    $key = if ($doi) { $doi.ToLower() } elseif ($pmid) { $pmid } else { $title.ToLower() }
    if ($seen.ContainsKey($key)) { continue }
    $seen[$key] = $true
    $rows += [pscustomobject]@{
      title   = $title
      year    = [string]$x.pubYear
      cited   = $(if ($null -eq $x.citedByCount -or $x.citedByCount -eq "") { 0 } else { [int]$x.citedByCount })
      doi     = $doi
      pmid    = $pmid
      journal = Clean-Text ([string]$x.journalTitle)
      authors = Clean-Text ([string]$x.authorString)
      kind    = ""
    }
  }
  return $rows
}

function Write-Papers($Papers, [System.Text.StringBuilder]$Sb, [string]$Indent) {
  [void]$Sb.AppendLine("[")
  for ($i = 0; $i -lt $Papers.Count; $i++) {
    $p = $Papers[$i]
    $comma = if ($i -lt $Papers.Count - 1) { "," } else { "" }
    $kind = if ($p.kind) { [string]$p.kind } else { "" }
    [void]$Sb.AppendLine("$Indent  { `"title`": $(Json-String $p.title), `"year`": $(Json-String $p.year), `"cited`": $($p.cited), `"doi`": $(Json-String $p.doi), `"pmid`": $(Json-String $p.pmid), `"journal`": $(Json-String $p.journal), `"authors`": $(Json-String $p.authors), `"kind`": $(Json-String $kind) }$comma")
  }
  [void]$Sb.Append("$Indent]")
}

if ($InstallTask) {
  $scriptPath = Join-Path $root "update.ps1"
  $tr = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`""
  schtasks /Create /F /TN "ShengxinGuideUpdate" /SC DAILY /ST 07:30 /RL LIMITED /TR $tr | Out-Host
}

function Read-JsString([string]$Text, [int]$QuoteIndex) {
  $sb = New-Object System.Text.StringBuilder
  $i = $QuoteIndex + 1
  while ($i -lt $Text.Length) {
    $ch = $Text[$i]
    if ($ch -eq '\') {
      if ($i + 1 -lt $Text.Length) {
        $n = $Text[$i + 1]
        if ($n -eq 'n') { [void]$sb.Append("`n") }
        elseif ($n -eq 't') { [void]$sb.Append("`t") }
        elseif ($n -eq 'r') { [void]$sb.Append("`r") }
        else { [void]$sb.Append($n) }
        $i += 2
        continue
      }
    }
    if ($ch -eq '"') { return [pscustomobject]@{ Value = $sb.ToString(); Next = ($i + 1) } }
    [void]$sb.Append($ch)
    $i++
  }
  throw "unterminated string at $QuoteIndex"
}

function Find-Closer([string]$Text, [int]$Open, [char]$OpenCh, [char]$CloseCh) {
  $depth = 0
  $i = $Open
  while ($i -lt $Text.Length) {
    $ch = $Text[$i]
    if ($ch -eq '"') { $i = (Read-JsString $Text $i).Next; continue }
    if ($ch -eq $OpenCh) { $depth++ }
    elseif ($ch -eq $CloseCh) {
      $depth--
      if ($depth -eq 0) { return $i }
    }
    $i++
  }
  throw "no closer at $Open"
}

function Get-TopObjects([string]$Text) {
  $list = New-Object System.Collections.Generic.List[string]
  $i = 0
  while ($i -lt $Text.Length) {
    $ch = $Text[$i]
    if ($ch -eq '"') { $i = (Read-JsString $Text $i).Next; continue }
    if ($ch -eq '{') {
      $j = Find-Closer $Text $i '{' '}'
      $list.Add($Text.Substring($i, $j - $i + 1))
      $i = $j + 1
      continue
    }
    $i++
  }
  return $list
}

function Get-JsField([string]$Block, [string]$Name) {
  $rx = [regex]::new('(?<![A-Za-z0-9_])' + [regex]::Escape($Name) + '\s*:\s*"')
  $m = $rx.Match($Block)
  if (-not $m.Success) { return $null }
  return (Read-JsString $Block ($m.Index + $m.Length - 1)).Value
}

function Get-ArrayBody([string]$Block, [string]$Name) {
  $rx = [regex]::new('(?<![A-Za-z0-9_])' + [regex]::Escape($Name) + '\s*:\s*\[')
  $m = $rx.Match($Block)
  if (-not $m.Success) { return $null }
  $open = $m.Index + $m.Length - 1
  $close = Find-Closer $Block $open '[' ']'
  return $Block.Substring($open, $close - $open + 1)
}

function Copy-OldPapers($Items) {
  $rows = @()
  if ($null -eq $Items) { return $rows }
  foreach ($x in @($Items)) {
    $rows += [pscustomobject]@{
      title   = [string]$x.title
      year    = [string]$x.year
      cited   = $(if ($null -eq $x.cited -or [string]$x.cited -eq "") { 0 } else { [int]$x.cited })
      doi     = [string]$x.doi
      pmid    = [string]$x.pmid
      journal = [string]$x.journal
      authors = [string]$x.authors
      kind    = [string]$x.kind
    }
  }
  return $rows
}

function Get-OldPapers($Old, [string]$Id, [string]$Slot) {
  if ($null -eq $Old -or $null -eq $Old.categories) { return @() }
  $catProp = $Old.categories.PSObject.Properties[$Id]
  if (-not $catProp -or $null -eq $catProp.Value) { return @() }
  $slotProp = $catProp.Value.PSObject.Properties[$Slot]
  if (-not $slotProp) { return @() }
  return @(Copy-OldPapers $slotProp.Value)
}

function Merge-Reviews($Cited, $Reviews) {
  $seen = @{}
  foreach ($p in @($Cited)) {
    $key = if ($p.doi) { $p.doi.ToLower() } elseif ($p.pmid) { [string]$p.pmid } else { ([string]$p.title).ToLower() }
    if ($key) { $seen[$key] = $true }
  }
  $extra = @()
  foreach ($p in @($Reviews)) {
    if (@($extra).Count -ge 2) { break }
    $key = if ($p.doi) { $p.doi.ToLower() } elseif ($p.pmid) { [string]$p.pmid } else { ([string]$p.title).ToLower() }
    if (-not $key -or $seen.ContainsKey($key)) { continue }
    $seen[$key] = $true
    $extra += [pscustomobject]@{
      title = $p.title; year = $p.year; cited = $p.cited; doi = $p.doi; pmid = $p.pmid
      journal = $p.journal; authors = $p.authors; kind = "review"
    }
  }
  $out = @()
  foreach ($p in @($extra)) { $out += $p }
  foreach ($p in @($Cited)) { $out += $p }
  return $out
}

$guidesPath = Join-Path $root "data\guides.js"
$guides = [System.IO.File]::ReadAllText($guidesPath, $utf8)
$catWord = $guides.IndexOf("categories:")
if ($catWord -lt 0) { throw "categories array not found" }
$catOpen = $guides.IndexOf("[", $catWord)
$catClose = Find-Closer $guides $catOpen '[' ']'
$catBody = $guides.Substring($catOpen, $catClose - $catOpen + 1)
$cats = @()
$doiNames = @{}
foreach ($block in @(Get-TopObjects $catBody)) {
  $id = Get-JsField $block "id"
  $cited = Get-JsField $block "queryCited"
  $recent = Get-JsField $block "queryRecent"
  if (-not $id -or -not $cited -or -not $recent) { continue }
  $cats += [pscustomobject]@{
    id     = $id
    cited  = $cited
    recent = $recent
    review = $(Get-JsField $block "queryReview")
  }
  $pipes = Get-ArrayBody $block "pipelines"
  if (-not $pipes) { continue }
  foreach ($pipe in @(Get-TopObjects $pipes)) {
    $doi = Get-JsField $pipe "doi"
    $name = Get-JsField $pipe "name"
    if ($doi -and $name) { $doiNames[$doi] = $name }
  }
}
if ($cats.Count -lt 18) { throw "parsed $($cats.Count) categories, refuse to write." }
$reviewQueries = @($cats | Where-Object { $_.review }).Count
if ($Check) {
  Write-Host ("categories {0}" -f $cats.Count)
  Write-Host ("reviews {0}" -f $reviewQueries)
  Write-Host ("dois {0}" -f @($doiNames.Keys).Count)
  $sample = @($cats | Where-Object { $_.id -eq "variant" })[0]
  if (-not $sample -or $sample.cited -notmatch 'Genome Analysis Toolkit') { throw "variant query was not unescaped" }
  exit 0
}

$old = $null
$oldPath = Join-Path $root "data\live.js"
if (Test-Path $oldPath) {
  $oldText = [System.IO.File]::ReadAllText($oldPath, $utf8)
  $oldText = $oldText -replace '^\s*window\.LIVE\s*=\s*', '' -replace ';\s*$', ''
  try { $old = $oldText | ConvertFrom-Json } catch { $old = $null }
}

$bag = @{}
$fail = 0
foreach ($c in $cats) {
  Write-Host ("{0} cited" -f $c.id)
  $citedOk = $true
  try {
    $citedRows = @(Get-Papers (Search-Epmc $c.cited "CITED desc" 8))
  } catch {
    Write-Host ("  failed {0}" -f $_.Exception.Message)
    $citedRows = @(Get-OldPapers $old $c.id "cited")
    $citedOk = $false
    $fail++
  }
  Start-Sleep -Milliseconds 250
  Write-Host ("{0} recent" -f $c.id)
  try {
    $recentRows = @(Get-Papers (Search-Epmc $c.recent "P_PDATE_D desc" 8))
  } catch {
    Write-Host ("  failed {0}" -f $_.Exception.Message)
    $recentRows = @(Get-OldPapers $old $c.id "recent")
    $fail++
  }
  $reviewRows = @()
  if ($c.review) {
    Start-Sleep -Milliseconds 250
    Write-Host ("{0} review" -f $c.id)
    try {
      $reviewRows = @(Get-Papers (Search-Epmc $c.review "CITED desc" 4))
    } catch {
      Write-Host ("  review failed {0}" -f $_.Exception.Message)
      $reviewRows = @()
    }
  }
  if ($citedOk) { $citedRows = @(Merge-Reviews $citedRows $reviewRows) }
  $bag[$c.id] = @{ cited = $citedRows; recent = $recentRows }
  Start-Sleep -Milliseconds 250
}

$citations = @{}
$dois = @($doiNames.Keys)
Write-Host ("citations {0}" -f $dois.Count)
for ($i = 0; $i -lt $dois.Count; $i += 12) {
  $end = [Math]::Min(11, $dois.Count - $i - 1)
  $chunk = @($dois[$i..($i + $end)])
  $q = ($chunk | ForEach-Object { "DOI:$_" }) -join " OR "
  try {
    $resp = Search-Epmc $q "CITED desc" 25
    foreach ($x in @($resp.resultList.result)) {
      $doi = [string]$x.doi
      if (-not $doi) { continue }
      $hit = $null
      foreach ($d in $chunk) { if ($d.ToLower() -eq $doi.ToLower()) { $hit = $d } }
      if (-not $hit) { continue }
      $n = [int]$x.citedByCount
      if (-not $citations.ContainsKey($hit) -or $n -gt $citations[$hit]) { $citations[$hit] = $n }
      $title = Clean-Text ([string]$x.title)
      $name = $doiNames[$hit]
      $ok = $title.ToLower().Contains($name.ToLower())
      if (-not $ok) { Write-Host ("WARN {0} | {1} | {2}" -f $name, $hit, $title) }
      else { Write-Host ("OK {0} cited={1}" -f $name, $n) }
    }
  } catch {
    Write-Host ("citation batch failed {0}" -f $_.Exception.Message)
  }
  Start-Sleep -Milliseconds 250
}

if ($old -and $old.citations) {
  foreach ($prop in $old.citations.PSObject.Properties) {
    if (-not $citations.ContainsKey($prop.Name)) { $citations[$prop.Name] = [int]$prop.Value }
  }
}

if ($fail -ge ($cats.Count * 2)) { throw "Europe PMC failed for every query; live.js left unchanged." }

$sb = New-Object System.Text.StringBuilder
$stamp = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
[void]$sb.AppendLine("window.LIVE = {")
[void]$sb.AppendLine("  updated: $(Json-String $stamp),")
[void]$sb.AppendLine('  source: "Europe PMC",')
[void]$sb.AppendLine("  citations: {")
$citeKeys = @($citations.Keys)
for ($i = 0; $i -lt $citeKeys.Count; $i++) {
  $comma = if ($i -lt $citeKeys.Count - 1) { "," } else { "" }
  [void]$sb.AppendLine("    $(Json-String $citeKeys[$i]): $($citations[$citeKeys[$i]])$comma")
}
[void]$sb.AppendLine("  },")
[void]$sb.AppendLine("  categories: {")
for ($i = 0; $i -lt $cats.Count; $i++) {
  $c = $cats[$i]
  $comma = if ($i -lt $cats.Count - 1) { "," } else { "" }
  [void]$sb.AppendLine("    $(Json-String $c.id): {")
  [void]$sb.Append("      cited: ")
  Write-Papers $bag[$c.id].cited $sb "      "
  [void]$sb.AppendLine(",")
  [void]$sb.Append("      recent: ")
  Write-Papers $bag[$c.id].recent $sb "      "
  [void]$sb.AppendLine("")
  [void]$sb.AppendLine("    }$comma")
}
[void]$sb.AppendLine("  }")
[void]$sb.AppendLine("};")

$dest = Join-Path $root "data\live.js"
$tmp = Join-Path $root "data\live.js.tmp"
[System.IO.File]::WriteAllText($tmp, $sb.ToString(), $utf8)
Move-Item -Force $tmp $dest

$log = "{0} ok={1} fail={2} citations={3}" -f $stamp, $cats.Count, $fail, $citations.Count
Add-Content -Path (Join-Path $root "data\update-log.txt") -Value $log -Encoding UTF8
Write-Host $log
