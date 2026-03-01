import { useCallback, useEffect, useRef, useState } from 'react';
import { updatePrompt } from '../api';
import { useDraftStore } from '../stores/useDraftStore';

interface AutosaveFields {
  title: string;
  notes: string;
  prompt_text: string;
}

export function useAutosave(promptId: string, initial: AutosaveFields) {
  const [fields, setFields] = useState<AutosaveFields>(initial);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const fieldsRef = useRef(fields);
  const { getDraft, setDraft, clearDraft } = useDraftStore();
  const initializedRef = useRef(false);

  // Initialize from draft or server data
  useEffect(() => {
    const draft = getDraft(promptId);
    if (draft && (draft.title !== initial.title || draft.notes !== initial.notes || draft.prompt_text !== initial.prompt_text)) {
      setFields(draft);
      setSaveStatus('unsaved');
    } else {
      setFields(initial);
      setSaveStatus('saved');
    }
    initializedRef.current = true;
  }, [promptId, initial.title, initial.notes, initial.prompt_text]);

  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  const doSave = useCallback(async () => {
    setSaveStatus('saving');
    try {
      await updatePrompt(promptId, fieldsRef.current);
      clearDraft(promptId);
      setSaveStatus('saved');
    } catch {
      setSaveStatus('unsaved');
    }
  }, [promptId, clearDraft]);

  const onChange = useCallback(
    (field: keyof AutosaveFields, value: string) => {
      const next = { ...fieldsRef.current, [field]: value };
      setFields(next);
      setDraft(promptId, next);
      setSaveStatus('unsaved');

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(doSave, 600);
    },
    [promptId, doSave, setDraft],
  );

  const onBlur = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    doSave();
  }, [doSave]);

  // Save on unmount / beforeunload
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Draft is already in localStorage via setDraft on every keystroke
      // Try a synchronous save as best effort
      if (fieldsRef.current) {
        navigator.sendBeacon?.(
          `/api/prompts/${promptId}`,
          new Blob([JSON.stringify(fieldsRef.current)], { type: 'application/json' }),
        );
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (timerRef.current) clearTimeout(timerRef.current);
      // Save on route change
      if (saveStatus === 'unsaved') {
        updatePrompt(promptId, fieldsRef.current).then(() => clearDraft(promptId)).catch(() => {});
      }
    };
  }, [promptId, saveStatus, clearDraft]);

  return { fields, onChange, onBlur, saveStatus };
}
