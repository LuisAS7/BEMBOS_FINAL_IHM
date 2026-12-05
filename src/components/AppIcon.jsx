import {
  Accessibility, ArrowLeft, BadgePercent, Banknote, Bike, Check,
  ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock3, Copy, CreditCard,
  Drumstick, Flame, GlassWater, GraduationCap, Heart, House, Leaf, LocateFixed,
  Mail, MapPin, Mic, MicOff, Minus, Navigation, Package, Pause, Pencil, Phone, Play,
  Plus, ReceiptText, RotateCcw, Search, Sandwich, ShieldCheck, ShoppingBasket, ShoppingCart, Sparkles, Square,
  Star, Store, TicketPercent, Trash2, TriangleAlert, UserRound, Wallet,
  UtensilsCrossed, X, Zap,
  ArrowDown, ArrowRight, ArrowUp, ChefHat, ChevronDown, ChevronUp, CircleX, Info, LogIn, LogOut, Menu, PackageCheck, UserPlus,
  Crosshair, Download, FileText, MessageSquareText, ZoomIn, ZoomOut
} from 'lucide-react'

const ICONS={
  Accessibility,ArrowLeft,BadgePercent,Banknote,Bike,Check,ChevronLeft,
  ChevronRight,CircleAlert,CircleCheck,Clock3,Copy,CreditCard,Drumstick,Flame,
  GlassWater,GraduationCap,Heart,House,Leaf,LocateFixed,Mail,MapPin,Mic,MicOff,
  Minus,Navigation,Package,Pause,Pencil,Phone,Play,Plus,ReceiptText,RotateCcw,Search,Sandwich,
  ShieldCheck,ShoppingBasket,ShoppingCart,Sparkles,Square,Star,Store,TicketPercent,
  Trash2,TriangleAlert,UserRound,Wallet,UtensilsCrossed,X,Zap,
  ArrowDown,ArrowRight,ArrowUp,ChefHat,ChevronDown,ChevronUp,CircleX,Info,LogIn,LogOut,Menu,PackageCheck,UserPlus,
  Crosshair,Download,FileText,MessageSquareText,ZoomIn,ZoomOut
}

export default function AppIcon({name,size=18,strokeWidth=2,className,fill}){
  const Icon=ICONS[name]
  if(!Icon)throw new Error('Icono Lucide no registrado: '+name)
  return <Icon size={size} strokeWidth={strokeWidth} className={className} fill={fill||"none"} aria-hidden="true" focusable="false"/>
}
