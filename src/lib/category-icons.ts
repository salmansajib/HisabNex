import {
  Baby,
  Bike,
  BookOpen,
  BriefcaseBusiness,
  Bus,
  Cake,
  Car,
  Cigarette,
  Coffee,
  CupSoda,
  Dices,
  Droplets,
  Dumbbell,
  Ellipsis,
  Film,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandHeart,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Music,
  PawPrint,
  Pill,
  Plane,
  ReceiptText,
  Scissors,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sprout,
  Stethoscope,
  Trophy,
  Tv,
  Users,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

type CategoryIcon = { icon: LucideIcon; label: string; words: string };

/**
 * The icons a category can have. The key is what is saved in `expense_categories.icon`, so
 * never rename one. `words` are names that suggest the icon while a category is being named,
 * separated by spaces (see `suggestIcon`).
 */
export const CATEGORY_ICONS: Record<string, CategoryIcon> = {
  utensils: { icon: Utensils, label: "Food", words: "food restaurant lunch dinner breakfast meal eating khabar খাবার" },
  coffee: { icon: Coffee, label: "Tea and coffee", words: "tea coffee cafe cha chai চা" },
  "cup-soda": { icon: CupSoda, label: "Drinks", words: "drink juice soda" },
  cake: { icon: Cake, label: "Sweets", words: "cake sweet dessert birthday bakery mishti মিষ্টি" },
  cigarette: { icon: Cigarette, label: "Cigarettes", words: "cigarette smoking smoke tobacco" },
  "shopping-cart": { icon: ShoppingCart, label: "Groceries", words: "grocery groceries market supermarket bazar bazaar বাজার" },
  "shopping-bag": { icon: ShoppingBag, label: "Shopping", words: "shopping shop online" },
  shirt: { icon: Shirt, label: "Clothes", words: "cloth clothes clothing fashion laundry shoe tailor" },
  scissors: { icon: Scissors, label: "Haircut", words: "haircut hair salon barber beauty parlour parlor" },
  bus: { icon: Bus, label: "Transport", words: "transport bus commute fare rickshaw train metro" },
  car: { icon: Car, label: "Car", words: "car taxi uber parking cng" },
  bike: { icon: Bike, label: "Bike", words: "bike bicycle motorcycle motorbike cycle pathao" },
  fuel: { icon: Fuel, label: "Fuel", words: "fuel petrol diesel octane" },
  plane: { icon: Plane, label: "Travel", words: "travel trip flight holiday vacation tour hotel" },
  home: { icon: House, label: "Home", words: "home house rent flat apartment mess" },
  receipt: { icon: ReceiptText, label: "Bills", words: "bill utility utilities tax fee" },
  zap: { icon: Zap, label: "Electricity", words: "electricity electric power current" },
  droplets: { icon: Droplets, label: "Water", words: "water wasa" },
  flame: { icon: Flame, label: "Gas", words: "gas cylinder cooking" },
  wifi: { icon: Wifi, label: "Internet", words: "internet wifi broadband" },
  smartphone: { icon: Smartphone, label: "Phone", words: "phone mobile recharge flexiload data sim" },
  tv: { icon: Tv, label: "Subscriptions", words: "tv subscription netflix streaming dish cable" },
  laptop: { icon: Laptop, label: "Electronics", words: "laptop computer electronics gadget software" },
  sofa: { icon: Sofa, label: "Furniture", words: "furniture household decor" },
  wrench: { icon: Wrench, label: "Repairs", words: "repair maintenance service fix tool" },
  sprout: { icon: Sprout, label: "Garden", words: "garden plant farm" },
  "heart-pulse": { icon: HeartPulse, label: "Health", words: "health medical hospital" },
  pill: { icon: Pill, label: "Medicine", words: "medicine pharmacy drug ওষুধ" },
  stethoscope: { icon: Stethoscope, label: "Doctor", words: "doctor clinic checkup dentist" },
  dumbbell: { icon: Dumbbell, label: "Gym", words: "gym fitness workout exercise" },
  "graduation-cap": { icon: GraduationCap, label: "Education", words: "education school college university tuition course exam" },
  book: { icon: BookOpen, label: "Books", words: "book reading stationery magazine" },
  briefcase: { icon: BriefcaseBusiness, label: "Work", words: "work office business job" },
  users: { icon: Users, label: "Family", words: "family parents friend wife husband" },
  baby: { icon: Baby, label: "Children", words: "baby child children kid" },
  paw: { icon: PawPrint, label: "Pets", words: "pet cat dog vet" },
  gift: { icon: Gift, label: "Gifts", words: "gift present wedding eid" },
  heart: { icon: HandHeart, label: "Donations", words: "donation charity zakat sadaqah" },
  film: { icon: Film, label: "Entertainment", words: "entertainment movie cinema fun" },
  music: { icon: Music, label: "Music", words: "music concert spotify" },
  gamepad: { icon: Gamepad2, label: "Video games", words: "gaming videogame playstation" },
  dices: { icon: Dices, label: "Board games", words: "game carrom caram ludo card chess" },
  trophy: { icon: Trophy, label: "Sports", words: "sport cricket football badminton" },
  bank: { icon: Landmark, label: "Bank", words: "bank loan emi interest savings" },
  shield: { icon: ShieldCheck, label: "Insurance", words: "insurance security" },
  "circle-ellipsis": { icon: Ellipsis, label: "Other", words: "other misc miscellaneous" },
};

export const isCategoryIcon = (key: string) => Object.hasOwn(CATEGORY_ICONS, key);

/** The icon that fits a category name, from a whole word in it: "Tea & snacks" gives the cup. */
export function suggestIcon(name: string): string | null {
  for (const word of name.toLowerCase().split(/[\s&,/._-]+/)) {
    if (!word) continue;
    for (const [key, { words }] of Object.entries(CATEGORY_ICONS)) {
      if (words.split(" ").some((w) => word === w || word === `${w}s`)) return key;
    }
  }
  return null;
}
