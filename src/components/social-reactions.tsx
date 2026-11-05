import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useState } from "react";

import {
  socialReactionKeys,
  type SocialReactionKey,
  type SocialReactionSummary as SocialReactionSummaryType,
} from "@/types/social-reactions";
import { useDebouncedCallback } from "@/hooks/use-paced-callback";

const LIKE_BLUE = "#1877f2";
const LOVE_RED = "#f33e58";
const WARM_YELLOW = "#f7b125";
const ANGRY_ORANGE = "#e9710f";

type ReactionVisual = {
  activeColor: string;
  glyph: string;
  liftGlyph?: boolean;
  label: string;
};

const reactionVisuals: Record<SocialReactionKey, ReactionVisual> = {
  like: { activeColor: LIKE_BLUE, glyph: "👍", label: "Thích" },
  love: { activeColor: LOVE_RED, glyph: "❤", liftGlyph: true, label: "Yêu thích" },
  care: { activeColor: WARM_YELLOW, glyph: "🥰", label: "Thương thương" },
  haha: { activeColor: WARM_YELLOW, glyph: "😆", label: "Haha" },
  wow: { activeColor: WARM_YELLOW, glyph: "😮", label: "Wow" },
  sad: { activeColor: WARM_YELLOW, glyph: "😢", label: "Buồn" },
  angry: { activeColor: ANGRY_ORANGE, glyph: "😡", label: "Phẫn nộ" },
};

type SocialReactionActionProps = {
  activeReaction: SocialReactionKey | null;
  compact?: boolean;
  idleLabel?: string;
  onReaction: (reaction: SocialReactionKey) => void;
};

export function SocialReactionAction({
  activeReaction,
  compact,
  idleLabel = "Thích",
  onReaction,
}: SocialReactionActionProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useDebouncedCallback(() => setPickerOpen(false), 180);
  const activeMeta = activeReaction ? reactionVisuals[activeReaction] : null;

  function openPicker() {
    closePicker.cancel();
    setPickerOpen(true);
  }

  function scheduleClose() {
    closePicker.run();
  }

  function chooseReaction(reaction: SocialReactionKey) {
    closePicker.cancel();
    onReaction(reaction);
    setPickerOpen(false);
  }

  return (
    <Box
      sx={{ display: "inline-flex", justifyContent: "center", position: "relative" }}
      onBlur={scheduleClose}
      onFocus={openPicker}
      onMouseEnter={openPicker}
      onMouseLeave={scheduleClose}
    >
      <ButtonBase
        sx={{
          alignItems: "center",
          borderRadius: 2,
          color: activeMeta ? activeMeta.activeColor : "text.secondary",
          display: "inline-flex",
          fontWeight: "fontWeightMedium",
          gap: 1,
          height: compact ? "auto" : 40,
          justifyContent: "center",
          p: compact ? 0 : undefined,
          transition: "background-color 0.15s, color 0.15s",
          typography: compact ? "caption" : "body2",
          width: compact ? undefined : "100%",
          "&:hover": compact ? { color: LIKE_BLUE } : { bgcolor: "action.hover" },
        }}
        type="button"
        onClick={() => onReaction(activeReaction ?? "like")}
        onMouseEnter={openPicker}
      >
        <Box
          component="span"
          sx={{ display: "grid", height: 20, lineHeight: 1, placeItems: "center", transform: activeMeta ? "scale(1.1)" : "none", transition: "transform 0.15s", typography: "body1", width: 20 }}
        >
          {activeMeta ? activeMeta.glyph : reactionVisuals.like.glyph}
        </Box>
        {activeMeta ? activeMeta.label : idleLabel}
      </ButtonBase>

      <Box
        sx={{
          alignItems: "center",
          bgcolor: "common.white",
          border: "1px solid rgba(0,0,0,0.1)",
          borderRadius: 9999,
          bottom: "100%",
          boxShadow: 1,
          display: "flex",
          height: 50,
          left: "50%",
          mb: 0.75,
          opacity: pickerOpen ? 1 : 0,
          pointerEvents: pickerOpen ? "auto" : "none",
          position: "absolute",
          px: 0.75,
          transform: `translateX(-50%) translateY(${pickerOpen ? 0 : 6}px) scale(${pickerOpen ? 1 : 0.95})`,
          transition: "opacity 150ms ease-out, transform 150ms ease-out",
          zIndex: 50,
        }}
        onMouseEnter={openPicker}
        onMouseLeave={scheduleClose}
      >
        <Box component="span" sx={{ height: 12, left: 0, position: "absolute", right: 0, top: "100%" }} />
        {socialReactionKeys.map((reaction) => (
          <ButtonBase
            key={reaction}
            aria-label={reactionVisuals[reaction].label}
            sx={{ borderRadius: "50%", display: "grid", height: 44, placeItems: "center", position: "relative", transition: "background-color 0.15s", width: 44, "&:hover": { bgcolor: "action.hover" } }}
            title={reactionVisuals[reaction].label}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              chooseReaction(reaction);
            }}
            onMouseDown={(event) => event.preventDefault()}
          >
            <SocialReactionGlyph reaction={reaction} selected={activeReaction === reaction} size="picker" />
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

type SocialReactionSummaryProps = {
  emptyLabel?: string;
  reactions: SocialReactionSummaryType;
  total: number;
};

export function SocialReactionSummary({ emptyLabel = "Hãy là người đầu tiên thả cảm xúc", reactions, total }: SocialReactionSummaryProps) {
  const activeReactions = socialReactionKeys.filter((reaction) => reactions[reaction].count > 0).slice(0, 3);

  if (total === 0) {
    return <span>{emptyLabel}</span>;
  }

  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 0 }}>
      <Box component="span" sx={{ display: "flex", "& > * + *": { ml: -0.5 } }}>
        {activeReactions.map((reaction) => (
          <SocialReactionGlyph key={reaction} reaction={reaction} size="summary" />
        ))}
      </Box>
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{total}</Box>
    </Box>
  );
}

export function SocialReactionCountBadge({ reactions, total }: SocialReactionSummaryProps) {
  const topReaction = socialReactionKeys.find((reaction) => reactions[reaction].count > 0) ?? "like";

  if (total === 0) {
    return null;
  }

  return (
    <Box component="span" sx={{ alignItems: "center", bgcolor: "common.white", borderRadius: 9999, boxShadow: 1, display: "inline-flex", gap: 0.5, px: 0.75, py: 0.25 }}>
      <SocialReactionGlyph reaction={topReaction} size="tiny" />
      {total}
    </Box>
  );
}

const glyphSizes = {
  picker: { box: 40, emoji: "2rem", circle: "1.5rem", ring: 2 },
  summary: { box: 24, emoji: "1.125rem", circle: "0.8125rem", ring: 2 },
  tiny: { box: 16, emoji: "0.75rem", circle: "0.5625rem", ring: 1 },
} as const;

function SocialReactionGlyph({
  reaction,
  selected,
  size,
}: {
  reaction: SocialReactionKey;
  selected?: boolean;
  size: "picker" | "summary" | "tiny";
}) {
  const visual = reactionVisuals[reaction];
  const isCircleReaction = reaction === "like" || reaction === "love";
  const dims = glyphSizes[size];
  const ring = selected ? 3 : isCircleReaction ? dims.ring : 0;

  return (
    <Box
      component="span"
      sx={{
        bgcolor: isCircleReaction ? visual.activeColor : "transparent",
        borderRadius: "50%",
        boxShadow: [ring ? `0 0 0 ${ring}px white` : null, isCircleReaction || selected ? "0 1px 2px rgba(0,0,0,0.12)" : null].filter(Boolean).join(", ") || "none",
        color: isCircleReaction ? "common.white" : undefined,
        display: "grid",
        flexShrink: 0,
        fontSize: isCircleReaction ? dims.circle : dims.emoji,
        height: dims.box,
        placeItems: "center",
        width: dims.box,
      }}
    >
      <Box component="span" sx={{ color: visual.liftGlyph ? "common.white" : undefined, lineHeight: 1, transform: visual.liftGlyph ? "translateY(-1px)" : undefined }}>{visual.glyph}</Box>
    </Box>
  );
}
