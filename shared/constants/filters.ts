export const PLATFORMS = [
  'Android',
  'iOS',
  'Web',
  'CTV / Smart TV',
] as const;

export const MEDIA_TYPES = ['Display', 'Video'] as const;

export const ENVIRONMENTS = ['App', 'OTT', 'CTV', 'Web/mWeb'] as const;

export const GEOGRAPHIES = [
  'National',
  'Top 8 metros',
  'Maharashtra',
  'Delhi NCR',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'West Bengal',
  'Gujarat',
  'Uttar Pradesh',
  'Rajasthan',
  'Kerala',
  'Punjab',
] as const;

export const CONTENT_CATEGORIES = [
  'Sports',
  'News',
  'Kids',
  'Entertainment',
  'Music',
  'Regional',
  'Finance',
  'Lifestyle',
  'Gaming',
  'Education',
  'Shopping',
  'Utilities',
] as const;

export const LANGUAGES = [
  'Hindi',
  'English',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Punjabi',
  'Odia',
] as const;

export const AFFINITY_SEGMENTS = [
  'Cricket fans',
  'Movie buffs',
  'Auto intenders',
  'Young parents',
  'Young professionals',
  'Gaming enthusiasts',
  'News readers',
  'Finance & investors',
  'Students & exam prep',
  'Regional drama viewers',
  'Cord-cutters & smart TV households',
] as const;

export const GENDER_OPTIONS = ['Male', 'Female', 'Unknown'] as const;

export const AGE_BANDS = ['18–24', '25–34', '35–44', '45–54', '55+'] as const;

export const HOUSEHOLD_INCOME_BANDS = [
  { key: 'premium', label: 'Premium', range: '₹1,00,000+' },
  { key: 'upperMiddle', label: 'Upper-Middle', range: '₹60,000–99,999' },
  { key: 'middle', label: 'Middle', range: '₹30,000–59,999' },
  { key: 'lowerMiddle', label: 'Lower-Middle', range: '₹15,000–29,999' },
  { key: 'value', label: 'Value', range: 'Under ₹15,000' },
] as const;

export const TOP_8_METROS = [
  { key: 'mumbai', label: 'Mumbai', color: '#2563EB' },
  { key: 'delhiNcr', label: 'Delhi NCR', color: '#EA580C' },
  { key: 'bengaluru', label: 'Bengaluru', color: '#16A34A' },
  { key: 'hyderabad', label: 'Hyderabad', color: '#4F46E5' },
  { key: 'chennai', label: 'Chennai', color: '#DC2626' },
  { key: 'pune', label: 'Pune', color: '#0D9488' },
  { key: 'kolkata', label: 'Kolkata', color: '#7C3AED' },
  { key: 'ahmedabad', label: 'Ahmedabad', color: '#D97706' },
] as const;

export const TEST_BRIEF_TEXT =
  'Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM.';

