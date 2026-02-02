import * as Icons from "lucide-react";

interface DynamicIconProps {
  iconName: string;
  size?: number;
  color?: string;
}

const DynamicIcon: React.FC<DynamicIconProps> = ({
  iconName,
  size = 24,
  color = "currentColor"
}) => {
  const LucideIcon = Icons[iconName as keyof typeof Icons];

  if (!LucideIcon) {
    return <Icons.HelpCircle size={size} color={color} />;
  }

  // @ts-ignore
  return <LucideIcon size={size} color={color} />;
};

export default DynamicIcon;
