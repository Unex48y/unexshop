import { Link } from 'react-router-dom';
import { ShoppingBag, User, Store, LogOut, Package, ShieldCheck, LayoutDashboard, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthProvider';
import { HIDDEN_ADMIN_PATH } from '../constants';

export function Navbar() {
  const { totalItems } = useCart();
  const { wishlist } = useWishlist();
  const { user, isAdmin, login, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-black">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="text-3xl font-black tracking-tighter uppercase text-black">
          UNEX SHOP
        </Link>

        <div className="flex items-center gap-8 font-bold text-xs uppercase tracking-widest">
          <Link to="/" className="hover:underline decoration-2 underline-offset-4 transition-all">
            New Drops
          </Link>
          
          <Link to="/my-orders" className="hover:underline decoration-2 underline-offset-4 transition-all flex items-center gap-2">
            <Package className="w-4 h-4" />
            My Orders
          </Link>

          {isAdmin && (
            <Link to={HIDDEN_ADMIN_PATH} className="hover:line-through flex items-center gap-2 text-indigo-600">
              <LayoutDashboard className="w-4 h-4" />
              Admin
            </Link>
          )}

          <Link to="/wishlist" className="relative flex items-center gap-2 hover:line-through">
            <Heart className="w-4 h-4" />
            Vault
            {wishlist.length > 0 && (
              <span className="font-mono bg-indigo-600 text-white px-1.5 py-0.5 text-[8px]">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link to="/cart" className="relative flex items-center gap-2 hover:line-through">
            Bag
            <span className="font-mono bg-black text-white px-2 py-0.5 text-[10px]">
              {totalItems}
            </span>
          </Link>

          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 p-2 border border-black">
                {isAdmin ? <ShieldCheck className="w-4 h-4 text-indigo-600" /> : <User className="w-4 h-4" />}
                <span className="hidden md:inline text-[10px] truncate max-w-[80px] font-black">{isAdmin ? 'ADMIN' : user.email}</span>
              </div>
              <button 
                onClick={logout}
                className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={login}
              className="px-6 py-2 border-2 border-black font-black uppercase text-[10px] tracking-widest hover:bg-black hover:text-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-none translate-x-[-2px] translate-y-[-2px]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
