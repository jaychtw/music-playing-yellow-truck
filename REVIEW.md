# 暴走垃圾車 · Queue and contact update

This review build includes the offline game, the seven trucks, both languages and the three pit stops. The public release remains unchanged during review.

## What changed

- Each pit now has six spaces in a 68-metre lane. Residents serve one driver at a time in arrival order, even when the trucks are on different laps. If a driver fills up and stays parked, the next driver starts receiving bags and can pull out to the left.
- The queue advances automatically. The HUD announces queue position in Traditional Chinese or English. Steer left and accelerate to leave early. Boost and Crank become available when your turn starts.
- The pit protects every class from rams, spins, trailer strikes and stolen deliveries. Equal-class trucks yield on the road without knocking each other aside. Different classes still have their original ramming abilities outside the pit.

## Verification

Run `node pack.cjs` and then `node --test tests/*.cjs` from the source directory. The tests exercise the fixed-step simulation directly and the bundled page with a simulated browser interface.

| Area | Checks |
|---|---|
| Queue | Six trucks at all three stops, mixed laps, simultaneous queues, a late side entry, a backed-up entrance, a parked leader and trailer clearance on exit. |
| Contact | Same-class contact from the side, behind and in reverse, the Recycler, the Hauler’s extended trailer, protected curb arrivals and cross-class ramming on the open road. |
| Game flow | Three-lap races, rival finishes, saved unlocks, partial refills, special cargo, shortcuts, garage, restart and results. |
| Interface | Keyboard, pointer and touch inputs, zh-TW and English, queue announcements, disabled actions while waiting, promotion and early exit. |
| Graphics | Inspected staged offscreen Three.js renders with all six trucks lined up. |

The simulated browser checks omit WebGL and Web Audio. Live browser performance, physical touchscreens and screen-reader output have not been checked for this revision.

## Quick play check

Press L if you prefer English. Start a race, follow a rival into a yellow pit and hold the brake on the right. Check that the position indicator changes to the refill meter when the truck ahead leaves or fills up. Press Space to speed up collection. On a later visit, steer left and accelerate while waiting to leave without using a charge.
