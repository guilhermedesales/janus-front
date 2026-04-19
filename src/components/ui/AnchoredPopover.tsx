import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";

interface AnchoredPopoverProps {
  isOpen: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  offset?: number;
  zIndex?: number;
  placement?: "bottom-start" | "bottom-end";
  flip?: boolean;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
}

interface PopoverPosition {
  top: number;
  left: number;
  maxHeight: number;
}

const VIEWPORT_PADDING = 8;

export default function AnchoredPopover({
  isOpen,
  anchorRef,
  onClose,
  children,
  className = "",
  offset = 8,
  zIndex = 70,
  placement = "bottom-start",
  flip = true,
  closeOnOutsideClick = true,
  closeOnEscape = true,
}: AnchoredPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<PopoverPosition>({
    top: -9999,
    left: -9999,
    maxHeight: 320,
  });

  const updatePosition = useCallback(() => {
    if (!isOpen) {
      return;
    }

    const anchor = anchorRef.current;
    const popover = popoverRef.current;

    if (!anchor || !popover) {
      return;
    }

    const anchorRect = anchor.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();

    let left = placement === "bottom-end" ? anchorRect.right - popoverRect.width : anchorRect.left;

    left = Math.min(
      Math.max(VIEWPORT_PADDING, left),
      window.innerWidth - popoverRect.width - VIEWPORT_PADDING,
    );

    let top = anchorRect.bottom + offset;
    let maxHeight = window.innerHeight - top - VIEWPORT_PADDING;

    if (flip) {
      const shouldFlipUp =
        top + popoverRect.height > window.innerHeight - VIEWPORT_PADDING &&
        anchorRect.top - offset - popoverRect.height > VIEWPORT_PADDING;

      if (shouldFlipUp) {
        top = anchorRect.top - popoverRect.height - offset;
        maxHeight = anchorRect.top - offset - VIEWPORT_PADDING;
      }
    }

    if (maxHeight < 120) {
      maxHeight = Math.max(120, window.innerHeight - VIEWPORT_PADDING * 2);
      top = Math.max(VIEWPORT_PADDING, top);
    }

    setPosition({
      top,
      left,
      maxHeight,
    });
  }, [anchorRef, flip, isOpen, offset, placement]);

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    const firstFrame = window.requestAnimationFrame(updatePosition);
    const secondFrame = window.requestAnimationFrame(updatePosition);

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleResizeOrScroll = () => {
      updatePosition();
    };

    window.addEventListener("resize", handleResizeOrScroll);
    window.addEventListener("scroll", handleResizeOrScroll, true);

    return () => {
      window.removeEventListener("resize", handleResizeOrScroll);
      window.removeEventListener("scroll", handleResizeOrScroll, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === "Escape") {
        onClose();
      }
    };

    const handleOutsideClick = (event: MouseEvent) => {
      if (!closeOnOutsideClick) {
        return;
      }

      const target = event.target as Node;

      if (popoverRef.current?.contains(target)) {
        return;
      }

      if (anchorRef.current?.contains(target)) {
        return;
      }

      onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [anchorRef, closeOnEscape, closeOnOutsideClick, isOpen, onClose]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, y: 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ duration: 0.14 }}
          style={{
            position: "fixed",
            top: position.top,
            left: position.left,
            zIndex,
            maxHeight: position.maxHeight,
          }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
