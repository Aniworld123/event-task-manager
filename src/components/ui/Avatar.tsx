import { avatarColor, initials } from "@/lib/format";

interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLS = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

export default function Avatar({ name, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${avatarColor(
        name
      )} ${SIZE_CLS[size]} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
