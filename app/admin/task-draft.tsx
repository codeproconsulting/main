import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useBlocker, useNavigation } from 'react-router';

// One write at a time. The form owns its text. Only keep the identity of the
// unsaved form here so a second form cannot silently replace a draft.
export function useTaskDraft(repairDirty = false, saved?: object, discardRepair?: () => void) {
  const [active, setActive] = useState('');
  const [reset, setReset] = useState(0);
  const submitting = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastField = useRef<HTMLElement | null>(null);
  const navigation = useNavigation();
  const dirty = !!active || repairDirty;
  const busy = navigation.state !== 'idle';
  const blocker = useBlocker(() => dirty && !submitting.current);

  useEffect(() => {
    if (!saved) return;
    setActive('');
    lastField.current = null;
  }, [saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    const el = dialog.current;
    if (blocker.state !== 'blocked' || !el) return;
    el.showModal();
    return () => el.close();
  }, [blocker.state]);
  function keep() {
    if (blocker.state !== 'blocked') return;
    blocker.reset();
    requestAnimationFrame(() => lastField.current?.focus());
  }
  function discard() {
    lastField.current = null;
    setActive('');
    setReset((previous) => previous + 1);
  }
  function guard(key: string, frozen = false, onDiscard?: () => void) {
    const repair = key === 'repair';
    const disabled = busy || frozen || !!(active && active !== key) || (!repair && repairDirty);
    function markChanged(field: HTMLElement) {
      if (disabled) return;
      lastField.current = field;
      if (!repair) setActive(key);
    }
    return {
      reset,
      disabled,
      markChanged,
      onChange(event: FormEvent<HTMLFormElement>) {
        markChanged(event.target as HTMLElement);
      },
      onSubmit(event: FormEvent<HTMLFormElement>) {
        if (disabled || submitting.current) {
          event.preventDefault();
          return;
        }
        submitting.current = true;
        queueMicrotask(() => {
          submitting.current = false;
        });
      },
      controls:
        active === key ? (
          <div className="task-draft-controls">
            <span role="status">Unsaved changes</span>
            <button
              className="crm-button secondary"
              disabled={busy}
              type="button"
              onClick={() => {
                discard();
                onDiscard?.();
              }}
            >
              Discard draft
            </button>
          </div>
        ) : null,
    };
  }
  return {
    guard,
    prompt:
      blocker.state === 'blocked' ? (
        <dialog
          ref={dialog}
          className="lead-batch-dialog"
          aria-labelledby="task-draft-title"
          onCancel={(event) => {
            event.preventDefault();
            keep();
          }}
        >
          <h2 id="task-draft-title">Discard unsaved changes?</h2>
          <p>Leaving will clear your work on this page.</p>
          <div className="lead-controls">
            <button type="button" className="crm-button" onClick={keep}>
              Keep editing
            </button>
            <button
              type="button"
              className="crm-button secondary"
              onClick={() => {
                discard();
                discardRepair?.();
                blocker.proceed();
              }}
            >
              Discard and leave
            </button>
          </div>
        </dialog>
      ) : null,
  };
}
export type TaskFormGuard = ReturnType<ReturnType<typeof useTaskDraft>['guard']>;
