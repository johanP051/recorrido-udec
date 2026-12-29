# Busca los archivos 3D del recorrido anterior en un computador con Windows. Solo lee: no copia, mueve ni borra.
# Uso: clic derecho > "Ejecutar con PowerShell". El resultado queda en el Escritorio, en modelos-encontrados.csv
$nombres = 'Finaluniv*.blend*', '*.blend', '*.blend1', 'webgl-build.*', 'RecorridoVirtualUDEC*', '*.fbx', '*.glb', '*.unity', '*.unitypackage', 'texturedMesh.*', '*.mg'
$salida = Join-Path ([Environment]::GetFolderPath('Desktop')) 'modelos-encontrados.csv'
$discos = Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Free -ne $null }
$hallados = foreach ($disco in $discos) {
  Write-Host "Revisando $($disco.Root) ..."
  Get-ChildItem -Path $disco.Root -Include $nombres -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\(Windows|Program Files|Program Files \(x86\)|node_modules|PackageCache)\\' }
}
$hallados | Sort-Object Length -Descending |
  Select-Object @{n = 'MB'; e = { [math]::Round($_.Length / 1MB, 1) } }, LastWriteTime, FullName |
  Export-Csv -Path $salida -NoTypeInformation -Encoding UTF8
Write-Host "Listo: $(@($hallados).Count) archivos. Lista en $salida"
Read-Host 'Enter para cerrar'
