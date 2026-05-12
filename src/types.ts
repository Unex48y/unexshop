export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrls?: string[];
  imageUrl?: string; // Legacy support
  category: string;
  stock: number;
  sizes?: string[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface CartItem extends Product {
  quantity: number;
  selectedSize?: string;
}

export interface Order {
  id?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  customerCity?: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    selectedSize?: string | null;
  }[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  statusHistory?: {
    status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
    updatedAt: any; // Firestore Timestamp
  }[];
  createdAt: any; // Firestore Timestamp
}

export interface WishlistItem {
  productId: string;
  userId: string;
  addedAt: any;
}

export interface Review {
  id?: string;
  productId: string;
  userId?: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface Coupon {
  id?: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minSpend?: number;
  active: boolean;
  expiryDate?: any;
}
