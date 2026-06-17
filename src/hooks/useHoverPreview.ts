/*
 * Notebook Navigator - Plugin for Obsidian
 * Copyright (c) 2025-2026 Johan Sanneblad
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { HoverPopover } from 'obsidian';
import { App, Keymap } from 'obsidian';

interface UseHoverPreviewOptions {
    app: App;
    /** Vault path of the file to preview. */
    linktext: string;
    /** When false the listener is not attached (e.g. mobile or setting disabled). */
    enabled: boolean;
}

/**
 * Wires Obsidian's built-in page-preview popover to an element on hover.
 *
 * The popover is only triggered while the platform modifier (Ctrl on Windows/Linux,
 * Cmd on macOS) is held, mirroring Obsidian's native "require modifier" hover behavior.
 * Without this gate the preview fires on plain hover, triggering synchronous Obsidian
 * workspace handlers on every file row, which blocks the UI thread and makes file
 * switching feel sluggish.
 *
 * Uses `mouseover` (not `mouseenter`) so the modifier is re-checked as the pointer moves,
 * letting the preview appear when the user presses the modifier after entering the row.
 *
 * A stable `hoverParent` ref is reused across calls so Obsidian can properly dismiss
 * the previous popover when the pointer moves to a different file while the modifier
 * is held.
 */
export function useHoverPreview(ref: RefObject<HTMLElement | null>, { app, linktext, enabled }: UseHoverPreviewOptions): void {
    const hoverParentRef = useRef<{ hoverPopover: HoverPopover | null }>({ hoverPopover: null });

    useEffect(() => {
        const el = ref.current;
        if (!el || !enabled || !linktext) {
            return;
        }

        const hoverParent = hoverParentRef.current;

        const handleMouseOver = (event: MouseEvent) => {
            if (!Keymap.isModifier(event, 'Mod')) {
                return;
            }
            app.workspace.trigger('hover-link', {
                event,
                source: 'notebook-navigator',
                hoverParent,
                targetEl: el,
                linktext,
                sourcePath: linktext
            });
        };

        el.addEventListener('mouseover', handleMouseOver);
        return () => el.removeEventListener('mouseover', handleMouseOver);
    }, [ref, app, linktext, enabled]);
}
