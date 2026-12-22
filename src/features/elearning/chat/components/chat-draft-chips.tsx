import Chip from "@mui/material/Chip";

/** The picked images of a draft, each removable until it is being sent. */
export function ChatDraftChips({ images, disabled, onRemove }: { images: readonly File[]; disabled: boolean; onRemove: (index: number) => void }) {
  return images.map((file, index) => (
    <Chip disabled={disabled} key={`${file.name}-${index}`} label={file.name} onDelete={() => onRemove(index)} />
  ));
}
