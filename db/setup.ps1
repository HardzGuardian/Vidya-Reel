$ErrorActionPreference="Stop"
Set-Location (Split-Path $PSScriptRoot)
$pgRoot=Split-Path (Split-Path (Get-Command postgres.exe).Source)
$local=Join-Path $PWD ".vr\postgres"
New-Item -ItemType Directory -Force $local | Out-Null
foreach($name in 'bin','share','include','lib'){
    if(!(Test-Path "$local\$name")){Copy-Item -LiteralPath "$pgRoot\$name" -Destination $local -Recurse}
}
if(!(Test-Path "$local\share\extension\vector.control")){
    if(!(Test-Path .vr/pgvector)){
        git clone --depth 1 --branch v0.8.2 https://github.com/pgvector/pgvector.git .vr/pgvector
    }
    if((git -C .vr/pgvector rev-parse HEAD) -ne 'cab9da72c04353f143bb06b42ab70a403daac64a'){throw 'Unexpected pgvector revision'}
    $env:PGROOT=$local
    Push-Location .vr/pgvector
    try {
        cmd.exe /d /c 'call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" && nmake /F Makefile.win install'
        if($LASTEXITCODE){throw 'pgvector compilation failed'}
    }finally{Pop-Location}
}
& "$local\bin\pg_config.exe" --sharedir
