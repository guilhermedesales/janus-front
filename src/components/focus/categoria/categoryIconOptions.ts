export interface CategoryIconGroup {
  id: string;
  label: string;
  icons: string[];
}

export const CATEGORY_ICON_GROUPS: CategoryIconGroup[] = [
  {
    id: "estudo",
    label: "Estudo",
    icons: [
      "BookOpen",
      "GraduationCap",
      "NotebookText",
      "PenTool",
      "LibraryBig",
      "Lightbulb",
    ],
  },
  {
    id: "trabalho",
    label: "Trabalho",
    icons: [
      "Briefcase",
      "Laptop",
      "Building2",
      "ClipboardList",
      "BarChart3",
      "Target",
    ],
  },
  {
    id: "pessoal",
    label: "Pessoal",
    icons: ["User", "Heart", "Home", "Calendar", "Gift", "PartyPopper"],
  },
  {
    id: "saude",
    label: "Saude",
    icons: ["Dumbbell", "HeartPulse", "Activity", "Apple", "MoonStar", "Footprints"],
  },
  {
    id: "criativo",
    label: "Criativo",
    icons: ["Palette", "Music", "Camera", "Sparkles", "WandSparkles", "Image"],
  },
  {
    id: "tecnologia",
    label: "Tecnologia",
    icons: ["Code", "Terminal", "Cpu", "Database", "Smartphone", "Wifi"],
  },
  {
    id: "financas",
    label: "Financas",
    icons: ["Wallet", "PiggyBank", "HandCoins", "Receipt", "Landmark", "BadgeDollarSign"],
  },
  {
    id: "viagem",
    label: "Viagem",
    icons: ["Plane", "Car", "Luggage", "Map", "Compass", "Globe"],
  },
  {
    id: "outros",
    label: "Outros",
    icons: ["ShoppingCart", "Mail", "Phone", "Coffee", "Zap", "Star", "Flag"],
  },
];

export const AVAILABLE_CATEGORY_ICONS = Array.from(
  new Set(CATEGORY_ICON_GROUPS.flatMap((group) => group.icons)),
);
