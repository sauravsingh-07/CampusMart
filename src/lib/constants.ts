export const CATEGORIES = [
  'Books',
  'Electronics',
  'Hostel Essentials',
  'Notes & Study Material',
  'Sports',
  'Other',
] as const;

export const CONDITIONS = [
  'New',
  'Like New',
  'Good',
  'Used',
  'Heavily Used',
] as const;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
] as const;

export const ALLOWED_EMAIL_DOMAINS = [
  'sru.edu.in',
  'edu',
  'ac.in',
  'gmail.com', // agar testing ke liye normal gmail bhi allow karna ho
];

export const MAX_IMAGES = 5;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export const STORAGE_BUCKET = 'listing-images';
export const AVATAR_BUCKET = 'avatars';

// Domains that are NOT allowed (personal email providers)
export const BLOCKED_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'aol.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'mail.com',
  'gmx.com',
];
