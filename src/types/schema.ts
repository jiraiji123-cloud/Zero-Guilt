/**
 * Zero Guilt — Drop-in Supabase-compatible TypeScript Schema
 * Tables: users, subscriptions, meals, meal_votes, gym_partners, daily_tallies, referrals
 */

export type UserRole = 'customer' | 'gym_partner' | 'admin';

export type PlanTier = 'CUT' | 'LEAN' | 'BULK';

export type CoupleCombo = 'CUT_CUT' | 'CUT_LEAN' | 'LEAN_BULK';

export type BillingCycle = 'intro' | 'weekly' | 'monthly';

export type DietPreference = 'chicken_egg' | 'egg_only' | 'veg_paneer_soya';

export type CuisineStyle = 'desi' | 'continental' | 'mix';

export type MealSlot = '1/4 MORNING SALAD' | '2/4 LUNCH' | '3/4 EVENING SNACK' | '4/4 DINNER';

export type SpiceLevel = 'Mild' | 'Medium' | 'Desi Hot';

export type DeliveryZone = 'Sushma Joynest' | 'VIP Road' | 'Aerocity' | 'Baltana';

export type MealVoteValue = 're_request' | 'okay' | 'skip';

export interface User {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  role: UserRole;
  zone: DeliveryZone;
  building: string;
  created_at: string;
}

export interface SubscriptionMember {
  label: string; // e.g., 'HIS' | 'HERS' or customer first name
  name: string;
  tier: PlanTier;
  diet: DietPreference;
  style: CuisineStyle;
}

export interface Subscription {
  id: string;
  user_id: string;
  customer_name: string;
  phone: string;
  zone: DeliveryZone;
  building: string;
  is_couple: boolean;
  couple_combo?: CoupleCombo;
  tier: PlanTier; // primary tier for single plans
  diet: DietPreference; // primary diet for single plans
  style: CuisineStyle;
  members: SubscriptionMember[]; // 1 entry for individual, 2 entries for couple bag
  billing_cycle: BillingCycle;
  monthly_value: number; // INR equivalent per 26-day month
  is_paused_tomorrow: boolean;
  pause_updated_at?: string;
  referral_code_used?: string;
  gym_partner_id?: string;
  delivered_today: boolean;
  cooler_bag_collected: boolean;
  active: boolean;
  start_date: string;
  commission_month_index: number; // 1..3 for partner commission cap
}

export interface MealMacroSet {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  weightGrams: number;
}

export interface MealVariant {
  name: string;
  egg_driven_note: string;
  macros_by_tier: Record<PlanTier, MealMacroSet>;
  raw_eggs_per_serving: number;
  raw_chicken_g_per_serving: number;
  raw_paneer_g_per_serving: number;
  raw_soya_g_per_serving: number;
  raw_dal_beans_g_per_serving: number;
}

export interface Meal {
  id: string;
  day_index: number; // 0 = Mon .. 6 = Sun
  day_label: string;
  slot_number: 1 | 2 | 3 | 4;
  slot_label: MealSlot;
  time_hint: string;
  image_url: string;
  spice_level: SpiceLevel;
  style: CuisineStyle;
  is_locked_next_week: boolean;
  variants: Record<DietPreference, MealVariant>;
}

export interface MealVote {
  id: string;
  meal_id: string;
  user_id: string;
  vote: MealVoteValue;
  created_at: string;
}

export interface PayoutRecord {
  id: string;
  month: string;
  amount: number;
  upi_id: string;
  status: 'Paid' | 'Pending';
  paid_on?: string;
}

export interface GymPartner {
  id: string;
  gym_name: string;
  owner_name: string;
  zone: DeliveryZone;
  address: string;
  partner_code: string; // e.g., MMX-ZRK
  upi_id: string;
  commission_rate: number; // 0.10
  commission_cap_months: number; // 3
  current_cap_month: number; // e.g., 2 of 3
  active_subscribers: number;
  total_earned: number;
  payouts: PayoutRecord[];
}

export interface Referral {
  id: string;
  code: string;
  type: 'gym_partner' | 'buddy';
  owner_name: string;
  gym_partner_id?: string;
  discount_intro_inr: number;
  discount_monthly_inr: number;
  reward_description: string;
  uses: number;
  active: boolean;
}

export interface DailyTally {
  date: string;
  cutoff_time: string;
  total_bags: number;
  single_bags: number;
  couple_bags: number;
  active_trays: number;
  paused_count: number;
  tier_counts: Record<PlanTier, number>;
  protein_counts: Record<DietPreference, number>;
  raw_prep: {
    eggs_to_boil: number;
    chicken_kg: number;
    paneer_kg: number;
    soya_kg: number;
    dal_beans_kg: number;
  };
}

export interface OutsideMacroLog {
  id: string;
  logged_at: string;
  dish_name: string;
  portion_estimate: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: string;
  guilt_verdict: string;
  image_preview?: string;
}

export interface MacroCalcResult {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  recommendedTier: PlanTier;
  rationale: string;
  indianDietTip: string;
}

export interface AuthProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  picture?: string;
  provider: 'google' | 'local';
  signed_in_at: string;
  accepted_privacy_version: string;
}

export interface UserPreferences {
  morning_drop_alerts: boolean;
  cutoff_7pm_reminder: boolean;
  cooler_bag_reminder: boolean;
  allergy_notes: string;
  delivery_instructions: string;
}

export type AiModelId = 'gemini-helium' | 'gemini-4-neon' | 'gemini-3.5-flash-lite';
export type AiThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export interface OwnerAiConfig {
  model: AiModelId;
  thinkingLevel: AiThinkingLevel;
  aiEnabled: boolean;
  macroCalcEnabled: boolean;
  photoLogEnabled: boolean;
  feePerMacroCalcInr: number;
  feePerPhotoLogInr: number;
  monthlyBudgetInr: number;
  macroCallsCount: number;
  photoCallsCount: number;
  totalEstimatedSpendInr: number;
}

export interface DynamicPricingConfig {
  cutMonthly: number;
  leanMonthly: number;
  bulkMonthly: number;
  cutWeekly: number;
  leanWeekly: number;
  bulkWeekly: number;
  cutIntro: number;
  leanIntro: number;
  bulkIntro: number;
  coupleCutCut: number;
  coupleCutLean: number;
  coupleLeanBulk: number;
  cutoffTime: string;
  cycleDays: number;
}

export type InventoryCategory = 'Protein' | 'Grains & Dal' | 'Oils & Spices' | 'Packaging';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  supplier: string;
  lastRestocked: string;
}

export type KitchenStation = 'Boil & Grill' | 'Tadka & Curry' | 'Salad & Packing' | 'Equipment' | 'Supply';
export type IssueSeverity = 'Low' | 'Medium' | 'High';
export type IssueStatus = 'Open' | 'In Progress' | 'Resolved';

export interface KitchenIssue {
  id: string;
  title: string;
  station: KitchenStation;
  severity: IssueSeverity;
  status: IssueStatus;
  reportedBy: string;
  notes: string;
  createdAtLabel: string;
}

export interface CookSopStep {
  id: string;
  station: string;
  timeWindow: string;
  title: string;
  detail: string;
  targetSpec: string;
  completed: boolean;
}


