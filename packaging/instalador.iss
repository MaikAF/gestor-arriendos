; Inno Setup 6 script for Gestor Inmobiliario installer
; Se compila con build.bat (ISCC packaging\instalador.iss). Rutas relativas a esta carpeta.

#define AppVersion "1.0.0"
#define AppId "{{7D3F2A91-5C4E-4B8A-9E61-2F0C8D4B7A13}"

[Setup]
; AppId fijo: permite instalar versiones nuevas encima de la anterior
AppId={#AppId}
AppName=Gestor Inmobiliario
AppVersion={#AppVersion}
AppPublisher=MaikAF
DefaultDirName={autopf}\Gestor Inmobiliario
DefaultGroupName=Gestor Inmobiliario
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=GestorInmobiliario-Setup-{#AppVersion}
SetupIconFile=..\multimedia\icon.ico
UninstallDisplayIcon={app}\GestorInmobiliario.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes

; Se conservan los datos del usuario al desinstalar porque NO hay sección [UninstallDelete]
; Los datos se guardan en %LOCALAPPDATA%\GestorInmobiliario\ (fuera de la carpeta del programa)
; Esto permite reinstalar sin perder información

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear un acceso directo en el escritorio"; GroupDescription: "Accesos directos:"

[Files]
Source: "dist\GestorInmobiliario\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; Licencia del programa y de los componentes de terceros (generada por packaging\licencias_terceros.py)
Source: "..\LICENSE"; DestDir: "{app}"; DestName: "LICENSE.txt"; Flags: ignoreversion
Source: "..\THIRD_PARTY_LICENSES.txt"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Gestor Inmobiliario"; Filename: "{app}\GestorInmobiliario.exe"
Name: "{autodesktop}\Gestor Inmobiliario"; Filename: "{app}\GestorInmobiliario.exe"; Tasks: desktopicon
Name: "{group}\Desinstalar Gestor Inmobiliario"; Filename: "{uninstallexe}"

[Run]
Filename: "{app}\GestorInmobiliario.exe"; Description: "Abrir Gestor Inmobiliario"; Flags: nowait postinstall skipifsilent
