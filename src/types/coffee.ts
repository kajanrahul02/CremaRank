export type RoastCategory = 'Light' | 'Medium' | 'Dark';

export type SortOption = 'votes_desc' | 'votes_asc' | 'name_asc';

export interface CoffeeItem {
  id: number;
  name: string;
  origin: string;
  roast: RoastCategory;
  roastLabel: string;
  process: string;
  notes: string;
  elevation: string;
  votes: number;
  imageUrl: string;
  rank: number;
  sharePercent: number;
  isLeader: boolean;
  userVoted?: boolean;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface VoteRecord {
  id: string;
  userId: string;
  itemId: number;
  itemName: string;
  itemOrigin: string;
  itemImageUrl: string;
  roast: RoastCategory;
  createdAt: string;
}

export interface RoastBreakdownItem {
  roast: RoastCategory;
  votes: number;
  coffeeCount: number;
  sharePercent: number;
}

export interface ActivityPoint {
  label: string;
  votes: number;
  cumulative: number;
}

export interface AnalyticsSummary {
  totalVotes: number;
  totalCoffees: number;
  registeredVoters: number;
  totalAccountVotes: number;
  averageVotes: number;
  leader: CoffeeItem | null;
  distribution: CoffeeItem[];
  roastBreakdown: RoastBreakdownItem[];
  activitySeries: ActivityPoint[];
}
