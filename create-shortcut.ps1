$WshShell = New-Object -ComObject WScript.Shell

$ProjectDir = $PSScriptRoot
if (-not $ProjectDir) { $ProjectDir = (Get-Location).Path }
$TargetBat = "$ProjectDir\start-app.bat"
$IconPath = "$ProjectDir\multimedia\icon.ico"

# 1. Crear en el Escritorio de Windows del usuario
$DesktopPath = [Environment]::GetFolderPath("Desktop")
$DesktopShortcut = $WshShell.CreateShortcut("$DesktopPath\Gestor Inmobiliario.lnk")
$DesktopShortcut.TargetPath = $TargetBat
$DesktopShortcut.WorkingDirectory = $ProjectDir
$DesktopShortcut.IconLocation = "$IconPath, 0"
$DesktopShortcut.Description = "Gestor Inmobiliario de Arriendos"
$DesktopShortcut.Save()

# 2. Crear en la carpeta raíz del proyecto
$RootShortcut = $WshShell.CreateShortcut("$ProjectDir\Gestor Inmobiliario.lnk")
$RootShortcut.TargetPath = $TargetBat
$RootShortcut.WorkingDirectory = $ProjectDir
$RootShortcut.IconLocation = "$IconPath, 0"
$RootShortcut.Description = "Gestor Inmobiliario de Arriendos"
$RootShortcut.Save()

Write-Output "Acceso directo creado exitosamente con icon.ico en:"
Write-Output "1. $DesktopPath\Gestor Inmobiliario.lnk"
Write-Output "2. $ProjectDir\Gestor Inmobiliario.lnk"
