# Review build • 2026-12-27

The build targets desktop browsers with WebGL. The one-file edition includes Three.js, the Latin and Traditional Chinese typefaces, sound generation, all seven trucks and the full circuit. It does not use online resources. The local source is prepared against the README-only GitHub starting point `e178469f3c70849a58f352a1a9e57e0c5cd46b0d`.

| Area | Result and scope |
|---|---|
| Race rules | 13 automated checks passed. These cover all seven drivers, all AI opponents, service timing, interrupted refills, all five special events, fuel limits and chains, hazard clearing, ramming, trailer recovery and shortcut exits. |
| Packaged flow | A Node harness exercised garage selection, both keyboard and pointer input, pause, restart, finish, saved unlock, results and touch input. The harness substitutes a minimal DOM and skips actual WebGL and Web Audio. |
| Language | Four automated checks cover the zh-TW default, stored preferences, invalid language fallback, English switching, portrait controls, active pit notifications and finish results. The language preference uses a separate key from race progress. |
| Graphics | Inspected offscreen Three.js renders of the seven trucks, garage, racing, boost, shortcut, curb service, UI and Recycler arrival. The two accompanying previews are staged scenes rendered using the game code. |
| Audio | Checked synthesized samples and state changes for both PA tunes. Check playback on the target system as part of browser review. |
| Accessibility | Keyboard action handling, visible focus styles, accessible labels, muted mode, bilingual HUD and reduced-motion support are included. Screen reader and physical-device testing remain open. |
| Browser | Local browser launch and local-file navigation were unavailable in the build environment. Live WebGL performance, browser audio and responsiveness on a physical touchscreen remain unverified. |

For a hands-on review, use the default 繁體中文 or press L for English. Start with the Classic and The Power of Elise. Use a boost after the starting line. Steer toward the right at the fork. Look for the first yellow P on the map and brake into the box, then press Space. As you pull away, release the accelerator briefly if Granny appears. Finish a run, let the late arrival pass, and open the garage again.
