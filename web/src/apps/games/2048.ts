// SPDX-License-Identifier: MIT
// Copyright (C) 2026 unsteam contributors
import type { TerminalApp } from "../types.ts";
import { GAMES_PREVIEW } from "../../config.ts";

export default {
	id: "2048",
	title: "2048",
	desc: "Slide matching tiles together with the arrow keys",
	icon: "2ⁿ",
	colors: ["#b67136", "#69350e"],
	terminal: "window",
	packages: GAMES_PREVIEW ? { alpine: [], steamos: [] } : { steamos: [] },
	downloads: GAMES_PREVIEW ? [{
		url: new URL(`${import.meta.env.BASE_URL}games/2048`, location.origin).href,
		sha256: import.meta.env.VITE_PAGES_2048_SHA,
		cors: true,
		path: "2048",
		unless: "command -v 2048 >/dev/null",
	}] : undefined,
	commands: GAMES_PREVIEW ? ["if command -v 2048 >/dev/null; then 2048; else chmod +x ./2048 && ./2048; fi"] : ["2048"],
} satisfies TerminalApp;
