import {
  CalendarDays,
  FolderKanban,
  Headphones,
  Home,
  Sparkles,
  Users,
  WalletCards,
  WandSparkles,
} from 'lucide-react';

export const images = {
  hero: 'https://images.pexels.com/photos/16976062/pexels-photo-16976062.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  djOne: 'https://images.pexels.com/photos/26346478/pexels-photo-26346478.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  djTwo: 'https://images.pexels.com/photos/18259395/pexels-photo-18259395.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  djThree: 'https://images.pexels.com/photos/18164845/pexels-photo-18164845.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  djFour: 'https://images.pexels.com/photos/3894547/pexels-photo-3894547.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  artist: 'https://images.pexels.com/photos/7921826/pexels-photo-7921826.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

export const navItems = [
  { label: 'Visão geral', icon: Home },
  { label: 'Agenda', icon: CalendarDays },
  { label: 'DJs', icon: Headphones },
  { label: 'Artistas', icon: Sparkles },
  { label: 'Produtores', icon: Users },
];

export const workspaceItems = [
  { label: 'Projetos', icon: FolderKanban },
  { label: 'Financeiro', icon: WalletCards },
  { label: 'Marketing', icon: WandSparkles },
];
