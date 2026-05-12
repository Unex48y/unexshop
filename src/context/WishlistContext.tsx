import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthProvider';

interface WishlistContextType {
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setWishlist([]);
      return;
    }

    const q = query(
      collection(db, 'wishlists'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setWishlist(snapshot.docs.map(d => (d.data() as any).productId));
    });

    return () => unsubscribe();
  }, [user]);

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      // Potentially show a login prompt or redirect
      return;
    }

    const q = query(
      collection(db, 'wishlists'),
      where('userId', '==', user.uid),
      where('productId', '==', productId)
    );

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      // Remove from wishlist
      const docId = snapshot.docs[0].id;
      await deleteDoc(doc(db, 'wishlists', docId));
    } else {
      // Add to wishlist
      await addDoc(collection(db, 'wishlists'), {
        userId: user.uid,
        productId,
        addedAt: serverTimestamp()
      });
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
