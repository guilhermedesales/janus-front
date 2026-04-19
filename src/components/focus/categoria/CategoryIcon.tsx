import * as Icons from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { CSSProperties, ComponentType } from "react";

interface CategoryIconProps {
  iconName: string;
  className?: string;
  size?: number;
  style?: CSSProperties;
}

type LucideComponent = ComponentType<LucideProps>;
const iconRegistry = Icons as unknown as Record<string, LucideComponent>;

export default function CategoryIcon({
  iconName,
  className = "",
  size = 20,
  style,
}: CategoryIconProps) {
  const IconComponent = iconRegistry[iconName] ?? Icons.Circle;

  return <IconComponent className={className} size={size} style={style} />;
}
