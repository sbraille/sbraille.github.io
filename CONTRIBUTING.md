# Contributing to SBraille

Thank you for helping make Braille transcription more accurate and accessible worldwide!

## Ways to Contribute

1. **Report Braille Table Rule Corrections**
   - Open an issue using the **Braille Table or Hardware Request** template.
   - Include the language/table (e.g., *Urdu Pakistan Grade 2*), the word or phrase, the **expected dot pattern**, the **actual output**, and a short example.
2. **Request Embosser or Braille Display Profiles**
   - Share the manufacturer, exact model name, cell count / line limit, connection type (USB-HID, Serial, Bluetooth, LAN), and any initialization escape sequences from the manual.
3. **Improve Accessibility & Standalone Device Support**
   - Test with real screen readers (TalkBack, KeySoft, VoiceOver, NVDA, JAWS, Orca, ChromeVox) and report keyboard, focus-ring, contrast, or touch-target friction.
4. **Submit Code Changes**
   - Fork the repository and create a descriptive branch.
   - Keep changes focused and preserve existing accessibility labels (`aria-*`), `min-h-[48px]` touch targets on primary controls, and Duxbury-standard margin math.
   - Run verification before opening a pull request:
     ```bash
     npm run lint
     npm run build
     ```
   - Never commit `.env` files, API keys, passwords, or personal credentials.

## Questions or Direct Feedback

- **WhatsApp:** +92 300 5155202
- **Email:** rjssz@live.com
