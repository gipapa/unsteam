// SPDX-License-Identifier: MIT
// Copyright (C) 2026 unsteam contributors
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import games from "../apps/games/index.ts";
import { isPageApp } from "../apps/types.ts";
import { GAMES_PREVIEW } from "../config.ts";
import { KW } from "../kw.ts";
import { launch, setLauncher, unavailable } from "../launcher.ts";
import "./SteamLibrary.css";

const steam = games.apps.find((app) => app.id === "steam")!;
const installed = games.apps.filter((app) => app !== steam && !app.hidden && !isPageApp(app)
	&& (app.id === "glimmer" || app.packages?.steamos?.length === 0));

export function SteamLibrary({ onAllApps }: { onAllApps(): void }) {
	const panel = useRef<HTMLDivElement>(null);
	const steamWhy = KW.config.guest === "steamos" ? unavailable(steam) : null;
	useLayoutEffect(() => {
		const first = panel.current?.querySelector<HTMLButtonElement>("[data-game]:enabled")
			?? panel.current?.querySelector<HTMLButtonElement>("button:enabled");
		first?.focus();
	}, []);

	function navigate(e: KeyboardEvent) {
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			setLauncher(false);
			return;
		}
		const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
		if (!by && e.key !== "Tab") return;
		const buttons = [...panel.current!.querySelectorAll<HTMLElement>(by ? "[data-game]:enabled" : "button:enabled, a[href]")];
		if (!buttons.length) return;
		const step = by || (e.shiftKey ? -1 : 1);
		const active = buttons.findIndex((button) => button === document.activeElement);
		const index = active === -1 && step < 0 ? 0 : active;
		e.preventDefault();
		buttons[(index + step + buttons.length) % buttons.length]?.focus();
	}

	return (
		<div id="launcher" ref={panel} className="steam-library" role="dialog" aria-modal="true" aria-labelledby="game-library-title" onKeyDown={navigate}>
			<header>
				<strong>{GAMES_PREVIEW && KW.config.guest === "alpine" ? "unsteam · Alpine Linux" : "SteamOS"}</strong>
				<nav aria-label="Library navigation">
					{KW.config.guest === "steamos" && <button disabled={!!steamWhy} title={steamWhy ?? undefined}
						onClick={() => { setLauncher(false); void launch(steam); }}>Open Steam</button>}
					<button onClick={onAllApps}>All apps</button>
					<button onClick={() => setLauncher(false)}>Desktop ↗</button>
				</nav>
			</header>
			<main>
				<h1 id="game-library-title">Game library</h1>
				<p className="game-library-source">These open-source games run directly in Linux, independently of the Steam Store and Steam accounts.</p>
				<div className="game-shelf">
					{installed.map((app) => {
						const reason = unavailable(app);
						return <button key={app.id} data-game={app.id} disabled={!!reason} title={reason ?? undefined}
							onClick={() => { setLauncher(false); void launch(app); }}>
							<span className="game-cover" aria-hidden="true">
								{app.id === "2048" && <span className="tile-art"><b>2</b><b>4</b><b>8</b><b>16</b></span>}
							</span>
							<strong>{app.id === "glimmer" ? "Glimmer Meadow" : app.title}</strong>
							<small>{reason ?? (app.id === "glimmer" ? "Float through the meadow and collect stars." : app.desc)}</small>
						</button>;
					})}
				</div>
				<p className="game-library-credits">
					<a href="https://github.com/pithings/unkernel/blob/v0.3.0-261130-3ef745b/guest/src/glimmer.c" target="_blank" rel="noreferrer">Glimmer Meadow by unkernel</a>
					<span aria-hidden="true"> · </span>
					<a href="https://github.com/mevdschee/2048.c/tree/90343eb209e84fa9687d596f5d5eecfdf7d4df51" target="_blank" rel="noreferrer">2048 by mevdschee</a>
				</p>
			</main>
			<footer><span><kbd>←</kbd> <kbd>→</kbd> Select</span><span><kbd>Enter</kbd> Play</span><span><kbd>Esc</kbd> Desktop</span></footer>
		</div>
	);
}
