使用unkernel為基底，在瀏覽器中執行steamos並驗證能看到客戶端畫面。

## 線上試玩與遊戲來源

GitHub Pages 試玩版使用 Alpine Linux 和 unkernel。兩款開源遊戲直接在 Linux 執行，遊戲來源與 Steam 商店、Steam 帳號各自獨立。[線上試玩](https://gipapa.github.io/unsteam/)

- **Glimmer Meadow** 是 unkernel 專案自帶的小遊戲。[原始碼](https://github.com/pithings/unkernel/blob/v0.3.0-261130-3ef745b/guest/src/glimmer.c)
- **2048** 採用 mevdschee 的開源終端機版。Steam 商店的同名作品是另一個版本。[試玩版原始碼](https://github.com/mevdschee/2048.c/tree/90343eb209e84fa9687d596f5d5eecfdf7d4df51)

手機開啟遊戲後會出現觸控控制器。直立時控制區獨立放在畫面下方，橫向時半透明按鈕疊在遊戲畫面上。兩款遊戲都能用方向鍵操作，Glimmer Meadow 可用 Start 開始、Bloom 開花、Esc 暫停或離開。2048 可點 Quit，再點 Yes 確認離開。

網頁開機前可選 **Start Alpine** 直接試玩，或選 **Choose SteamOS image** 開啟自己的 `steamos.erofs`。瀏覽器會分段讀取所選檔案，檔案留在裝置上。Valve 的原始還原 ZIP 需先依下方步驟匯入。本機映像位於 `vendor/build/steamos/steamos.erofs`。

## 在本機用 SteamOS 遊玩

這個專案可以用 unkernel 啟動 Valve **Steam Frame 的 ARM64 SteamOS 使用者空間**。開機後會進入遊戲庫，裡面有兩款可離線玩的 Linux 遊戲。

先安裝 Node.js 24、pnpm 和支援 `linux/arm64` 容器的 Docker，再從 Valve 取得 Steam Frame 的磁碟映像。匯入需要 Docker 和主機有足夠空間做暫存，建議預留 35 GiB。選擇 `.img.zip` 或 `.img.bz2` 格式。[Valve 官方下載頁](https://store.steampowered.com/steamos/download/?ver=steamframe)

```sh
pnpm install --frozen-lockfile
pnpm play ~/Downloads/steamframe-oobe-repair-*.img.zip
```

第一次執行會從映像讀取 `rootfs-A`，將遊戲和開機服務加到本機的 `vendor/build/steamos/steamos.erofs`，並解開 Valve 隨映像提供的 ARM64 Steam 用戶端。之後在專案目錄執行 `pnpm play` 就能重新開機。用支援 WebAssembly JSPI 的瀏覽器開啟 [本機遊戲庫](http://127.0.0.1:8090/)。

在遊戲庫右上角選 **Open Steam**。啟動器會使用映像內的用戶端和軟體 OpenGL 開啟登入視窗。第一次啟動需等候介面載入。若終端機提示重新匯入映像，請用原本的 Steam Frame 還原 ZIP 再執行一次上面的 `pnpm play` 指令。

已於mac瀏覽器驗證能正確開啟steam客戶端。

```sh
node js/cli.ts --distro vendor/build/steamos/steamos.erofs
```

## 📄 License

Everything is open source: the kernel patches, the emulator and its JIT,
the patched linker, the SDK and the page. `./setup.sh` rebuilds the kernel
file from source.

The project is GPL-2.0-or-later ([LICENSE](LICENSE)) unless a file says
otherwise. The JavaScript SDK and page (`js/`, `web/`, SDK tests) are MIT
([LICENSE-MIT](LICENSE-MIT)), so you can embed them anywhere.

The npm package ships a Linux kernel (GPL-2.0) with a small base system
(Alpine's static busybox, GPL-2.0, and unkernel's own tools), so it is `MIT
AND GPL-2.0-only`. It also ships the guest GL renderer (`virgl.wasm`:
virglrenderer and Emscripten's runtime, MIT, with unkernel's glue,
GPL-2.0-or-later) and the guest Vulkan translator (`kwvk-naga.wasm`: naga
and its Rust dependencies, MIT or Apache-2.0, with unkernel's glue,
GPL-2.0-or-later). [THIRD-PARTY.md](THIRD-PARTY.md), in the package and on
the page at `/licenses.md`, lists what is not unkernel's, with the notices
its licenses ask for. The distro images it downloads hold the distributions'
packages, which keep their own licenses. The
kernel's source is Linux 7.3.4 plus
[kernel/patches/linux](kernel/patches/linux) (`arch/wasm` is based on
linux-wasm's). Those patches and
`kernel/tools/fake-llvm` are GPL-2.0-only, and the patches in
`kernel/patches/llvm` follow LLVM's license (Apache-2.0 WITH
LLVM-exception).
