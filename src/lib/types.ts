export type College = {
  id: string;
  college_name: string;
  email_domain: string;
  is_active: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  college_id: string | null;
  college_name: string;
  avatar_url: string | null;
  is_admin: boolean;
  created_at: string;
};

export type ListingStatus = 'active' | 'sold' | 'draft';

export type Listing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  location: string;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  // joined fields
  seller?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'college_name' | 'created_at'>;
  images?: ListingImage[];
};

export type ListingImage = {
  id: string;
  listing_id: string;
  image_url: string;
  display_order: number;
  created_at: string;
};

export type Conversation = {
  id: string;
  buyer_id: string;
  seller_id: string;
  listing_id: string;
  created_at: string;
  updated_at: string;
  // joined fields
  buyer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'college_name'>;
  seller?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'college_name' | 'created_at'>;
  listing?: Pick<Listing, 'id' | 'title' | 'price' | 'status'> & {
    images?: ListingImage[];
  };
  messages?: Message[];
  lastMessage?: Message;
  unreadCount?: number;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  message: string;
  created_at: string;
  read_at: string | null;
};

export type AuthUser = {
  id: string;
  email: string;
};
