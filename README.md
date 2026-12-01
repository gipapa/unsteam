<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (C) 2026 unsteam contributors -->
# unsteam 遊戲庫

兩款開源遊戲直接在瀏覽器裡的 Alpine Linux 與 unkernel 上執行，遊戲來源與 Steam 商店獨立。請用支援 WebAssembly JSPI 的瀏覽器開啟。[線上試玩](https://gipapa.github.io/unsteam/)

- **Glimmer Meadow** 是 unkernel 專案自帶的小遊戲。[原始碼](https://github.com/pithings/unkernel/blob/v0.3.0-261130-3ef745b/guest/src/glimmer.c)
- **2048** 採用 mevdschee 的開源終端機版。Steam 商店的同名作品是另一個版本。[原始碼](https://github.com/mevdschee/2048.c/tree/90343eb209e84fa9687d596f5d5eecfdf7d4df51) · [授權](games/2048-LICENSE)

開機前可選 **Start Alpine** 直接試玩，也可選 **Choose SteamOS image** 讀取自己的 `steamos.erofs`。瀏覽器會分段讀取檔案，檔案留在你的裝置。Valve 的原始還原 ZIP 需先用 unsteam 原始專案的 `guest/steamos/build.sh` 匯入，輸出位於 `vendor/build/steamos/steamos.erofs`。

手機直立時，控制器佔據遊戲畫面下方的獨立區域。橫向時，半透明按鈕疊在畫面上。兩款遊戲都能用方向鍵操作。

- **Glimmer Meadow** 用 Start 開始，Bloom 開花，Esc 暫停或離開。
- **2048** 用方向鍵合併方塊，點 Quit 再點 Yes 離開。

[unkernel 原始碼與發布資產](https://github.com/pithings/unkernel/releases/tag/v0.3.0-261130-3ef745b) · [網頁與相依套件授權](licenses.md)
