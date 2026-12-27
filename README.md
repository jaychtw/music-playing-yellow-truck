# 暴走垃圾車 · Music Playing Yellow Trucks

遊戲預設使用臺灣繁體中文。在車庫或暫停選單點選「English」或「繁中」，或隨時按 L 切換語言。切換語言會保留目前的比賽進度。

選好車輛和音樂，按 Enter 開始比賽。按 W 加速、A 和 D 轉向、S 煞車。靠右停在黃色補給區，接住居民丟來的垃圾袋就能補充氮氣。按空白鍵擴音、E 噴射、Shift 甩尾、Esc 暫停。完成一場比賽就能解鎖白色資源回收車。

三座補給站各有六個車位。靠右煞車後，車輛會自動排隊往前移動，居民依序替每輛車補充氮氣。等候時可按住左轉和油門離隊。補給站內所有車輛都不會互撞，回到賽道後，同級車也不能互相撞開。

**Music Playing Yellow Trucks** is a three-lap arcade racer for one driver and five computer rivals. The Dusk Circuit runs through a fictional Taiwanese neighborhood. Take a narrow shortcut or follow the main road. The three marked stops on the right are where you refill nitro.

## Play

The first launch uses Traditional Chinese for Taiwan (zh-TW). Click **English** or **繁中** in the garage or pause menu, or press **L** at any time. Your selection is saved on this device when browser storage is available.

Open `index.html` with its `src` and `vendor` directories intact, or use the single-file edition. The game uses WebGL and Web Audio. All game assets and fonts are local. No account, API key, package installation or network connection is required.

| Action | Desktop |
|---|---|
| Garage | Left and right select a truck. Up and down change the melody. Drag the truck to inspect it. Press Enter to race or H for help. |
| Accelerate | W or Up |
| Steer | A and D or Left and Right |
| Slow down and collect | S or Down. Brake in the yellow lane to join the queue. Hold away from the queue to reverse. |
| Leave the queue early | Steer left and accelerate together. |
| Drift | Hold Shift while steering. |
| Boost | Tap E or right-click. Spend another bar during the boost or immediately afterward to increase tempo. |
| Crank the PA | Tap Space during your turn to make residents run 35% faster. |
| Pause | P or Escape |
| Sound and mirror | M toggles sound. R toggles the rearview mirror. |

The desktop game also has touch controls. During your refill, the drift control becomes the crank button. Boost and Crank are hidden while you wait. The pause menu offers a reduced resolution and reflection setting. Essential menus can be reached with Tab. When system reduced motion is on, camera shake, speed lines and idle showroom rotation are suppressed.

## Race tactics

The arcade steering follows the road's heading. You control lateral movement, drift, braking and throttle. Corners carry you wide, especially with a heavy load. Enter the right-hand lane at the first fork to take the alley. Small trucks fit best. Heavy trucks slow and scrape. Speed through the yellow pit outline and residents will stay inside. Stop or slow below 10 km/h to collect. The Alley Hopper can collect at 26 km/h.

- Each 68-metre pit lane has six marked spaces. Brake on the right behind the last truck. Your position appears on screen and the truck moves forward automatically. Residents serve one truck at a time. When the driver ahead pulls away or fills up, your turn begins.
- All trucks are protected in the pit. Out on the circuit, trucks in the same class can slow each other down but cannot shove or spin each other. Ramming and trailer strikes still work across classes.
- The Power of Elise provides instant acceleration. Maiden’s Prayer has a brief wind-up and a longer surge. Every truck can use either speaker rig.
- Three ordinary bags add a bar. You keep partial fills. Giant pink bags add one whole bar. A green bag adds half a bar and arms a stink cloud.
- Fans jam most trucks for 0.8 seconds. Aerosols force a launch. Some recycling trucks can use these items safely.
- Pull away after catching a bag, then lift off the accelerator for half a second when Granny appears.
- Finish in any position to unlock the White Recycler. The game stores the unlock, best time, sound, mirror and quality settings in local browser storage when available. A different browser, origin or local file path can use a different save.

## Source and checks

The source uses plain scripts. The models, streets, paint, electrical signs, characters and effects are built at runtime. `src/road.js` supplies the track coordinates. `src/race.js` runs fixed 60 Hz simulation steps independently of the graphics. `src/main.js` handles input, menus, storage and game state.

Use a recent Node.js version to run the checks or create a single-file distribution.

```sh
node pack.cjs
node --test tests/*.cjs
```

The packer inlines the scripts, fonts and license notices into `Music-Playing-Yellow-Trucks.html`. To choose the output path, supply it as the first argument. The game can also be served as static files from a subdirectory.

## Credits

- Original game design and supplied concept references from Jay Chen. All vehicle meshes and procedural scenery are created for this game.
- Three.js r160, MIT license in `vendor/THREE-LICENSE.txt`.
- Barlow Condensed ExtraBold, SIL Open Font License in `vendor/Barlow-Condensed-OFL.txt`.
- ConvoyTC Bold is a Traditional Chinese subset of IBM Plex Sans TC Bold. See the SIL Open Font License in `vendor/ConvoyTC-OFL.txt`. The subset covers the current UI, race signs and storefront artwork. Future changes to `src/locale.js` that add characters may require extending this subset for devices without installed CJK fonts.
- Both PA tunes are newly synthesized from historical public-domain scores. Ludwig van Beethoven, Für Elise, WoO 59, Ludwig Nohl edition, Neue Briefe Beethovens, J. G. Cotta, 1867, pp. 28–29. Tekla Bądarzewska-Baranowska, La prière d’une vierge, Op. 4, La Lyre du nord, St Petersburg, plate С. 165 Л., nineteenth-century edition, pp. 3–5. See `src/audio.js` for score references and synthesis. No recordings are bundled.
