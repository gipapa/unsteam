// SPDX-License-Identifier: MIT
// Copyright (C) 2026 unsteam contributors
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { hasGameLibrary } from "../config.ts";
import { DISPLAY_WIN, evdev } from "../display.ts";
import { KW } from "../kw.ts";
import { setLauncher } from "../launcher.ts";
import { domCodeToLinux } from "../sdk.ts";
import { useStore } from "../store.ts";
import { useTermTabs } from "../termtabs.ts";
import { useWm } from "../wm.ts";
import "./GameControls.css";

export type LibraryGame = { name: "glimmer" | "2048"; terminal: number };

export function useLibraryGame(): LibraryGame | null {
	const focused = useWm((s) => s.focused);
	const display = useStore((s) => s.display.attached);
	const launcher = useStore((s) => s.launcher);
	const terminal = useTermTabs((s) => {
		const name = focused === DISPLAY_WIN && display ? "glimmer" : "2048";
		const shown = s.windows.find((w) => w.id === focused)?.active;
		return s.terms.find((t) => t.name === name && t.state === "open" && (name === "glimmer" || t.n === shown));
	});
	if (!KW.config.mobile || !hasGameLibrary(KW.config.guest) || launcher || !terminal) return null;
	return { name: terminal.name === "glimmer" ? "glimmer" : "2048", terminal: terminal.n };
}

const directions = [
	{ code: "ArrowUp", label: "Up", glyph: "▲", tty: "\x1b[A" },
	{ code: "ArrowLeft", label: "Left", glyph: "◀", tty: "\x1b[D" },
	{ code: "ArrowDown", label: "Down", glyph: "▼", tty: "\x1b[B" },
	{ code: "ArrowRight", label: "Right", glyph: "▶", tty: "\x1b[C" },
] as const;

export function GameControls({ game }: { game: LibraryGame }) {
	const [quitting, setQuitting] = useState(false);
	const held = useRef(new Map<number, { code: string; release: () => void }>());
	const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());

	useEffect(() => {
		const release = () => {
			for (const key of held.current.values()) key.release();
			held.current.clear();
		};
		const blur = () => { release(); setPressed(new Set()); };
		window.addEventListener("blur", blur);
		return () => {
			window.removeEventListener("blur", blur);
			release();
		};
	}, []);

	function start(code: string, tty = ""): () => void {
		if (game.name === "2048") {
			KW.windows?.send(game.terminal, tty);
			return () => {};
		}
		const keyboard = evdev();
		const key = domCodeToLinux(code);
		if (key !== undefined) {
			keyboard?.key(key, true);
			return () => keyboard?.key(key, false);
		}
		return () => {};
	}

	function syncPressed() {
		setPressed(new Set([...held.current.values()].map(({ code }) => code)));
	}

	function release(event: PointerEvent<HTMLButtonElement>) {
		const key = held.current.get(event.pointerId);
		if (!key) return;
		held.current.delete(event.pointerId);
		if (![...held.current.values()].some(({ code }) => code === key.code)) key.release();
		syncPressed();
	}

	function button(code: string, label: string, glyph = label, tty?: string, action?: () => void) {
		return <button key={code} type="button" className="game-key" data-code={code} data-held={pressed.has(code)}
			aria-label={label}
			onPointerDown={(event) => {
				event.preventDefault();
				if (action) return;
				event.currentTarget.setPointerCapture(event.pointerId);
				const existing = [...held.current.values()].find((key) => key.code === code);
				held.current.set(event.pointerId, { code, release: existing?.release ?? start(code, tty) });
				syncPressed();
			}}
			onPointerUp={release}
			onPointerCancel={release}
			onLostPointerCapture={release}
			onClick={(event) => {
				if (event.detail !== 0 && !action) return;
				setTimeout(start(code, tty), 45);
				action?.();
			}}
		>{glyph}</button>;
	}

	return <div className="game-controls" role="group" aria-label="Touch game controller"
		onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
		<button type="button" className="game-controls-library" onPointerDown={(e) => e.preventDefault()}
			onClick={() => {
				if (quitting) KW.windows?.send(game.terminal, "n");
				setLauncher(true);
			}}>Library</button>
		<div className="game-controls-directions">
			{directions.map(({ code, label, glyph, tty }) => button(code, label, glyph, tty))}
		</div>
		<div className="game-controls-actions">
			{game.name === "glimmer" ? <>
				{button("Escape", "Pause or exit", "Esc")}
				{button("Enter", "Start or resume", "Start")}
				{button("Space", "Bloom")}
			</> : quitting ? <>
				{button("KeyN", "Keep playing", "No", "n", () => setQuitting(false))}
				{button("KeyY", "Confirm quit", "Yes", "y", () => setQuitting(false))}
			</> : button("KeyQ", "Quit 2048", "Quit", "q", () => setQuitting(true))}
		</div>
	</div>;
}
