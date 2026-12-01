import { useState, useCallback, useMemo } from "react";

export interface ModalState<T extends string = string, P = unknown> {
  type: T | null;
  payload: P | null;
}

/**
 * Unified modal state hook replacing multiple boolean + selectedItem useState pairs.
 */
export function useModalState<T extends string = string, P = unknown>(
  initialType: T | null = null,
  initialPayload: P | null = null
) {
  const [modal, setModal] = useState<ModalState<T, P>>({
    type: initialType,
    payload: initialPayload,
  });

  const open = useCallback((type: T, payload: P | null = null) => {
    setModal({ type, payload });
  }, []);

  const close = useCallback(() => {
    setModal({ type: null, payload: null });
  }, []);

  const isOpen = useCallback((type: T) => modal.type === type, [modal.type]);

  return useMemo(
    () => ({
      modal,
      type: modal.type,
      payload: modal.payload,
      open,
      close,
      isOpen,
    }),
    [modal, open, close, isOpen]
  );
}
