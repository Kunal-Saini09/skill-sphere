export default function ReorderControls({ index, count, onMoveUp, onMoveDown, onRemove }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <button
        type="button"
        onClick={onMoveUp}
        disabled={index === 0}
        aria-label="Move up"
        className="h-6 w-6 border border-rule text-xs text-ink/60 hover:bg-parchment disabled:opacity-20"
      >
        ↑
      </button>
      <button
        type="button"
        onClick={onMoveDown}
        disabled={index === count - 1}
        aria-label="Move down"
        className="h-6 w-6 border border-rule text-xs text-ink/60 hover:bg-parchment disabled:opacity-20"
      >
        ↓
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove"
        className="h-6 w-6 border border-clay/40 text-xs text-clay hover:bg-clay/10"
      >
        ✕
      </button>
    </div>
  );
}
