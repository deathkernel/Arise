$ErrorActionPreference = "Continue"
Write-Host "ARISE Environment Report" -ForegroundColor Cyan
Write-Host ("Generated: " + (Get-Date -Format o))
Write-Host ("OS: " + [System.Environment]::OSVersion.VersionString)
Write-Host ("Architecture: " + [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture)
$commands = @("git","node","npm","python","py","rustc","cargo","go","javac","dotnet","ruby","R","julia","clang","gcc","docker")
foreach ($name in $commands) {
  $command = Get-Command $name -ErrorAction SilentlyContinue
  if ($command) {
    Write-Host ("{0}: found ({1})" -f $name, $command.Source)
  } else {
    Write-Host ("{0}: optional / not installed" -f $name)
  }
}
