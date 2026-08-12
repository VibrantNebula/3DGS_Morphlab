export interface CinematicShortcutTarget {
  readonly isContentEditable?: boolean;
  readonly tagName?: string;
}

export function shouldStartCinematicPreviewFromKeyboard({
  canPreview,
  code,
  target,
}: {
  readonly canPreview: boolean;
  readonly code: string;
  readonly target: CinematicShortcutTarget | null;
}): boolean {
  return code === "Space" && canPreview && !isEditableShortcutTarget(target);
}

function isEditableShortcutTarget(target: CinematicShortcutTarget | null): boolean {
  if (!target) {
    return false;
  }
  const tagName = target.tagName?.toLowerCase();
  return (
    Boolean(target.isContentEditable) ||
    tagName === "input" ||
    tagName === "select" ||
    tagName === "textarea" ||
    tagName === "button"
  );
}
