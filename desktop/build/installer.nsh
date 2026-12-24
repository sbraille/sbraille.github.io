; SBraille v1.0 — Professional & Accessible Windows NSIS Installer Customization
; Written for crisp screen-reader (NVDA / JAWS / Narrator) clarity and keyboard navigation.

!macro customHeader
  !define MUI_WELCOMEPAGE_TITLE "Welcome to SBraille v1.0 Setup"
  !define MUI_WELCOMEPAGE_TEXT "This setup wizard will install SBraille — Every Dot. Every Device. Everywhere. — on your Windows computer.$\r$\n$\r$\nBuilt from the ground up for NVDA, JAWS, Windows Narrator, refreshable Braille displays, and direct embossing across 372 Braille tables and 331 world languages.$\r$\n$\r$\nAll screens support full keyboard navigation (Tab, Enter, Space, and Escape). Click Next to continue."
  !define MUI_FINISHPAGE_TITLE "SBraille v1.0 is Ready!"
  !define MUI_FINISHPAGE_TEXT "SBraille has been installed on your computer. You can double-click any .brf, .brl, or .btf Braille file in File Explorer to open it directly in SBraille.$\r$\n$\r$\nShortcuts after launch: Press F10 for Menus, Ctrl+K for Command Palette, and F1 for the Keyboard Shortcuts Guide.$\r$\n$\r$\nSupport: WhatsApp +92 300 5155202 · rjssz@live.com"
  !define MUI_FINISHPAGE_RUN_TEXT "Launch SBraille v1.0 now"
  !define MUI_FINISHPAGE_LINK "Visit sbraille.github.io for guides and updates"
  !define MUI_FINISHPAGE_LINK_LOCATION "https://sbraille.github.io/"
!macroend

!macro customInstall
  ; Register friendly application metadata in Windows Apps & Features
  WriteRegStr SHELL_CONTEXT "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "Publisher" "SBraille — Shahid Sohail Zafar"
  WriteRegStr SHELL_CONTEXT "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "URLInfoAbout" "https://sbraille.github.io/"
  WriteRegStr SHELL_CONTEXT "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "HelpLink" "https://sbraille.github.io/downloads.html"
  WriteRegStr SHELL_CONTEXT "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "Comments" "Accessible offline-ready Braille transcriber with 372 tables and 260 embosser profiles."
!macroend
