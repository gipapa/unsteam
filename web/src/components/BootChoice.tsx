// SPDX-License-Identifier: MIT
// Copyright (C) 2026 unsteam contributors
import { useRef, useState } from "react";
import { probeDistro } from "../sdk.ts";
import "./BootChoice.css";

export function BootChoice({ choose }: { choose(image: File | null): void }) {
	const picker = useRef<HTMLInputElement>(null);
	const [error, setError] = useState("");
	const [checking, setChecking] = useState(false);

	async function select(image: File) {
		setError("");
		setChecking(true);
		try {
			const head = new Uint8Array(await image.slice(0, 4096).arrayBuffer());
			const filesystem = probeDistro(head);
			if (filesystem?.fs !== "erofs" || filesystem.label !== "kwroot" || image.size % 512 !== 0) {
				setError("Choose the steamos.erofs file built for unkernel. If you have a recovery ZIP, import it on your computer first.");
				return;
			}
			choose(image);
		} catch {
			setError("The browser could not read the image. Select the file again.");
		} finally {
			setChecking(false);
		}
	}

	return <main className="boot-choice">
		<div className="boot-choice-content">
			<header><strong>unsteam</strong><h1>Choose how to play</h1></header>
			<div className="boot-choice-options">
				<section aria-labelledby="boot-alpine-title">
					<h2 id="boot-alpine-title">Play online</h2>
					<p>Start Alpine Linux and play Glimmer Meadow or 2048.</p>
					<button type="button" disabled={checking} onClick={() => choose(null)}>Start Alpine</button>
				</section>
				<section aria-labelledby="boot-steamos-title">
					<h2 id="boot-steamos-title">Use your SteamOS image</h2>
					<p>Select the <code>steamos.erofs</code> file built for unkernel. The browser reads the file directly on your device.</p>
					<button type="button" disabled={checking} onClick={() => picker.current?.click()}>Choose SteamOS image</button>
					<input ref={picker} type="file" accept=".erofs" hidden onChange={(event) => {
						const image = event.currentTarget.files?.[0];
						event.currentTarget.value = "";
						if (image) void select(image);
					}} />
				</section>
			</div>
			{checking && <p role="status">Checking the image…</p>}
			{error && <p className="boot-choice-error" role="alert">{error}</p>}
		</div>
	</main>;
}
