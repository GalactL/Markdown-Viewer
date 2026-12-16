Target {{installer_target}}
Unicode {{unicode}}
ManifestDPIAware true
; Add in `dpiAwareness` `PerMonitorV2` to manifest for Windows 10 1607+ (note this should not affect lower versions since they should be able to ignore this and pick up `dpiAware` `true` set by `ManifestDPIAware true`)
; Currently undocumented on NSIS's website but is in the Docs folder of source tree, see
; https://github.com/kichik/nsis/blob/5fc0b87b819a9eec006df4967d08e522ddd651c9/Docs/src/attributes.but#L286-L300
; https://github.com/tauri-apps/tauri/pull/10106
ManifestDPIAwareness PerMonitorV2

!if "{{compression}}" == "none"
  SetCompress off
!else
  ; Set the compression algorithm. We default to LZMA.
  SetCompressor /SOLID "{{compression}}"
!endif

; Keep above !include to stay ahead of any plugin command
; see https://github.com/tauri-apps/tauri/pull/15422#discussion_r3289239624
{{#if signed_plugins_path}}
!addplugindir "{{signed_plugins_path}}"
{{else}}
{{#each additional_plugins_paths}}
!addplugindir "{{this}}"
{{/each}}
{{/if}}

!include MUI2.nsh
!include FileFunc.nsh
!include x64.nsh
!include WordFunc.nsh
!include LogicLib.nsh
!include "FileAssociation.nsh"
!include "Win\COM.nsh"
!include "Win\Propkey.nsh"
!include "Win\RestartManager.nsh"
!include "StrFunc.nsh"
${StrCase}
${StrLoc}

; The tauri directory, i.e. the one holding `tauri.conf.json`. Defined here
; rather than with the other defines below because the installer hooks are
; included on the next line and a hook can only use what is already defined,
; and pointing at a file kept next to the config is what a hook needs it for:
;   !define MUI_UNICON "${TAURIDIR}\nsis\uninstall.ico"
{{#if tauri_dir}}
!define TAURIDIR "{{tauri_dir}}"
{{/if}}

{{#if installer_hooks}}
!include "{{installer_hooks}}"
{{/if}}

!define MANUFACTURER "{{manufacturer}}"
!define PRODUCTNAME "{{product_name}}"
!define VERSION "{{version}}"
!define VERSIONWITHBUILD "{{version_with_build}}"
!define HOMEPAGE "{{homepage}}"
!define INSTALLMODE "{{install_mode}}"
!define LICENSE "{{license}}"
!define INSTALLERICON "{{installer_icon}}"
!define SIDEBARIMAGE "{{sidebar_image}}"
!define HEADERIMAGE "{{header_image}}"
!define UNINSTALLERICON "{{uninstaller_icon}}"
!define UNINSTALLERHEADERIMAGE "{{uninstaller_header_image}}"
!define MAINBINARYNAME "{{main_binary_name}}"
!define MAINBINARYSRCPATH "{{main_binary_path}}"
!define BUNDLEID "{{bundle_id}}"
!define COPYRIGHT "{{copyright}}"
!define OUTFILE "{{out_file}}"
!define ARCH "{{arch}}"
!define ALLOWDOWNGRADES "{{allow_downgrades}}"
!define DISPLAYLANGUAGESELECTOR "{{display_language_selector}}"
!define INSTALLWEBVIEW2MODE "{{install_webview2_mode}}"
!define WEBVIEW2INSTALLERARGS "{{webview2_installer_args}}"
!define WEBVIEW2BOOTSTRAPPERPATH "{{webview2_bootstrapper_path}}"
!define WEBVIEW2INSTALLERPATH "{{webview2_installer_path}}"
!define MINIMUMWEBVIEW2VERSION "{{minimum_webview2_version}}"
!define WINDOWSUNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall"
!define UNINSTKEY "${WINDOWSUNINSTKEY}\${PRODUCTNAME}"
!define MANUKEY "Software\${MANUFACTURER}"
!define MANUPRODUCTKEY "${MANUKEY}\${PRODUCTNAME}"
!define UNINSTALLERSIGNCOMMAND "{{uninstaller_sign_cmd}}"
!define ESTIMATEDSIZE "{{estimated_size}}"
!define STARTMENUFOLDER "{{start_menu_folder}}"

!ifdef TAURIDIR
  !if /FileExists "${TAURIDIR}\windows\installer-gui.exe"
    !define INSTALLER_GUI_EXE "${TAURIDIR}\windows\installer-gui.exe"
  !else if /FileExists "${TAURIDIR}\installer-gui\target\release\installer-gui.exe"
    !define INSTALLER_GUI_EXE "${TAURIDIR}\installer-gui\target\release\installer-gui.exe"
  !endif
!endif

Var UseModernGui
Var GuiAction
Var GuiScope
Var GuiDir
Var GuiLanguage
Var GuiDesktopShortcut
Var GuiStartMenuShortcut
Var GuiRunApp
Var GuiProcessHandle

# additional plugins
;
; Keep above the includes below, they use plugin commands
!addplugindir "${ADDITIONALPLUGINSPATH}"

; Command line flags, set to 1 when the flag was passed to the installer
Var PassiveMode    ; /P
Var UpdateMode     ; /UPDATE
Var NoShortcutMode ; /NS

; Start menu folder picked in the start menu page,
; also used by the uninstaller to find the shortcut to delete
Var AppStartMenuFolder

; Uninstall registry key of a previous WiX installation,
; empty when we are not migrating away from WiX
Var WixUninstallKey

; Install directory of a previous installation, read from the registry
Var PreviousInstallDir

; Main binary name of a previous installation, read from the registry.
; We used to use the product name as main binary name,
; so this is not necessarily `${MAINBINARYNAME}.exe`
Var OldMainBinaryName

; Install directory passed with `/D=`, empty if there is none.
; Kept because `MULTIUSER_INIT` overwrites $INSTDIR when install mode is `both`
Var CmdLineInstallDir

; Version of a previous installation, empty if there is none
Var ExistingVersion

; How ${VERSION} compares to the version of a previous installation,
; 0 if equal, 1 if we are upgrading and -1 if we are downgrading
Var VersionCompareResult

; Macros and variables only, with no instructions and no dependency on installer
; state, so that they stay safe to include from anywhere in a template
!include "console.nsh"
!include "context.nsh"
!include "dpi.nsh"
!include "process.nsh"
!include "shell.nsh"

; Functions built on top of the macros above
!include "shortcuts.nsh"

Name "${PRODUCTNAME}"
BrandingText "${COPYRIGHT}"
OutFile "${OUTFILE}"

; We don't actually use this value as default install path,
; it's just for nsis to append the product name folder in the directory selector
; https://nsis.sourceforge.io/Reference/InstallDir
!define PLACEHOLDER_INSTALL_DIR "placeholder\${PRODUCTNAME}"
InstallDir "${PLACEHOLDER_INSTALL_DIR}"

VIProductVersion "${VERSIONWITHBUILD}"
VIAddVersionKey "ProductName" "${PRODUCTNAME}"
VIAddVersionKey "FileDescription" "${PRODUCTNAME}"
VIAddVersionKey "LegalCopyright" "${COPYRIGHT}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"

; Uninstaller signing command
!if "${UNINSTALLERSIGNCOMMAND}" != ""
  !uninstfinalize '${UNINSTALLERSIGNCOMMAND}'
!endif

; Handle install mode, `perUser`, `perMachine` or `both`
!if "${INSTALLMODE}" == "perMachine"
  RequestExecutionLevel admin
!endif

!if "${INSTALLMODE}" == "currentUser"
  RequestExecutionLevel user
!endif

!if "${INSTALLMODE}" == "both"
  !define MULTIUSER_MUI
  !define MULTIUSER_INSTALLMODE_INSTDIR "${PRODUCTNAME}"
  !define MULTIUSER_INSTALLMODE_COMMANDLINE
  !if "${ARCH}" == "x64"
    !define MULTIUSER_USE_PROGRAMFILES64
  !else if "${ARCH}" == "arm64"
    !define MULTIUSER_USE_PROGRAMFILES64
  !endif
  !define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_KEY "${UNINSTKEY}"
  !define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_VALUENAME "CurrentUser"
  !define MULTIUSER_INSTALLMODEPAGE_SHOWUSERNAME
  !define MULTIUSER_INSTALLMODE_FUNCTION SetMultiUserInstallLocation
  !define MULTIUSER_EXECUTIONLEVEL Highest
  !include MultiUser.nsh
!endif

; Modern dark Markdown Viewer palette (RGB for SetCtlColors, BGR COLORREF for SendMessage)
!define DARK_BG "0x0f172a"
!define DARK_SURFACE "0x1e293b"
!define DARK_TEXT "0xf8fafc"
!define DARK_MUTED "0x94a3b8"
!define DARK_ACCENT "0x38bdf8"
!define DARK_SURFACE_BGR "0x3b291e"
!define DARK_TEXT_BGR "0xfcfaf8"
!define DARK_ACCENT_BGR "0xf8bd38"

!define MUI_BGCOLOR "0f172a"
!define MUI_TEXTCOLOR "f8fafc"
!define MUI_HEADER_TRANSPARENT_TEXT
!define MUI_INSTFILESPAGE_PROGRESSBAR "smooth"
!define MUI_CUSTOMFUNCTION_GUIINIT StyleGUIInit
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.StyleGUIInit
!define MUI_CUSTOMFUNCTION_ABORT CleanupOnUserAbort

; Installer icon, unless an installer hook already defined one
!if "${INSTALLERICON}" != ""
  !ifndef MUI_ICON
    !define MUI_ICON "${INSTALLERICON}"
  !endif
!endif

; Installer sidebar image
!if "${SIDEBARIMAGE}" != ""
  !define MUI_WELCOMEFINISHPAGE_BITMAP "${SIDEBARIMAGE}"
!endif

; Enable header images for installer and uninstaller pages when either image is configured.
!if "${HEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE
!else if "${UNINSTALLERHEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE
!endif

; Installer header image
!if "${HEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE_BITMAP "${HEADERIMAGE}"
!endif

; Uninstaller header image
!if "${UNINSTALLERHEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE_UNBITMAP "${UNINSTALLERHEADERIMAGE}"
!endif

; Uninstaller icon, unless an installer hook already defined one
!if "${UNINSTALLERICON}" != ""
  !ifndef MUI_UNICON
    !define MUI_UNICON "${UNINSTALLERICON}"
  !endif
!endif

; Define registry key to store installer language
!define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
!define MUI_LANGDLL_REGISTRY_KEY "${MANUPRODUCTKEY}"
!define MUI_LANGDLL_REGISTRY_VALUENAME "Installer Language"

; Installer pages, streamlined 2-page flow:
; 1. Install mode (Local / Current user vs Global / All users)
!if "${INSTALLMODE}" == "both"
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW StylePageDark
  !insertmacro MULTIUSER_PAGE_INSTALLMODE
!endif

; 2. License Page (only if defined)
!if "${LICENSE}" != ""
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW StylePageDark
  !insertmacro MUI_PAGE_LICENSE "${LICENSE}"
!endif

; 3. Custom page to ask user if they want to reinstall/uninstall
;    only if a previous installation was detected
!include "pages\reinstall.nsh"
Page custom PageReinstallDark PageLeaveReinstall

; 4. Choose install directory page (Install button directly starts installation)
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!define MUI_PAGE_CUSTOMFUNCTION_SHOW StylePageDark
!insertmacro MUI_PAGE_DIRECTORY

; 5. Start menu shortcut page (only when start_menu_folder is configured)
!if "${STARTMENUFOLDER}" != ""
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW StylePageDark
  !define MUI_STARTMENUPAGE_DEFAULTFOLDER "${STARTMENUFOLDER}"
  !insertmacro MUI_PAGE_STARTMENU Application $AppStartMenuFolder
!endif

; 6. Installation progress page
!define MUI_PAGE_CUSTOMFUNCTION_SHOW StyleInstFilesDark
!insertmacro MUI_PAGE_INSTFILES

; 7. Finish page
;
; Don't auto jump to finish page after installation page,
; because the installation page has useful info that can be used debug any issues with the installer.
!define MUI_FINISHPAGE_NOAUTOCLOSE
; Use show readme button in the finish page as a button create a desktop shortcut
!define MUI_FINISHPAGE_SHOWREADME
!define MUI_FINISHPAGE_SHOWREADME_TEXT "$(createDesktop)"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION CreateOrUpdateDesktopShortcut
; Show run app after installation.
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION RunMainBinary
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!define MUI_PAGE_CUSTOMFUNCTION_SHOW StylePageDark
; Allow hooks to `!undef` or redefine the finish page defines above
!ifmacrodef NSIS_HOOK_PREFINISHPAGE
  !insertmacro NSIS_HOOK_PREFINISHPAGE
!endif
!insertmacro MUI_PAGE_FINISH

Function RunMainBinary
  nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" ""
FunctionEnd

; Uninstaller Pages (single direct dark-themed uninstall flow)
; 1. Confirm uninstall page
!include "pages\uninstall-confirm.nsh"
!define MUI_PAGE_CUSTOMFUNCTION_SHOW un.ConfirmShowDark
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE un.ConfirmLeave
!define MUI_PAGE_CUSTOMFUNCTION_PRE un.SkipIfPassive
!insertmacro MUI_UNPAGE_CONFIRM

; 2. Uninstalling Page
!define MUI_PAGE_CUSTOMFUNCTION_SHOW un.StyleInstFilesDark
!insertmacro MUI_UNPAGE_INSTFILES

;Languages
; PageReinstall reads the misspelled `choowHowToInstall` as a fallback, and makensis warns
; about a language string that is read but never set, so default it to an empty string for
; every language. This runs before the language files are included, so a custom language
; file that only defines the old spelling overrides the default and the fallback shows its
; text. `0` as the language id means the language inserted right above.
; TODO: remove the `choowHowToInstall` fallback in a future major version
{{#each languages}}
!insertmacro MUI_LANGUAGE "{{this}}"
LangString choowHowToInstall 0 ""
{{/each}}
!insertmacro MUI_RESERVEFILE_LANGDLL
{{#each language_files}}
  !include "{{this}}"
{{/each}}

; DLL search-path hardening macro (must run in both .onInit and un.onInit)
!macro HardenDllSearchPath
  ; Restrict DLL search order to System32 (LOAD_LIBRARY_SEARCH_SYSTEM32 = 0x00000800)
  ; Use GetProcAddress so older Windows without KB2533623 never fail.
  System::Call '$SYSDIR\kernel32.dll::GetModuleHandle(t "kernel32.dll") p .r0'
  ${If} $0 != 0
    System::Call '$SYSDIR\kernel32.dll::GetProcAddress(p r0, m "SetDefaultDllDirectories") p .r1'
    ${If} $1 != 0
      System::Call '::$1(i 0x00000800) i .r2'
    ${EndIf}
  ${EndIf}
!macroend

Function .onInit
  !insertmacro HardenDllSearchPath

  ${GetOptions} $CMDLINE "/P" $PassiveMode
  ${IfNot} ${Errors}
    StrCpy $PassiveMode 1
  ${EndIf}

  ${GetOptions} $CMDLINE "/NS" $NoShortcutMode
  ${IfNot} ${Errors}
    StrCpy $NoShortcutMode 1
  ${EndIf}

  ${GetOptions} $CMDLINE "/UPDATE" $UpdateMode
  ${IfNot} ${Errors}
    StrCpy $UpdateMode 1
  ${EndIf}

  !if "${DISPLAYLANGUAGESELECTOR}" == "true"
    !insertmacro MUI_LANGDLL_DISPLAY
  !endif

  !insertmacro SetContext

  ${If} $INSTDIR != "${PLACEHOLDER_INSTALL_DIR}"
    ; Remember the install dir passed with `/D=`,
    ; `MULTIUSER_INIT` overwrites $INSTDIR when install mode is `both`
    StrCpy $CmdLineInstallDir $INSTDIR
  ${Else}
    ; Set default install location
    !if "${INSTALLMODE}" == "perMachine"
      ${If} ${RunningX64}
        !if "${ARCH}" == "x64"
          StrCpy $INSTDIR "$PROGRAMFILES64\${PRODUCTNAME}"
        !else if "${ARCH}" == "arm64"
          StrCpy $INSTDIR "$PROGRAMFILES64\${PRODUCTNAME}"
        !else
          StrCpy $INSTDIR "$PROGRAMFILES32\${PRODUCTNAME}"
        !endif
      ${Else}
        StrCpy $INSTDIR "$PROGRAMFILES\${PRODUCTNAME}"
      ${EndIf}
    !else if "${INSTALLMODE}" == "currentUser"
      StrCpy $INSTDIR "$LOCALAPPDATA\${PRODUCTNAME}"
    !endif

    Call RestorePreviousInstallLocation
  ${EndIf}


  !if "${INSTALLMODE}" == "both"
    !insertmacro MULTIUSER_INIT
  !endif

  Call IsInstDirValid
  Pop $0
  ${If} $0 = 0
    ${If} ${Silent}
      !insertmacro WriteErrorToConsole "Invalid installation directory: $INSTDIR$\n"
    ${Else}
      MessageBox MB_ICONSTOP "Invalid installation directory: $INSTDIR"
    ${EndIf}
    SetErrorLevel 2
    Abort
  ${EndIf}

  ; Abort downgrades if they are disabled, in the modes that skip the reinstall page choice:
  ; silent, passive and update
  !if "${ALLOWDOWNGRADES}" == "false"
  ${If} ${Silent}
  ${OrIf} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
    ; Compare with the same installation the reinstall page would: a WiX one first
    Call FindWixInstall
    ${If} $WixSearchResult != ""
      ReadRegStr $ExistingVersion HKLM "$WixSearchResult" "DisplayVersion"
    ${Else}
      ReadRegStr $ExistingVersion SHCTX "${UNINSTKEY}" "DisplayVersion"
    ${EndIf}
    nsis_tauri_utils::SemverCompare "${VERSION}" $ExistingVersion
    Pop $VersionCompareResult
    ; If downgrading
    ${If} $VersionCompareResult = -1
      ${If} ${Silent}
        !insertmacro WriteErrorToConsole "$(silentDowngrades)"
      ${Else}
        MessageBox MB_ICONSTOP "$(silentDowngrades)"
      ${EndIf}
      Abort
    ${EndIf}
  ${EndIf}
  !endif
FunctionEnd

Function IsInstDirValid
  Push $0
  Push $1
  StrLen $0 $INSTDIR
  ${If} $INSTDIR == ""
  ${OrIf} $INSTDIR == "${PLACEHOLDER_INSTALL_DIR}"
  ${OrIf} $0 <= 3
    Pop $1
    Pop $0
    Push 0
    Return
  ${EndIf}

  ; Require absolute drive-rooted path (e.g. C:\...)
  StrCpy $0 $INSTDIR 2 1
  ${If} $0 != ":\"
    Pop $1
    Pop $0
    Push 0
    Return
  ${EndIf}

  ; Reject unsafe characters and parent-directory traversal
  ${StrLoc} $1 $INSTDIR '"' ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR "<" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR ">" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR "|" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR "*" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR "?" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR ";" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR "&" ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}
  ${StrLoc} $1 $INSTDIR ".." ">"
  ${If} $1 != ""
    Goto invalid_instdir
  ${EndIf}

  Pop $1
  Pop $0
  Push 1
  Return

  invalid_instdir:
  Pop $1
  Pop $0
  Push 0
FunctionEnd

Function .onVerifyInstDir
  Call IsInstDirValid
  Pop $0
  ${If} $0 = 0
    Abort
  ${EndIf}
FunctionEnd

; Sections run in the order they are declared,
; so this has to stay above `Section Install`
!define WEBVIEW2APPGUID "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
!define WEBVIEW2BOOTSTRAPPERURL "https://go.microsoft.com/fwlink/p/?LinkId=2124703"

Var Webview2Version
Var Webview2DownloadResult
Var Webview2InstallExitCode
Var Webview2TempDir
Var Webview2VerifyResult

!if "${INSTALLWEBVIEW2MODE}" != ""
  Var Webview2InstallerPath
!endif

!if "${MINIMUMWEBVIEW2VERSION}" != ""
  Var Webview2VersionCompare
  Var EdgeUpdatePath
!endif

!macro DEFINE_TEMPDIR_FUNCS UNPREFIX
Function ${UNPREFIX}WaitAndCloseGuiProcess
  ${If} $GuiProcessHandle != ""
  ${AndIf} $GuiProcessHandle != 0
    System::Call '$SYSDIR\kernel32.dll::WaitForSingleObject(p $GuiProcessHandle, i 3000)'
    System::Call '$SYSDIR\kernel32.dll::CloseHandle(p $GuiProcessHandle)'
    StrCpy $GuiProcessHandle ""
  ${EndIf}
FunctionEnd

Function ${UNPREFIX}CleanupWebview2TempDir
  ${If} $Webview2TempDir != ""
    RMDir /r "$Webview2TempDir"
    StrCpy $Webview2TempDir ""
  ${EndIf}
FunctionEnd

Function ${UNPREFIX}CreateRestrictedWebview2TempDir
  StrCpy $Webview2TempDir ""
  System::Alloc 16
  Pop $1
  System::Alloc 80
  Pop $2
  ${If} $1 != 0
  ${AndIf} $2 != 0
    System::Call '$SYSDIR\ole32.dll::CoCreateGuid(p r1) i .r0'
    ${If} $0 = 0
      System::Call '$SYSDIR\ole32.dll::StringFromGUID2(p r1, p r2, i 40) i .r3'
      ${If} $3 > 0
        System::Call '*$2(&w40 .r4)'
        StrCpy $Webview2TempDir "$TEMP\mv-wv2-$4"
      ${EndIf}
    ${EndIf}
  ${EndIf}
  ${If} $1 != 0
    System::Free $1
  ${EndIf}
  ${If} $2 != 0
    System::Free $2
  ${EndIf}

  ${If} $Webview2TempDir == ""
    System::Call '$SYSDIR\kernel32.dll::GetCurrentProcessId() i .r0'
    System::Call '$SYSDIR\kernel32.dll::GetTickCount() i .r1'
    StrCpy $Webview2TempDir "$TEMP\mv-wv2-$0-$1"
  ${EndIf}

  ; Protected DACL: SYSTEM, Administrators, and Owner Rights only
  System::Call '$SYSDIR\advapi32.dll::ConvertStringSecurityDescriptorToSecurityDescriptorW(w "D:P(A;OICI;GA;;;SY)(A;OICI;GA;;;BA)(A;OICI;GA;;;OW)", i 1, *p .r2, p 0) i .r0'
  ${If} $0 = 0
  ${OrIf} $2 = 0
    StrCpy $Webview2TempDir ""
    Push 0
    Return
  ${EndIf}

  IntOp $4 3 * ${NSIS_PTR_SIZE}
  ${If} ${NSIS_PTR_SIZE} = 8
    System::Call '*(i $4, i 0, p r2, i 0, i 0) p .r3'
  ${Else}
    System::Call '*(i $4, p r2, i 0) p .r3'
  ${EndIf}
  ${If} $3 = 0
    System::Call '$SYSDIR\kernel32.dll::LocalFree(p r2)'
    StrCpy $Webview2TempDir ""
    Push 0
    Return
  ${EndIf}

  System::Call '$SYSDIR\kernel32.dll::CreateDirectoryW(w "$Webview2TempDir", p r3) i .r0'
  System::Free $3
  System::Call '$SYSDIR\kernel32.dll::LocalFree(p r2)'

  ${If} $0 = 0
    StrCpy $Webview2TempDir ""
    Push 0
    Return
  ${EndIf}

  Push 1
FunctionEnd

!ifdef INSTALLER_GUI_EXE
Function ${UNPREFIX}CreateWebview2DataDir
  ${If} $Webview2TempDir == ""
    Push 0
    Return
  ${EndIf}

  ; Protected DACL: SYSTEM, Administrators, Owner Rights, ALL APPLICATION PACKAGES (AC),
  ; and ALL RESTRICTED APPLICATION PACKAGES (S-1-15-2-2) for elevated WebView2 AppContainer/LPAC child processes
  StrCpy $2 0
  System::Call '$SYSDIR\advapi32.dll::ConvertStringSecurityDescriptorToSecurityDescriptorW(w "D:P(A;OICI;GA;;;SY)(A;OICI;GA;;;BA)(A;OICI;GA;;;OW)(A;OICI;GA;;;AC)(A;OICI;GA;;;S-1-15-2-2)", i 1, *p r2r2, p 0) i .r0'
  ${If} $0 = 0
  ${OrIf} $2 = 0
    ${If} $2 != 0
      System::Call '$SYSDIR\kernel32.dll::LocalFree(p r2)'
    ${EndIf}
    Push 0
    Return
  ${EndIf}

  IntOp $4 3 * ${NSIS_PTR_SIZE}
  ${If} ${NSIS_PTR_SIZE} = 8
    System::Call '*(i $4, i 0, p r2, i 0, i 0) p .r3'
  ${Else}
    System::Call '*(i $4, p r2, i 0) p .r3'
  ${EndIf}
  ${If} $3 = 0
    System::Call '$SYSDIR\kernel32.dll::LocalFree(p r2)'
    Push 0
    Return
  ${EndIf}

  System::Call '$SYSDIR\kernel32.dll::CreateDirectoryW(w "$Webview2TempDir\wv2-data", p r3) i .r0'
  System::Free $3
  System::Call '$SYSDIR\kernel32.dll::LocalFree(p r2)'

  ${If} $0 = 0
    Push 0
    Return
  ${EndIf}

  Push 1
FunctionEnd
!endif
!macroend

!insertmacro DEFINE_TEMPDIR_FUNCS ""
!insertmacro DEFINE_TEMPDIR_FUNCS "un."

!macro TRIM_NEWLINE VAR
  ${Do}
    StrCpy $9 ${VAR} 1 -1
    ${If} $9 == "$\r"
    ${OrIf} $9 == "$\n"
      StrCpy ${VAR} ${VAR} -1
    ${Else}
      ${ExitDo}
    ${EndIf}
  ${Loop}
!macroend

!macro WRITE_GUI_PROGRESS PERCENT STAGE
  ${If} $UseModernGui = 1
  ${AndIf} $Webview2TempDir != ""
    Push $9
    ClearErrors
    FileOpen $9 "$Webview2TempDir\progress.txt" w
    ${If} $9 != ""
      FileWrite $9 "${PERCENT}|${STAGE}"
      FileClose $9
    ${EndIf}
    Pop $9
  ${EndIf}
!macroend

!macro CHECK_AND_CLOSE_APP UNPREFIX PROGRESS_PCT
  nsis_tauri_utils::FindProcess "$INSTDIR\${MAINBINARYNAME}.exe"
  Pop $R0
  ${If} $R0 = 0
    ${If} $UseModernGui = 1
      Delete "$Webview2TempDir\close-app.txt"
      !insertmacro WRITE_GUI_PROGRESS ${PROGRESS_PCT} "confirm_close_app"
      StrCpy $R1 "0"
      ${Do}
        ${If} ${FileExists} "$Webview2TempDir\close-app.txt"
          ClearErrors
          FileOpen $1 "$Webview2TempDir\close-app.txt" r
          ${If} $1 != ""
            FileRead $1 $R1
            FileClose $1
            !insertmacro TRIM_NEWLINE $R1
          ${EndIf}
          ${ExitDo}
        ${EndIf}
        ${If} $GuiProcessHandle != ""
        ${AndIf} $GuiProcessHandle != 0
          System::Call '$SYSDIR\kernel32.dll::WaitForSingleObject(p $GuiProcessHandle, i 50) i .r0'
          ${If} $0 = 0
          ${OrIf} $0 = -1
            ${If} ${FileExists} "$Webview2TempDir\close-app.txt"
              ClearErrors
              FileOpen $1 "$Webview2TempDir\close-app.txt" r
              ${If} $1 != ""
                FileRead $1 $R1
                FileClose $1
                !insertmacro TRIM_NEWLINE $R1
              ${EndIf}
            ${EndIf}
            ${ExitDo}
          ${EndIf}
        ${Else}
          Sleep 50
        ${EndIf}
      ${Loop}
      ${If} $R1 == "1"
        !insertmacro WRITE_GUI_PROGRESS ${PROGRESS_PCT} "closingApp"
        nsis_tauri_utils::KillProcess "$INSTDIR\${MAINBINARYNAME}.exe"
        Pop $R0
        Sleep 300
      ${Else}
        !insertmacro WRITE_GUI_PROGRESS 100 "done"
        Call ${UNPREFIX}WaitAndCloseGuiProcess
        Call ${UNPREFIX}CleanupWebview2TempDir
        Quit
      ${EndIf}
    ${Else}
      nsis_tauri_utils::KillProcess "$INSTDIR\${MAINBINARYNAME}.exe"
      Pop $R0
      Sleep 300
    ${EndIf}
  ${EndIf}
!macroend

Function VerifyWebview2Authenticode
  ; Expects $Webview2InstallerPath to be set; pushes 1 if valid, 0 otherwise
  System::Alloc 16
  Pop $1
  ${If} $1 = 0
    Push 0
    Return
  ${EndIf}

  System::Call '$SYSDIR\ole32.dll::CLSIDFromString(w "{00AAC56B-CD44-11d0-8CC2-00C04FC295EE}", p r1) i .r0'
  ${If} $0 != 0
    System::Free $1
    Push 0
    Return
  ${EndIf}

  IntOp $4 4 * ${NSIS_PTR_SIZE}
  System::Call '*(i $4, w "$Webview2InstallerPath", p 0, p 0) p .r2'
  ${If} $2 = 0
    System::Free $1
    Push 0
    Return
  ${EndIf}

  ${If} ${NSIS_PTR_SIZE} = 8
    StrCpy $4 80
  ${Else}
    StrCpy $4 48
  ${EndIf}

  ; WINTRUST_DATA: WTD_UI_NONE (2), WTD_REVOKE_WHOLECHAIN (1), WTD_CHOICE_FILE (1), WTD_STATEACTION_VERIFY (1)
  System::Call '*(i $4, p 0, p 0, i 2, i 1, i 1, p r2, i 1, p 0, p 0, i 0, i 0) p .r3'
  ${If} $3 = 0
    System::Free $2
    System::Free $1
    Push 0
    Return
  ${EndIf}

  System::Call '$SYSDIR\wintrust.dll::WinVerifyTrust(p -1, p r1, p r3) i .r0'
  ; Close WinVerifyTrust state data (WTD_STATEACTION_CLOSE = 2)
  System::Call '*$3(i, p, p, i, i, i, p, i 2)'
  System::Call '$SYSDIR\wintrust.dll::WinVerifyTrust(p -1, p r1, p r3) i .r5'

  System::Free $3
  System::Free $2
  System::Free $1

  ${If} $0 != 0
    Push 0
    Return
  ${EndIf}

  ; Verify the embedded Authenticode leaf signer certificate belongs to Microsoft Corporation
  Push $R0
  Push $R1
  Push $R2

  StrCpy $R2 0 ; result: 0 = fail, 1 = pass
  StrCpy $4 0  ; HCERTSTORE
  StrCpy $5 0  ; HCRYPTMSG
  StrCpy $6 0  ; PCMSG_SIGNER_INFO buffer
  StrCpy $9 0  ; PCERT_INFO buffer
  StrCpy $R0 0 ; PCCERT_CONTEXT

  ; CERT_QUERY_OBJECT_FILE (1), CERT_QUERY_CONTENT_FLAG_PKCS7_SIGNED_EMBED (0x400), CERT_QUERY_FORMAT_FLAG_BINARY (2)
  System::Call '$SYSDIR\crypt32.dll::CryptQueryObject(i 1, w "$Webview2InstallerPath", i 0x400, i 2, i 0, p 0, p 0, p 0, *p r4r4, *p r5r5, p 0) i .r0'
  ${If} $0 != 0
  ${AndIf} $4 != 0
  ${AndIf} $5 != 0
    ; Query required buffer size for CMSG_SIGNER_INFO_PARAM (6), signer index 0
    StrCpy $7 0
    System::Call '$SYSDIR\crypt32.dll::CryptMsgGetParam(p r5, i 6, i 0, p 0, *i r7r7) i .r0'
    ${If} $0 != 0
    ${AndIf} $7 >= 40
      System::Alloc $7
      Pop $6
      ${If} $6 != 0
        System::Call '$SYSDIR\crypt32.dll::CryptMsgGetParam(p r5, i 6, i 0, p r6, *i r7r7) i .r0'
        ${If} $0 != 0
          ; Extract Issuer (cbData, pbData) and SerialNumber (cbData, pbData) from CMSG_SIGNER_INFO.
          ; NSIS System::Call packs lowercase i/p with no automatic alignment padding, so branch on pointer size.
          ${If} ${NSIS_PTR_SIZE} = 8
            System::Call '*$6(i, i, i .r1, i, p .r2, i .r3, i, p .r8)'
          ${Else}
            System::Call '*$6(i, i .r1, p .r2, i .r3, p .r8)'
          ${EndIf}
          ${If} $1 > 0
          ${AndIf} $2 != 0
          ${AndIf} $3 > 0
          ${AndIf} $8 != 0
            ; Allocate zero-initialized CERT_INFO (112 bytes on x86, 208 bytes on x64) and populate SerialNumber + Issuer
            System::Alloc 208
            Pop $9
            ${If} $9 != 0
              ${If} ${NSIS_PTR_SIZE} = 8
                System::Call '*$9(i 0, i 0, i r3, i 0, p r8, p 0, i 0, i 0, p 0, i r1, i 0, p r2)'
              ${Else}
                System::Call '*$9(i 0, i r3, p r8, p 0, i 0, p 0, i r1, p r2)'
              ${EndIf}
              ; Locate the actual leaf signer certificate in the embedded store by Issuer + SerialNumber
              ; X509_ASN_ENCODING | PKCS_7_ASN_ENCODING = 0x00010001, CERT_FIND_SUBJECT_CERT = 0x000B0000
              System::Call '$SYSDIR\crypt32.dll::CertFindCertificateInStore(p r4, i 0x00010001, i 0, i 0x000B0000, p r9, p 0) p .R0'
              ${If} $R0 != 0
                ; CERT_NAME_SIMPLE_DISPLAY_TYPE = 4
                StrCpy $R1 ""
                System::Call '$SYSDIR\crypt32.dll::CertGetNameStringW(p R0, i 4, i 0, p 0, w .R1, i 256) i .r0'
                ${If} $0 > 1
                ${AndIf} $R1 == "Microsoft Corporation"
                  StrCpy $R2 1
                ${EndIf}
              ${EndIf}
            ${EndIf}
          ${EndIf}
        ${EndIf}
      ${EndIf}
    ${EndIf}
  ${EndIf}

  ; Cleanup all handles and buffers on every exit path
  ${If} $R0 != 0
    System::Call '$SYSDIR\crypt32.dll::CertFreeCertificateContext(p R0)'
  ${EndIf}
  ${If} $9 != 0
    System::Free $9
  ${EndIf}
  ${If} $6 != 0
    System::Free $6
  ${EndIf}
  ${If} $5 != 0
    System::Call '$SYSDIR\crypt32.dll::CryptMsgClose(p r5)'
  ${EndIf}
  ${If} $4 != 0
    System::Call '$SYSDIR\crypt32.dll::CertCloseStore(p r4, i 0)'
  ${EndIf}

  StrCpy $0 $R2
  Pop $R2
  Pop $R1
  Pop $R0
  Push $0
FunctionEnd

Section WebView2
  StrCpy $Webview2DownloadResult ""
  StrCpy $Webview2InstallExitCode ""
  ${If} $UseModernGui <> 1
    StrCpy $Webview2TempDir ""
  ${EndIf}

  ${If} ${RunningX64}
    ReadRegStr $Webview2Version HKLM "SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\${WEBVIEW2APPGUID}" "pv"
  ${Else}
    ReadRegStr $Webview2Version HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\${WEBVIEW2APPGUID}" "pv"
  ${EndIf}
  ${If} $Webview2Version == ""
    ReadRegStr $Webview2Version HKCU "SOFTWARE\Microsoft\EdgeUpdate\Clients\${WEBVIEW2APPGUID}" "pv"
  ${EndIf}

  ${If} $Webview2Version == ""
    ${If} $UpdateMode <> 1
      !if "${INSTALLWEBVIEW2MODE}" == "downloadBootstrapper"
        ; Verify HTTPS scheme before downloading
        StrCpy $0 "${WEBVIEW2BOOTSTRAPPERURL}" 8
        ${If} $0 != "https://"
          Abort "$(webview2AbortError)"
        ${EndIf}

        Call CreateRestrictedWebview2TempDir
        Pop $0
        ${If} $0 = 0
          Abort "$(webview2AbortError)"
        ${EndIf}

        StrCpy $Webview2InstallerPath "$Webview2TempDir\MicrosoftEdgeWebview2Setup.exe"
        DetailPrint "$(webview2Downloading)"
        System::Call '$SYSDIR\wininet.dll::DeleteUrlCacheEntryW(w "${WEBVIEW2BOOTSTRAPPERURL}")'
        System::Call '$SYSDIR\urlmon.dll::URLDownloadToFileW(p 0, w "${WEBVIEW2BOOTSTRAPPERURL}", w "$Webview2InstallerPath", i 0, p 0) i .r0'
        ${If} $0 = 0
          StrCpy $Webview2DownloadResult "success"
          DetailPrint "$(webview2DownloadSuccess)"
        ${Else}
          IntFmt $Webview2DownloadResult "0x%08X" $0
          DetailPrint "$(webview2DownloadError)"
          Call CleanupWebview2TempDir
          Abort "$(webview2AbortError)"
        ${EndIf}

        Call VerifyWebview2Authenticode
        Pop $Webview2VerifyResult
        ${If} $Webview2VerifyResult <> 1
          DetailPrint "Error: WebView2 bootstrapper Authenticode signature verification failed."
          Call CleanupWebview2TempDir
          Abort "$(webview2AbortError)"
        ${EndIf}
      !else if "${INSTALLWEBVIEW2MODE}" == "embedBootstrapper"
        Call CreateRestrictedWebview2TempDir
        Pop $0
        ${If} $0 = 0
          Abort "$(webview2AbortError)"
        ${EndIf}
        StrCpy $Webview2InstallerPath "$Webview2TempDir\MicrosoftEdgeWebview2Setup.exe"
        File "/oname=$Webview2InstallerPath" "${WEBVIEW2BOOTSTRAPPERPATH}"
      !else if "${INSTALLWEBVIEW2MODE}" == "offlineInstaller"
        Call CreateRestrictedWebview2TempDir
        Pop $0
        ${If} $0 = 0
          Abort "$(webview2AbortError)"
        ${EndIf}
        StrCpy $Webview2InstallerPath "$Webview2TempDir\MicrosoftEdgeWebView2RuntimeInstaller.exe"
        File "/oname=$Webview2InstallerPath" "${WEBVIEW2INSTALLERPATH}"
      !endif

      !if "${INSTALLWEBVIEW2MODE}" != ""
        DetailPrint "$(installingWebview2)"
        ExecWait '"$Webview2InstallerPath" ${WEBVIEW2INSTALLERARGS} /install' $Webview2InstallExitCode
        Call CleanupWebview2TempDir
        StrCpy $1 "$Webview2InstallExitCode"
        ${If} $Webview2InstallExitCode = 0
          DetailPrint "$(webview2InstallSuccess)"
        ${Else}
          DetailPrint "$(webview2InstallError)"
          Abort "$(webview2AbortError)"
        ${EndIf}
      !endif
    ${EndIf}
  ${Else}
    !if "${MINIMUMWEBVIEW2VERSION}" != ""
      ${VersionCompare} "${MINIMUMWEBVIEW2VERSION}" "$Webview2Version" $Webview2VersionCompare
      ${If} $Webview2VersionCompare = 1
        update_webview:
          DetailPrint "$(installingWebview2)"
          ${If} ${RunningX64}
            ReadRegStr $EdgeUpdatePath HKLM "SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate" "path"
          ${Else}
            ReadRegStr $EdgeUpdatePath HKLM "SOFTWARE\Microsoft\EdgeUpdate" "path"
          ${EndIf}
          !if "${INSTALLMODE}" == "both"
            ${If} $EdgeUpdatePath == ""
            ${AndIf} $MultiUser.InstallMode != "AllUsers"
              ReadRegStr $EdgeUpdatePath HKCU "SOFTWARE\Microsoft\EdgeUpdate" "path"
            ${EndIf}
          !else if "${INSTALLMODE}" != "perMachine"
            ${If} $EdgeUpdatePath == ""
              ReadRegStr $EdgeUpdatePath HKCU "SOFTWARE\Microsoft\EdgeUpdate" "path"
            ${EndIf}
          !endif
          ${If} $EdgeUpdatePath != ""
            ExecWait '"$EdgeUpdatePath" /install appguid=${WEBVIEW2APPGUID}&needsadmin=true' $Webview2InstallExitCode
            StrCpy $1 "$Webview2InstallExitCode"
            ${If} $Webview2InstallExitCode = 0
              DetailPrint "$(webview2InstallSuccess)"
            ${Else}
              MessageBox MB_ICONEXCLAMATION|MB_ABORTRETRYIGNORE "$(webview2InstallError)" IDIGNORE ignore IDRETRY update_webview
              Quit
              ignore:
            ${EndIf}
          ${EndIf}
      ${EndIf}
    !endif
  ${EndIf}
SectionEnd

; Size of the installation in KB and the amount of files and directories
; it contains, only the size is used but `${GetSize}` needs all three
Var InstalledSize
Var InstalledFileCount
Var InstalledDirCount

Section Install
  SetOutPath $INSTDIR
  !insertmacro WRITE_GUI_PROGRESS 15 "preparing"

  !ifmacrodef NSIS_HOOK_PREINSTALL
    !insertmacro NSIS_HOOK_PREINSTALL
  !endif

  !insertmacro CHECK_AND_CLOSE_APP "" 15

  ; Copy main executable
  File "${MAINBINARYSRCPATH}"

  ; Copy resources
  {{#each resources_dirs}}
    CreateDirectory "$INSTDIR\\{{this}}"
  {{/each}}
  {{#each resources}}
    File /a "/oname={{this.[1]}}" "{{no-escape @key}}"
  {{/each}}

  ; Copy external binaries
  {{#each binaries}}
    File /a "/oname={{this}}" "{{no-escape @key}}"
  {{/each}}

  !insertmacro WRITE_GUI_PROGRESS 45 "extracting"

  ; Create file associations
  {{#each file_associations as |association| ~}}
    {{#each association.ext as |ext| ~}}
       !insertmacro APP_ASSOCIATE "{{ext}}" "{{or association.name ext}}" "{{association-description association.description ext}}" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0" "Open with ${PRODUCTNAME}" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
    {{/each}}
  {{/each}}

  ; Register deep links
  {{#each deep_link_protocols as |protocol| ~}}
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}" "URL Protocol" ""
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}" "" "URL:${BUNDLEID} protocol"
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}\DefaultIcon" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}\shell\open\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
  {{/each}}

  ; Create uninstaller
  WriteUninstaller "$INSTDIR\uninstall.exe"

  ; Save $INSTDIR in registry for future installations
  WriteRegStr SHCTX "${MANUPRODUCTKEY}" "" $INSTDIR

  !if "${INSTALLMODE}" == "both"
    ; Save install mode to be selected by default for the next installation such as updating
    ; or when uninstalling
    WriteRegStr SHCTX "${UNINSTKEY}" $MultiUser.InstallMode 1
  !endif

  ; Remove old main binary if it doesn't match new main binary name
  ReadRegStr $OldMainBinaryName SHCTX "${UNINSTKEY}" "MainBinaryName"
  ${If} $OldMainBinaryName != ""
  ${AndIf} $OldMainBinaryName != "${MAINBINARYNAME}.exe"
    Delete "$INSTDIR\$OldMainBinaryName"
  ${EndIf}

  ; Save current MAINBINARYNAME for future updates
  WriteRegStr SHCTX "${UNINSTKEY}" "MainBinaryName" "${MAINBINARYNAME}.exe"

  ; Registry information for add/remove programs
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayName" "${PRODUCTNAME}"
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayIcon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\""
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr SHCTX "${UNINSTKEY}" "Publisher" "${MANUFACTURER}"
  WriteRegStr SHCTX "${UNINSTKEY}" "InstallLocation" "$\"$INSTDIR$\""
  WriteRegStr SHCTX "${UNINSTKEY}" "UninstallString" "$\"$INSTDIR\uninstall.exe$\""
  WriteRegStr SHCTX "${UNINSTKEY}" "QuietUninstallString" "$\"$INSTDIR\uninstall.exe$\" /S"
  WriteRegDWORD SHCTX "${UNINSTKEY}" "NoModify" "1"
  WriteRegDWORD SHCTX "${UNINSTKEY}" "NoRepair" "1"

  ${GetSize} "$INSTDIR" "/M=uninstall.exe /S=0K /G=0" $InstalledSize $InstalledFileCount $InstalledDirCount
  IntOp $InstalledSize $InstalledSize + ${ESTIMATEDSIZE}
  IntFmt $InstalledSize "0x%08X" $InstalledSize
  WriteRegDWORD SHCTX "${UNINSTKEY}" "EstimatedSize" "$InstalledSize"

  !if "${HOMEPAGE}" != ""
    WriteRegStr SHCTX "${UNINSTKEY}" "URLInfoAbout" "${HOMEPAGE}"
    WriteRegStr SHCTX "${UNINSTKEY}" "URLUpdateInfo" "${HOMEPAGE}"
    WriteRegStr SHCTX "${UNINSTKEY}" "HelpLink" "${HOMEPAGE}"
  !endif

  ; Persist chosen installer language for Markdown Viewer first-launch detection
  ${If} $GuiLanguage == "en"
  ${OrIf} $GuiLanguage == "fr"
  ${OrIf} $GuiLanguage == "de"
  ${OrIf} $GuiLanguage == "es"
  ${OrIf} $GuiLanguage == "pl"
  ${OrIf} $GuiLanguage == "it"
  ${OrIf} $GuiLanguage == "pt"
  ${OrIf} $GuiLanguage == "nl"
    !if "${INSTALLMODE}" == "both"
      ${If} $MultiUser.InstallMode == "AllUsers"
        StrCpy $0 "$APPDATA\${BUNDLEID}"
      ${Else}
        StrCpy $0 "$LOCALAPPDATA\${BUNDLEID}"
      ${EndIf}
    !else if "${INSTALLMODE}" == "perMachine"
      StrCpy $0 "$APPDATA\${BUNDLEID}"
    !else
      StrCpy $0 "$LOCALAPPDATA\${BUNDLEID}"
    !endif
    CreateDirectory "$0"
    FileOpen $1 "$0\install-language.txt" w
    ${If} $1 != ""
      FileWrite $1 "$GuiLanguage"
      FileClose $1
    ${EndIf}
  ${EndIf}

  !insertmacro WRITE_GUI_PROGRESS 75 "shortcuts"

  ; Create start menu shortcut
  ${If} $UseModernGui <> 1
  ${OrIf} $GuiStartMenuShortcut == "1"
    !if "${STARTMENUFOLDER}" != ""
      !insertmacro MUI_STARTMENU_WRITE_BEGIN Application
        Call CreateOrUpdateStartMenuShortcut
      !insertmacro MUI_STARTMENU_WRITE_END
    !else
      StrCpy $AppStartMenuFolder ""
      Call CreateOrUpdateStartMenuShortcut
    !endif
  ${EndIf}

  ; Create desktop shortcut for silent/passive installers or when checked in modern GUI
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    Call CreateOrUpdateDesktopShortcut
  ${ElseIf} $UseModernGui = 1
  ${AndIf} $GuiDesktopShortcut == "1"
    Call CreateOrUpdateDesktopShortcut
  ${EndIf}

  !insertmacro WRITE_GUI_PROGRESS 95 "finalizing"

  !ifmacrodef NSIS_HOOK_POSTINSTALL
    !insertmacro NSIS_HOOK_POSTINSTALL
  !endif

  ${If} $UseModernGui = 1
    !insertmacro WRITE_GUI_PROGRESS 100 "done"
    Call WaitAndCloseGuiProcess
    Call CleanupWebview2TempDir
  ${EndIf}

  ; Auto close this page for passive mode or modern WebView2 GUI
  ${If} $PassiveMode = 1
  ${OrIf} $UseModernGui = 1
    SetAutoClose true
  ${EndIf}
SectionEnd

; Arguments passed with the `/ARGS` flag,
; forwarded to the app when it is started by the installer
Var LaunchArgs

Function .onInstSuccess
  Call WaitAndCloseGuiProcess
  Call CleanupWebview2TempDir
  ; Check for `/R` flag only in silent and passive installers because
  ; GUI installer has a toggle for the user to (re)start the app
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    ${GetOptions} $CMDLINE "/R" $LaunchArgs
    ${IfNot} ${Errors}
      ${GetOptions} $CMDLINE "/ARGS" $LaunchArgs
      nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" "$LaunchArgs"
    ${EndIf}
  ${ElseIf} $UseModernGui = 1
  ${AndIf} $GuiRunApp == "1"
    nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" ""
  ${EndIf}
FunctionEnd

Function .onInstFailed
  ${If} $UseModernGui = 1
    !insertmacro WRITE_GUI_PROGRESS 100 "done"
  ${EndIf}
  Call WaitAndCloseGuiProcess
  Call CleanupWebview2TempDir
FunctionEnd

Function CleanupOnUserAbort
  ${If} $UseModernGui = 1
    !insertmacro WRITE_GUI_PROGRESS 100 "done"
  ${EndIf}
  Call WaitAndCloseGuiProcess
  Call CleanupWebview2TempDir
FunctionEnd

Function un.onInit
  !insertmacro HardenDllSearchPath
  !insertmacro SetContext

  !if "${INSTALLMODE}" == "both"
    !insertmacro MULTIUSER_UNINIT
  !endif

  !insertmacro MUI_UNGETLANGUAGE

  ${GetOptions} $CMDLINE "/P" $PassiveMode
  ${IfNot} ${Errors}
    StrCpy $PassiveMode 1
  ${EndIf}

  ${GetOptions} $CMDLINE "/UPDATE" $UpdateMode
  ${IfNot} ${Errors}
    StrCpy $UpdateMode 1
  ${EndIf}

  ; Delete app data without user interaction (e.g. in silent or passive mode),
  ; also pre-checks the `Delete app data` check box in interactive mode
  ${GetOptions} $CMDLINE "/DELETEAPPDATA" $DeleteAppDataCheckboxState
  ${IfNot} ${Errors}
    StrCpy $DeleteAppDataCheckboxState 1
  ${EndIf}
FunctionEnd

{{#if deep_link_protocols}}
; Command a deep link protocol is registered to open,
; used to check whether the protocol belongs to this app
Var DeepLinkCommand
{{/if}}

Section Uninstall
  !insertmacro WRITE_GUI_PROGRESS 20 "closingApp"

  !ifmacrodef NSIS_HOOK_PREUNINSTALL
    !insertmacro NSIS_HOOK_PREUNINSTALL
  !endif

  !insertmacro CHECK_AND_CLOSE_APP "un." 20

  !insertmacro WRITE_GUI_PROGRESS 55 "removingFiles"

  ; Delete the app directory and its content from disk
  ; Copy main executable
  Delete "$INSTDIR\${MAINBINARYNAME}.exe"

  ; Delete resources
  {{#each resources}}
    Delete "$INSTDIR\\{{this.[1]}}"
  {{/each}}

  ; Delete external binaries
  {{#each binaries}}
    Delete "$INSTDIR\\{{this}}"
  {{/each}}

  ; Delete app associations
  {{#each file_associations as |association| ~}}
    {{#each association.ext as |ext| ~}}
      !insertmacro APP_UNASSOCIATE "{{ext}}" "{{or association.name ext}}"
    {{/each}}
  {{/each}}

  ; Delete deep links
  {{#each deep_link_protocols as |protocol| ~}}
    ReadRegStr $DeepLinkCommand SHCTX "Software\Classes\\{{protocol}}\shell\open\command" ""
    ${If} $DeepLinkCommand == "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
      DeleteRegKey SHCTX "Software\Classes\\{{protocol}}"
    ${EndIf}
  {{/each}}


  ; Delete uninstaller
  Delete "$INSTDIR\uninstall.exe"

  {{#each resources_ancestors}}
  RMDir /REBOOTOK "$INSTDIR\\{{this}}"
  {{/each}}
  RMDir "$INSTDIR"

  !insertmacro WRITE_GUI_PROGRESS 85 "removingShortcuts"

  ; Remove shortcuts if not updating
  ${If} $UpdateMode <> 1
    !insertmacro DeleteAppUserModelId

    ; Remove start menu shortcut
    !if "${STARTMENUFOLDER}" != ""
      !insertmacro MUI_STARTMENU_GETFOLDER Application $AppStartMenuFolder
      !insertmacro IsShortcutTarget "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      Pop $ShortcutTargetMatches
      ${If} $ShortcutTargetMatches = 1
        !insertmacro UnpinShortcut "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk"
        Delete "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk"
        RMDir "$SMPROGRAMS\$AppStartMenuFolder"
      ${EndIf}
    !endif
    !insertmacro IsShortcutTarget "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro UnpinShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk"
      Delete "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    ${EndIf}

    ; Remove desktop shortcuts
    !insertmacro IsShortcutTarget "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro UnpinShortcut "$DESKTOP\${PRODUCTNAME}.lnk"
      Delete "$DESKTOP\${PRODUCTNAME}.lnk"
    ${EndIf}
  ${EndIf}

  ; Remove registry information for add/remove programs
  !if "${INSTALLMODE}" == "both"
    DeleteRegKey SHCTX "${UNINSTKEY}"
  !else if "${INSTALLMODE}" == "perMachine"
    DeleteRegKey HKLM "${UNINSTKEY}"
  !else
    DeleteRegKey HKCU "${UNINSTKEY}"
  !endif

  ; Removes the Autostart entry for ${PRODUCTNAME} from the HKCU Run key if it exists.
  ; This ensures the program does not launch automatically after uninstallation if it exists.
  ; If it doesn't exist, it does nothing.
  ; We do this when not updating (to preserve the registry value on updates)
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${PRODUCTNAME}"
  ${EndIf}

  ; Delete app data if the checkbox is selected
  ; and if not updating
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    ; Clear the install location $INSTDIR from registry
    DeleteRegKey SHCTX "${MANUPRODUCTKEY}"
    DeleteRegKey /ifempty SHCTX "${MANUKEY}"

    ; Clear the install language from registry
    DeleteRegValue HKCU "${MANUPRODUCTKEY}" "Installer Language"
    DeleteRegKey /ifempty HKCU "${MANUPRODUCTKEY}"
    DeleteRegKey /ifempty HKCU "${MANUKEY}"

    SetShellVarContext current
    RmDir /r "$APPDATA\${BUNDLEID}"
    RmDir /r "$LOCALAPPDATA\${BUNDLEID}"
  ${EndIf}

  !ifmacrodef NSIS_HOOK_POSTUNINSTALL
    !insertmacro NSIS_HOOK_POSTUNINSTALL
  !endif

  ${If} $UseModernGui = 1
    !insertmacro WRITE_GUI_PROGRESS 100 "done"
    Call un.WaitAndCloseGuiProcess
    Call un.CleanupWebview2TempDir
  ${EndIf}

  ; Auto close if passive mode, updating, or modern WebView2 GUI
  ${If} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
  ${OrIf} $UseModernGui = 1
    SetAutoClose true
  ${EndIf}
SectionEnd

Function un.onUninstFailed
  ${If} $UseModernGui = 1
    !insertmacro WRITE_GUI_PROGRESS 100 "done"
  ${EndIf}
  Call un.WaitAndCloseGuiProcess
  Call un.CleanupWebview2TempDir
FunctionEnd

!if "${INSTALLMODE}" == "both"
Function SetMultiUserInstallLocation
  ; MultiUser defaults to the installer's Program Files folder. Use the app's
  ; architecture when a native x64 installer contains a 32-bit application.
  !if "${ARCH}" == "x86"
    ${If} $MultiUser.InstallMode == "AllUsers"
      StrCpy $INSTDIR "$PROGRAMFILES32\${PRODUCTNAME}"
    ${EndIf}
  !endif

  Call RestorePreviousInstallLocation
FunctionEnd
!endif

Function RestorePreviousInstallLocation
  ; Install dir passed with `/D=` takes precedence
  ${If} $CmdLineInstallDir != ""
    StrCpy $INSTDIR $CmdLineInstallDir
    Return
  ${EndIf}

  ReadRegStr $PreviousInstallDir SHCTX "${MANUPRODUCTKEY}" ""
  StrCmp $PreviousInstallDir "" +2 0
    StrCpy $INSTDIR $PreviousInstallDir
FunctionEnd

Function Skip
  Abort
FunctionEnd

Function SkipIfPassive
  ${IfThen} $PassiveMode = 1 ${|} Abort ${|}
  ${IfThen} $UseModernGui = 1 ${|} Abort ${|}
FunctionEnd
Function un.SkipIfPassive
  ${IfThen} $PassiveMode = 1 ${|} Abort ${|}
  ${IfThen} $UseModernGui = 1 ${|} Abort ${|}
FunctionEnd

!macro PARSE_GUI_RESPONSE
  StrCpy $GuiAction ""
  StrCpy $GuiScope ""
  StrCpy $GuiDir ""
  StrCpy $GuiLanguage ""
  StrCpy $GuiDesktopShortcut "1"
  StrCpy $GuiStartMenuShortcut "1"
  StrCpy $GuiRunApp "1"
  ClearErrors
  FileOpen $1 "$Webview2TempDir\response.txt" r
  ${If} $1 != ""
    ${Do}
      FileRead $1 $2
      ${If} ${Errors}
        ${ExitDo}
      ${EndIf}
      !insertmacro TRIM_NEWLINE $2
      StrCpy $3 $2 7
      ${If} $3 == "action="
        StrCpy $GuiAction $2 "" 7
      ${Else}
        StrCpy $3 $2 6
        ${If} $3 == "scope="
          StrCpy $GuiScope $2 "" 6
        ${Else}
          StrCpy $3 $2 4
          ${If} $3 == "dir="
            StrCpy $GuiDir $2 "" 4
          ${Else}
            StrCpy $3 $2 9
            ${If} $3 == "language="
              StrCpy $GuiLanguage $2 "" 9
            ${Else}
              StrCpy $3 $2 17
              ${If} $3 == "desktop_shortcut="
                StrCpy $GuiDesktopShortcut $2 "" 17
              ${Else}
                StrCpy $3 $2 19
                ${If} $3 == "startmenu_shortcut="
                  StrCpy $GuiStartMenuShortcut $2 "" 19
                ${Else}
                  StrCpy $3 $2 8
                  ${If} $3 == "run_app="
                    StrCpy $GuiRunApp $2 "" 8
                  ${EndIf}
                ${EndIf}
              ${EndIf}
            ${EndIf}
          ${EndIf}
        ${EndIf}
      ${EndIf}
    ${Loop}
    FileClose $1
  ${EndIf}
!macroend

; Dark theme styling helpers (installer & uninstaller)
!macro RESTORE_HWNDPARENT_TASKBAR
  System::Call '$SYSDIR\user32.dll::GetWindowLongW(p $HWNDPARENT, i -20) i .r0'
  IntOp $0 $0 & 0xFFFFFF7F
  IntOp $0 $0 | 0x00040000
  System::Call '$SYSDIR\user32.dll::SetWindowLongW(p $HWNDPARENT, i -20, i r0)'
  System::Call '$SYSDIR\user32.dll::SetWindowPos(p $HWNDPARENT, p 0, i 100, i 100, i 0, i 0, i 0x0015)'
!macroend

!macro DEFINE_DARK_STYLE_FUNCS UNPREFIX
Function ${UNPREFIX}StyleGUIInit
  ${If} ${Silent}
    Return
  ${EndIf}
  StrCpy $UseModernGui 0
!ifdef INSTALLER_GUI_EXE
  ${If} $PassiveMode <> 1
  ${AndIf} $UpdateMode <> 1
    ShowWindow $HWNDPARENT 0
    System::Call '$SYSDIR\user32.dll::GetWindowLongW(p $HWNDPARENT, i -20) i .r0'
    IntOp $0 $0 | 0x00000080
    IntOp $0 $0 & 0xFFFBFFFF
    System::Call '$SYSDIR\user32.dll::SetWindowLongW(p $HWNDPARENT, i -20, i r0)'
    System::Call '$SYSDIR\user32.dll::SetWindowPos(p $HWNDPARENT, p 0, i -32000, i -32000, i 0, i 0, i 0x0015)'
    Call ${UNPREFIX}CreateRestrictedWebview2TempDir
    Pop $0
    ${If} $0 = 1
      Call ${UNPREFIX}CreateWebview2DataDir
      Pop $0
    ${EndIf}
    ${If} $0 = 1
      File "/oname=$Webview2TempDir\installer-gui.exe" "${INSTALLER_GUI_EXE}"
      !if "${UNPREFIX}" == "un."
        StrCpy $8 ""
        ClearErrors
        FileOpen $1 "$LOCALAPPDATA\${BUNDLEID}\install-language.txt" r
        ${If} $1 == ""
          ClearErrors
          FileOpen $1 "$APPDATA\${BUNDLEID}\install-language.txt" r
        ${EndIf}
        ${If} $1 != ""
          FileRead $1 $8
          FileClose $1
          !insertmacro TRIM_NEWLINE $8
        ${EndIf}
        System::Call '$SYSDIR\kernel32.dll::GetCurrentProcessId() i .r1'
        ${If} $8 == "en"
        ${OrIf} $8 == "fr"
        ${OrIf} $8 == "de"
        ${OrIf} $8 == "es"
        ${OrIf} $8 == "pl"
        ${OrIf} $8 == "it"
        ${OrIf} $8 == "pt"
        ${OrIf} $8 == "nl"
          StrCpy $9 '"$Webview2TempDir\installer-gui.exe" --mode uninstall --version "${VERSION}" --default-user-dir "$INSTDIR" --default-all-dir "$INSTDIR" --language "$8" --parent-pid $1 --response-file "$Webview2TempDir\response.txt" --progress-file "$Webview2TempDir\progress.txt" --webview-data-dir "$Webview2TempDir\wv2-data"'
        ${Else}
          StrCpy $9 '"$Webview2TempDir\installer-gui.exe" --mode uninstall --version "${VERSION}" --default-user-dir "$INSTDIR" --default-all-dir "$INSTDIR" --parent-pid $1 --response-file "$Webview2TempDir\response.txt" --progress-file "$Webview2TempDir\progress.txt" --webview-data-dir "$Webview2TempDir\wv2-data"'
        ${EndIf}
      !else
        StrCpy $8 "current"
        !if "${INSTALLMODE}" == "both"
          ${If} $MultiUser.InstallMode == "AllUsers"
            StrCpy $8 "all"
          ${EndIf}
        !else if "${INSTALLMODE}" == "perMachine"
          StrCpy $8 "all"
        !endif
        ${If} ${RunningX64}
          StrCpy $7 "$PROGRAMFILES64\${PRODUCTNAME}"
        ${Else}
          StrCpy $7 "$PROGRAMFILES32\${PRODUCTNAME}"
        ${EndIf}
        System::Call '$SYSDIR\kernel32.dll::GetCurrentProcessId() i .r1'
        StrCpy $9 '"$Webview2TempDir\installer-gui.exe" --mode install --version "${VERSION}" --default-user-dir "$LOCALAPPDATA\${PRODUCTNAME}" --default-all-dir "$7" --default-scope "$8" --parent-pid $1 --response-file "$Webview2TempDir\response.txt" --progress-file "$Webview2TempDir\progress.txt" --webview-data-dir "$Webview2TempDir\wv2-data"'
      !endif
      StrCpy $GuiProcessHandle ""
      ${If} ${NSIS_PTR_SIZE} = 8
        StrCpy $4 104
      ${Else}
        StrCpy $4 68
      ${EndIf}
      System::Alloc $4
      Pop $5
      System::Call '*(p 0, p 0, i 0, i 0) p .r6'
      StrCpy $0 0
      ${If} $5 != 0
      ${AndIf} $6 != 0
        System::Call '*$5(i $4)'
        System::Call '$SYSDIR\kernel32.dll::CreateProcessW(w "$Webview2TempDir\installer-gui.exe", w r9, p 0, p 0, i 0, i 0, p 0, p 0, p r5, p r6) i .r0'
        ${If} $0 != 0
          System::Call '*$6(p .r2, p .r3)'
          StrCpy $GuiProcessHandle $2
          ${If} $3 != 0
            System::Call '$SYSDIR\kernel32.dll::CloseHandle(p r3)'
          ${EndIf}
        ${EndIf}
      ${EndIf}
      ${If} $5 != 0
        System::Free $5
      ${EndIf}
      ${If} $6 != 0
        System::Free $6
      ${EndIf}
      ${If} $0 = 0
      ${OrIf} $GuiProcessHandle == ""
      ${OrIf} $GuiProcessHandle == 0
        StrCpy $GuiProcessHandle ""
        Call ${UNPREFIX}CleanupWebview2TempDir
        !insertmacro RESTORE_HWNDPARENT_TASKBAR
        ShowWindow $HWNDPARENT 5
      ${Else}
        ${Do}
          ${If} ${FileExists} "$Webview2TempDir\response.txt"
            ${ExitDo}
          ${EndIf}
          System::Call '$SYSDIR\kernel32.dll::WaitForSingleObject(p $GuiProcessHandle, i 50) i .r0'
          ${If} $0 = 0
          ${OrIf} $0 = -1
            ${If} ${FileExists} "$Webview2TempDir\response.txt"
              ${ExitDo}
            ${EndIf}
            System::Call '$SYSDIR\kernel32.dll::CloseHandle(p $GuiProcessHandle)'
            StrCpy $GuiProcessHandle ""
            Call ${UNPREFIX}CleanupWebview2TempDir
            !insertmacro RESTORE_HWNDPARENT_TASKBAR
            ShowWindow $HWNDPARENT 5
            Return
          ${EndIf}
        ${Loop}
        !insertmacro PARSE_GUI_RESPONSE
        ${If} $GuiAction == "fallback"
          Call ${UNPREFIX}WaitAndCloseGuiProcess
          Call ${UNPREFIX}CleanupWebview2TempDir
          !insertmacro RESTORE_HWNDPARENT_TASKBAR
          ShowWindow $HWNDPARENT 5
        ${Else}
          !if "${UNPREFIX}" == "un."
            ${If} $GuiAction == "uninstall"
              StrCpy $UseModernGui 1
              System::Call '$SYSDIR\user32.dll::SetWindowPos(p $HWNDPARENT, p 0, i -32000, i -32000, i 0, i 0, i 0x0015)'
              ShowWindow $HWNDPARENT 0
              HideWindow
            ${Else}
              Call ${UNPREFIX}WaitAndCloseGuiProcess
              Call ${UNPREFIX}CleanupWebview2TempDir
              Quit
            ${EndIf}
          !else
            ${If} $GuiAction == "install"
              StrCpy $UseModernGui 1
              System::Call '$SYSDIR\user32.dll::SetWindowPos(p $HWNDPARENT, p 0, i -32000, i -32000, i 0, i 0, i 0x0015)'
              ShowWindow $HWNDPARENT 0
              HideWindow
              !if "${INSTALLMODE}" == "both"
                ${If} $GuiScope == "all"
                  StrCpy $MultiUser.InstallMode "AllUsers"
                  SetShellVarContext all
                ${Else}
                  StrCpy $MultiUser.InstallMode "CurrentUser"
                  SetShellVarContext current
                ${EndIf}
              !endif
              ${If} $GuiDir != ""
                StrCpy $INSTDIR "$GuiDir"
              ${EndIf}
              Call IsInstDirValid
              Pop $0
              ${If} $0 = 0
                !insertmacro WRITE_GUI_PROGRESS 100 "done"
                Call ${UNPREFIX}WaitAndCloseGuiProcess
                Call ${UNPREFIX}CleanupWebview2TempDir
                ShowWindow $HWNDPARENT 5
                MessageBox MB_ICONSTOP "Invalid installation directory: $INSTDIR"
                SetErrorLevel 2
                Quit
              ${EndIf}
              !if "${STARTMENUFOLDER}" != ""
                StrCpy $AppStartMenuFolder "${STARTMENUFOLDER}"
              !endif
            ${Else}
              Call ${UNPREFIX}WaitAndCloseGuiProcess
              Call ${UNPREFIX}CleanupWebview2TempDir
              Quit
            ${EndIf}
          !endif
        ${EndIf}
      ${EndIf}
    ${Else}
      Call ${UNPREFIX}CleanupWebview2TempDir
      !insertmacro RESTORE_HWNDPARENT_TASKBAR
      ShowWindow $HWNDPARENT 5
    ${EndIf}
  ${EndIf}
!endif
  SetCtlColors $HWNDPARENT ${DARK_TEXT} ${DARK_BG}
  ; Header background, title, subtitle, and branding text
  GetDlgItem $0 $HWNDPARENT 1034
  ${If} $0 != 0
    SetCtlColors $0 ${DARK_TEXT} ${DARK_SURFACE}
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 1037
  ${If} $0 != 0
    SetCtlColors $0 ${DARK_TEXT} transparent
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 1038
  ${If} $0 != 0
    SetCtlColors $0 ${DARK_MUTED} transparent
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 1028
  ${If} $0 != 0
    SetCtlColors $0 ${DARK_MUTED} ${DARK_BG}
  ${EndIf}
FunctionEnd

Function ${UNPREFIX}StyleChildControlsDark
  ${If} ${Silent}
    Return
  ${EndIf}
  FindWindow $0 "#32770" "" $HWNDPARENT
  ${If} $0 = 0
    Return
  ${EndIf}
  SetCtlColors $0 ${DARK_TEXT} ${DARK_BG}
  StrCpy $1 0
  ${Do}
    FindWindow $1 "" "" $0 $1
    ${If} $1 = 0
      ${ExitDo}
    ${EndIf}
    System::Call "$SYSDIR\user32.dll::GetClassName(p r1, t .r2, i 64)"
    ${If} $2 == "Edit"
    ${OrIf} $2 == "ListBox"
      SetCtlColors $1 ${DARK_TEXT} ${DARK_SURFACE}
    ${ElseIf} $2 == "SysListView32"
      SetCtlColors $1 ${DARK_TEXT} ${DARK_SURFACE}
      SendMessage $1 0x1001 0 ${DARK_SURFACE_BGR} ; LVM_SETBKCOLOR
      SendMessage $1 0x1026 0 ${DARK_SURFACE_BGR} ; LVM_SETTEXTBKCOLOR
      SendMessage $1 0x1024 0 ${DARK_TEXT_BGR}    ; LVM_SETTEXTCOLOR
    ${ElseIf} $2 == "msctls_progress32"
      System::Call '$SYSDIR\uxtheme.dll::SetWindowTheme(p r1, w "", w "")'
      SendMessage $1 0x2001 0 ${DARK_SURFACE_BGR} ; PBM_SETBKCOLOR
      SendMessage $1 0x0409 0 ${DARK_ACCENT_BGR}  ; PBM_SETBARCOLOR
    ${Else}
      SetCtlColors $1 ${DARK_TEXT} ${DARK_BG}
    ${EndIf}
  ${Loop}
FunctionEnd

Function ${UNPREFIX}StylePageDark
  Call ${UNPREFIX}StyleChildControlsDark
FunctionEnd

Function ${UNPREFIX}StyleInstFilesDark
  ${If} $UseModernGui = 1
    System::Call '$SYSDIR\user32.dll::SetWindowPos(p $HWNDPARENT, p 0, i -32000, i -32000, i 0, i 0, i 0x0015)'
    ShowWindow $HWNDPARENT 0
    HideWindow
    SetAutoClose true
    Return
  ${EndIf}
  Call ${UNPREFIX}StyleChildControlsDark
FunctionEnd
!macroend

!insertmacro DEFINE_DARK_STYLE_FUNCS ""
!insertmacro DEFINE_DARK_STYLE_FUNCS "un."

Function PageReinstallDark
  ${If} $UseModernGui = 1
    Abort
  ${EndIf}
  Call FindWixInstall
  ${If} $WixSearchResult != ""
    StrCpy $WixUninstallKey "$WixSearchResult"
    Goto reinst_dark_compare
  ${EndIf}

  ReadRegStr $ExistingUninstallKeyValue SHCTX "${UNINSTKEY}" ""
  ReadRegStr $ExistingUninstallString SHCTX "${UNINSTKEY}" "UninstallString"
  ${IfThen} "$ExistingUninstallKeyValue$ExistingUninstallString" == "" ${|} Abort ${|}

  reinst_dark_compare:
  StrCpy $ExistingVersionKind "$(older)"
  ${If} $WixUninstallKey != ""
    ReadRegStr $ExistingVersion HKLM "$WixUninstallKey" "DisplayVersion"
  ${Else}
    ReadRegStr $ExistingVersion SHCTX "${UNINSTKEY}" "DisplayVersion"
  ${EndIf}
  ${IfThen} $ExistingVersion == "" ${|} StrCpy $ExistingVersionKind "$(unknown)" ${|}
  StrCpy $R4 "$ExistingVersionKind"

  nsis_tauri_utils::SemverCompare "${VERSION}" $ExistingVersion
  Pop $VersionCompareResult

  StrCpy $ChooseHowToInstallText "$(chooseHowToInstall)"
  ${IfThen} $ChooseHowToInstallText == "" ${|} StrCpy $ChooseHowToInstallText "$(choowHowToInstall)" ${|}

  ${If} $VersionCompareResult = 0
    StrCpy $ReinstallMessage "$(alreadyInstalledLong)"
    StrCpy $ReinstallFirstOptionText "$(addOrReinstall)"
    StrCpy $ReinstallSecondOptionText "$(uninstallApp)"
    !insertmacro MUI_HEADER_TEXT "$(alreadyInstalled)" "$(chooseMaintenanceOption)"
  ${ElseIf} $VersionCompareResult = 1
    StrCpy $ReinstallMessage "$(olderOrUnknownVersionInstalled)"
    StrCpy $ReinstallFirstOptionText "$(uninstallBeforeInstalling)"
    StrCpy $ReinstallSecondOptionText "$(dontUninstall)"
    !insertmacro MUI_HEADER_TEXT "$(alreadyInstalled)" "$ChooseHowToInstallText"
  ${ElseIf} $VersionCompareResult = -1
    StrCpy $ReinstallMessage "$(newerVersionInstalled)"
    StrCpy $ReinstallFirstOptionText "$(uninstallBeforeInstalling)"
    !if "${ALLOWDOWNGRADES}" == "true"
      StrCpy $ReinstallSecondOptionText "$(dontUninstall)"
    !else
      StrCpy $ReinstallSecondOptionText "$(dontUninstallDowngrade)"
    !endif
    !insertmacro MUI_HEADER_TEXT "$(alreadyInstalled)" "$ChooseHowToInstallText"
  ${Else}
    Abort
  ${EndIf}

  ${If} $PassiveMode = 1
    Call PageLeaveReinstall
  ${Else}
    nsDialogs::Create 1018
    Pop $ReinstallDialog
    ${IfThen} $(^RTL) = 1 ${|} nsDialogs::SetRTL $(^RTL) ${|}

    ${NSD_CreateLabel} 0 0 100% 24u $ReinstallMessage
    Pop $ReinstallLabel

    ${NSD_CreateRadioButton} 30u 50u -30u 8u $ReinstallFirstOptionText
    Pop $ReinstallFirstOption
    ${NSD_OnClick} $ReinstallFirstOption PageReinstallUpdateSelection

    ${NSD_CreateRadioButton} 30u 70u -30u 8u $ReinstallSecondOptionText
    Pop $ReinstallSecondOption
    !if "${ALLOWDOWNGRADES}" == "false"
      ${IfThen} $VersionCompareResult = -1 ${|} EnableWindow $ReinstallSecondOption 0 ${|}
    !endif
    ${NSD_OnClick} $ReinstallSecondOption PageReinstallUpdateSelection

    ${If} $ReinstallPageCheck <> 2
      SendMessage $ReinstallFirstOption ${BM_SETCHECK} ${BST_CHECKED} 0
    ${Else}
      SendMessage $ReinstallSecondOption ${BM_SETCHECK} ${BST_CHECKED} 0
    ${EndIf}

    ${NSD_SetFocus} $ReinstallFirstOption
    Call StylePageDark
    nsDialogs::Show
  ${EndIf}
FunctionEnd

Function un.ConfirmShowDark
  Call un.ConfirmShow
  Call un.StylePageDark
FunctionEnd
