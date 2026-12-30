import { type RefObject, useEffect } from 'react';

const MIN_HEIGHT = 140;

interface Parts {
  root: HTMLElement;
  menu: HTMLElement;
  /** Missing when it is left out for lack of options. */
  list: HTMLElement | null;
}

/** Puts the menu under the control, or above it when only that side has the room. */
function place({ root, menu, list }: Parts, maxHeight: number) {
  const control = root.getBoundingClientRect();
  const view = window.visualViewport!;
  // Seen from where the rects count. That is not offsetTop in Safari, which counts them from the visible part.
  const viewTop = view.pageTop - window.scrollY;
  const viewBottom = viewTop + view.height;
  // The keyboard of a phone can cover the control.
  const controlTop = Math.min(control.top, viewBottom);
  // With a CSS zoom around the select, a pixel of the window is not a pixel of the menu. Older browsers cannot tell.
  const zoom = menu.currentCSSZoom ?? 1;
  const style = getComputedStyle(menu);
  const gap = parseFloat(style.marginTop);
  const room = {
    bottom: (viewBottom - control.bottom) / zoom - gap,
    top: (controlTop - viewTop) / zoom - gap,
  };

  menu.style.setProperty('--vselect-width', `${control.width / zoom}px`);
  const fullHeight = menu.offsetHeight + (list ? list.scrollHeight - list.clientHeight : 0);
  const height = Math.min(fullHeight, maxHeight);

  // Only leaves the side it is on when it has to, so it does not jump while a search changes its size.
  let side: keyof typeof room = menu.dataset.side === 'top' ? 'top' : 'bottom';
  const other = side === 'top' ? 'bottom' : 'top';
  if (room[side] < height && room[side] < room[other]) side = other;

  // Writing the same again would still count as a change in the DOM.
  if (menu.dataset.side !== side) menu.dataset.side = side;
  menu.style.maxHeight = `${Math.min(maxHeight, Math.max(room[side], MIN_HEIGHT))}px`;

  // Where the margin of the menu starts, and that is as wide as the gap.
  const top = side === 'bottom' ? control.bottom / zoom : controlTop / zoom - gap - menu.offsetHeight - gap;
  // Not offsetWidth, which is rounded.
  const width = parseFloat(style.width);
  // Only makes a difference to a menu that is wider or narrower than the control.
  const isAtEnd = style.getPropertyValue('--vselect-align').includes('end');
  const isAtRight = isAtEnd !== (style.direction === 'rtl');
  const wantedLeft = isAtRight ? control.right / zoom - width : control.left / zoom;
  const lastLeft = document.documentElement.clientWidth / zoom - width;
  const left = Math.max(0, Math.min(wantedLeft, lastLeft));
  menu.style.inset = `${top + window.scrollY / zoom}px auto auto ${left + window.scrollX / zoom}px`;
}

interface Config {
  isOpen: boolean;
  rootRef: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLElement | null>;
  listRef: RefObject<HTMLElement | null>;
  maxHeight: number;
}

/** Shows the menu above everything else on the page and keeps it next to the control. */
export function useMenuPlacement({ isOpen, rootRef, menuRef, listRef, maxHeight }: Config) {
  // After every render: picking, searching and loading change the size of the control and of the menu.
  useEffect(() => {
    const parts = { root: rootRef.current, menu: menuRef.current, list: listRef.current };
    const { menu } = parts;
    if (!isOpen || !menu) return;
    if (menu.showPopover && !menu.matches(':popover-open')) menu.showPopover();
    // Not any earlier: Safari 17 leaves a menu in its old place when it was there before it became a popover.
    menu.style.display ||= 'flex';
    // Where there are no popovers (old browsers, jsdom), the stylesheet puts the menu under the control.
    if (!menu.showPopover) return;

    // On every frame, since nothing tells when something else on the page moves the control.
    let frame: number;
    const follow = () => {
      place(parts as Parts, maxHeight);
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });
}
