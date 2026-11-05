import { memo, type MouseEvent } from "react";
import BookMarked from "@mui/icons-material/BookmarkAdded";
import ClipboardList from "@mui/icons-material/Assignment";
import FileCheck from "@mui/icons-material/Task";
import FileText from "@mui/icons-material/Article";
import GraduationCap from "@mui/icons-material/School";
import Headphones from "@mui/icons-material/Headphones";
import HelpCircle from "@mui/icons-material/HelpOutlineOutlined";
import ImageIcon from "@mui/icons-material/Image";
import LinkIcon from "@mui/icons-material/Link";
import Presentation from "@mui/icons-material/Slideshow";
import Video from "@mui/icons-material/Videocam";

import { LearningResourceExplorerTreeRow, WindowsFolderIcon } from "@/components/learning-resources/explorer-ui";
import { TaxonomyIcon, type TaxonomyRole } from "@/features/lcms/admin-operations/components/learning-resource-authoring-icons";
import type { StudioNode, StudioNodeKind } from "@/features/lcms/admin-operations/types/learning-resource-authoring";

export const ExplorerTreeRow = memo(function ExplorerTreeRow({
  node,
  depth = 0,
  selected,
  expanded,
  onSelectNode,
  onToggleNode,
  onCreateChild,
  onOpenContextMenu,
}: {
  node: StudioNode;
  depth?: number;
  selected: boolean;
  expanded: boolean;
  onSelectNode: (id: string) => void;
  onToggleNode: (id: string) => void;
  onCreateChild: (node: StudioNode) => void;
  onOpenContextMenu: (event: MouseEvent, node: StudioNode) => void;
}) {
  const hasChildren = node.children.length > 0;

  return (
    <LearningResourceExplorerTreeRow
      label={node.label}
      title={node.label}
      depth={depth}
      indentBase={22}
      selected={selected}
      expanded={expanded}
      hasChildren={hasChildren}
      icon={getNodeIcon(node, selected || expanded)}
      onSelect={() => onSelectNode(node.id)}
      onToggle={() => onToggleNode(node.id)}
      onAction={() => onCreateChild(node)}
      actionDisabled={!node.optionId}
      onContextMenu={(event) => onOpenContextMenu(event, node)}
    />
  );
});

export function getNodeIcon(node: StudioNode, expanded?: boolean) {
  const displayKind = node.metadata?.displayKind;
  const taxonomyRole = getNodeTaxonomyRole(node);
  if (taxonomyRole) {
    return <TaxonomyIcon iconId={node.metadata?.iconId} iconColor={node.metadata?.iconColor} role={taxonomyRole} open={expanded} />;
  }
  if (displayKind === "lecture") {
    return <Presentation fontSize="small" />;
  }
  if (displayKind === "exercise") {
    return <FileCheck fontSize="small" />;
  }
  if (displayKind === "resource") {
    return <FileText fontSize="small" />;
  }
  if (
    node.kind === "group" ||
    node.kind === "folder" ||
    node.kind === "category" ||
    node.kind === "bookSeries" ||
    node.kind === "lesson" ||
    node.kind === "section"
  ) {
    return <WindowsFolderIcon open={expanded} />;
  }
  if (node.kind === "topic" && node.children.length > 0) {
    return <WindowsFolderIcon open={expanded} />;
  }
  if (node.kind === "topic") {
    return <FileText fontSize="small" />;
  }

  const text = `${node.label} ${node.description ?? ""}`.toLowerCase();
  if (text.includes("audio") || text.includes("âm thanh") || text.includes("phát âm")) {
    return <Headphones fontSize="small" />;
  }
  if (text.includes("ppt") || text.includes("slide") || text.includes("bài giảng điện tử") || text.includes("presentation")) {
    return <Presentation fontSize="small" />;
  }
  if (text.includes("giáo án") || text.includes("kế hoạch")) {
    return <ClipboardList fontSize="small" />;
  }
  if (text.includes("kiểm tra") || text.includes("quiz") || text.includes("question") || text.includes("bài tập")) {
    return <FileCheck fontSize="small" />;
  }
  if (text.includes("video") || text.includes("hoạt hình")) {
    return <Video fontSize="small" />;
  }
  if (text.includes("tranh") || text.includes("ảnh") || text.includes("image")) {
    return <ImageIcon fontSize="small" />;
  }
  if (text.includes("link") || text.includes("liên kết")) {
    return <LinkIcon fontSize="small" />;
  }
  if (text.includes("sách") || text.includes("giáo trình")) {
    return <BookMarked fontSize="small" />;
  }
  if (text.includes("unit") || text.includes("lesson") || text.includes("bài ")) {
    return <GraduationCap fontSize="small" />;
  }
  return <HelpCircle fontSize="small" />;
}

export function getNodeTileIcon(node: StudioNode, expanded?: boolean) {
  const taxonomyRole = getNodeTaxonomyRole(node);
  if (taxonomyRole) {
    return <TaxonomyIcon iconId={node.metadata?.iconId} iconColor={node.metadata?.iconColor} role={taxonomyRole} open={expanded} size="lg" />;
  }
  return getNodeIcon(node, expanded);
}

function getNodeTaxonomyRole(node: StudioNode): TaxonomyRole | null {
  if (node.metadata?.taxonomyRole === "level" || node.kind === "group" || node.kind === "category" || node.kind === "bookSeries") {
    return "level";
  }
  if (node.metadata?.taxonomyRole === "topic" || node.kind === "lesson" || node.kind === "section" || node.kind === "topic") {
    return "topic";
  }
  return null;
}

export function getNodeKindLabel(kind: StudioNodeKind) {
  const labels: Record<StudioNodeKind, string> = {
    group: "Level",
    lesson: "Chủ đề",
    bookSeries: "Bộ sách / Chương trình",
    category: "Level",
    folder: "Nhóm hệ thống",
    section: "Chủ đề",
    topic: "Chủ đề",
  };
  return labels[kind] ?? kind;
}

export function flattenVisibleNodes(nodes: StudioNode[], expandedNodeIds: Set<string>, depth = 0): Array<{ node: StudioNode; depth: number }> {
  return nodes.flatMap((node) => [
    { node, depth },
    ...(expandedNodeIds.has(node.id) ? flattenVisibleNodes(node.children, expandedNodeIds, depth + 1) : []),
  ]);
}

export function filterTree(nodes: StudioNode[], query: string): StudioNode[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return nodes;
  }

  return nodes
    .map((node) => {
      const children = filterTree(node.children, normalizedQuery);
      const matched = node.label.toLowerCase().includes(normalizedQuery) || node.kind.toLowerCase().includes(normalizedQuery);
      return matched || children.length ? { ...node, children } : null;
    })
    .filter(Boolean) as StudioNode[];
}
