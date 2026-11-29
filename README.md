# Tray: your dining hall tracker

A phone-first web app. It logs meals at Downstein, Cafe 370 and Palladium; lets you combine several foods into one meal; tracks calories, protein, carbs, fat and iron; shows a star on a map for every hall you have eaten at; keeps a rating and review for each meal; paces your swipes and Dining Dollars; and reminds you when it has been too long since you ate.

There is no server, no account and no cost. Everything is saved in your own browser.

## What is in the folder

| File | What it does |
| --- | --- |
| `index.html` | The page skeleton: header, four tabs, and an empty area the app fills in. |
| `style.css` | How everything looks. Colors and fonts are defined once at the top. |
| `app.js` | All the behavior: search, logging, ratings, the map, the swipe math. |

## Part 1: Get it running on your computer

1. **Install VS Code.** Download it free from https://code.visualstudio.com and open it.
2. **Make the folder.** Create a folder called `tray` anywhere (Desktop is fine). In VS Code choose File > Open Folder and pick it.
3. **Add the three files.**
   - Easiest: unzip `tray.zip` and copy `index.html`, `style.css` and `app.js` into your `tray` folder.
   - Or by hand: in VS Code click the New File icon in the left panel, name it `index.html`, paste the contents, save with Ctrl+S (Cmd+S on Mac). Repeat for the other two.
4. **Install Live Server.** Click the Extensions icon in the left bar (four squares), search for **Live Server** by Ritwick Dey, and click Install.
5. **Run it.** Open `index.html`, then right-click anywhere in it and choose **Open with Live Server**. Your browser opens the app. Every time you save a file the page refreshes by itself.

If something looks blank, press F12 in the browser and open the Console tab. A red message there says which line broke.

## Part 2: Try it on your phone (same Wi-Fi)

1. Find your computer's address. On Windows run `ipconfig` and look for IPv4 Address; on Mac open System Settings > Wi-Fi > Details.
2. On your phone, open the browser and type `http://YOUR-ADDRESS:5500` (for example `http://192.168.1.20:5500`).
3. If it does not load, your computer's firewall may be blocking port 5500, or your campus Wi-Fi may isolate devices. Skip to Part 3 and test the hosted version instead.

## Part 3: Put it online for free so you can use it anywhere

Pick one.

**Netlify Drop (fastest, about 2 minutes)**
1. Go to https://app.netlify.com/drop and sign in.
2. Drag your whole `tray` folder onto the page.
3. You get a link. Open it on your phone.

**GitHub Pages**
1. Create a free account at https://github.com and make a new repository called `tray`.
2. Click "Add file" > "Upload files", drag in the three files, and commit.
3. Open the repository's Settings > Pages. Under Branch choose `main` and `/ (root)`, then Save.
4. After a minute your app is at `https://YOUR-USERNAME.github.io/tray/`.

## Part 4: Put it on your home screen

- **iPhone (Safari):** tap the Share button, then **Add to Home Screen**.
- **Android (Chrome):** tap the three-dot menu, then **Add to Home screen** (or **Install app**).

It opens like an app from then on.

## Where your data lives

Your meals, ratings, foods and settings are saved in the browser on the device you use. Two things follow from that:

- The laptop version and the phone version do not share data, and the Live Server address and the hosted address each start empty.
- Clearing your browser's site data erases the log. A backup button (export to a file) is a good next feature.

## How to change things

All of these are near the top of `app.js`.

| To change | Edit |
| --- | --- |
| Add or rename a dining hall | the `HALLS` list. Give it a new `id` and a position `x` (0 to 340) and `y` (0 to 300) for the map. |
| Add foods to the built-in list | the `RAW` list. Each line is `name, calories, protein, carbs, fat, iron`. |
| Your starting targets and swipe numbers | the `defaults()` function. |
| Colors | the variables at the top of `style.css` (`--accent`, `--bg`, and so on). The block under `prefers-color-scheme: dark` sets dark mode. |

The built-in food numbers are rough estimates for a typical serving. Replace them with the dining hall's posted numbers or the label when you have them, or use "+ Your own food" in the app to save exact ones.

## How the code is organised (a quick tour)

- **State.** One object, `S`, holds everything that is saved (the log, your foods, your targets). `U` holds things that only matter right now (the open tab, the search text).
- **Render.** Each tab has a function (`renderToday`, `renderAdd`, `renderMap`, `renderPlan`) that returns HTML as text. `render()` puts it on the page.
- **Actions.** Buttons carry a `data-action` label. One click listener near the bottom reads the label and runs the matching code in `handleAction`.
- **Saving.** `save()` writes `S` to `localStorage` after every change. `load()` reads it back on startup.

## What it does not do yet, and the upgrade path

| Limit | Why | Next step |
| --- | --- | --- |
| The daily menu is not pulled in automatically. | No public feed is confirmed, and scraping a page breaks whenever it changes. | Check NYU's dining site for a menu page or feed. If one exists with nutrition data, it can be fetched by a small script. Until then, add foods once and search for them. |
| The map is a sketch. | A real street map needs coordinates for each hall and a map library. | Find each hall's latitude and longitude, then use Leaflet with OpenStreetMap tiles (both free). Keep the same star logic. |
| No push reminders when the app is closed. | A web page cannot buzz your phone while it is closed. | The reminder shows when you open the app. Real notifications need a service worker and extra setup. |
| No photos. | Browser storage is small and photos are large. | Resize photos before saving, or store them with IndexedDB. |
| Nutrition numbers are estimates. | Portions and recipes vary. | Use "+ Your own food" for exact label values. |

## Troubleshooting

- **The page is blank:** open the browser Console (F12) and read the red error. Most often a file name is misspelled, so `index.html` cannot find `style.css` or `app.js`. They must sit in the same folder with those exact names.
- **My changes do not show:** save the file (Ctrl+S) and hard refresh (Ctrl+Shift+R).
- **My log disappeared:** you are probably on a different address or browser than before. Data does not move between them.
- **Fonts look plain:** the fonts load from Google Fonts and need an internet connection. The app falls back to system fonts without one.
