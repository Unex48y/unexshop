import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { ProductDetails } from './pages/ProductDetails';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { AdminLogin } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { MyOrders } from './pages/MyOrders';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider } from './context/AuthProvider';
import { Wishlist } from './pages/Wishlist';
import { Privacy } from './pages/Privacy';
import { Terms } from './pages/Terms';
import { Shipping } from './pages/Shipping';
import { HIDDEN_ADMIN_PATH } from './constants';
import { AIChatAssistant } from './components/AIChatAssistant';
import { Link } from 'react-router-dom';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
              <Navbar />
              <main className="container mx-auto px-4 py-8">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/product/:id" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/my-orders" element={<MyOrders />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/shipping" element={<Shipping />} />
                  <Route path={HIDDEN_ADMIN_PATH} element={<AdminLogin />} />
                  <Route path={`${HIDDEN_ADMIN_PATH}/dashboard`} element={<AdminDashboard />} />
                </Routes>
              </main>
              <AIChatAssistant />
              <footer className="border-t border-black py-20 mt-20 bg-white">
                <div className="container mx-auto px-4">
                  <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div>
                      <h2 className="text-4xl font-black uppercase tracking-tighter">UNEX SHOP</h2>
                      <p className="text-neutral-500 mt-4 max-w-sm uppercase text-[10px] font-black tracking-widest leading-loose">Built for the urban elite. Delivered with speed. Exclusive drops only.</p>
                    </div>
                    <div className="flex flex-col md:items-end gap-4">
                      <div className="flex gap-8 uppercase text-[10px] font-black tracking-widest">
                        <Link to="/privacy" className="hover:line-through">Privacy</Link>
                        <Link to="/terms" className="hover:line-through">Terms</Link>
                        <Link to="/shipping" className="hover:line-through">Shipping</Link>
                      </div>
                      <p className="text-black/20 text-[10px] font-mono">CODE: 2024-UNEX-SHOP</p>
                    </div>
                  </div>
                </div>
              </footer>
            </div>
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </Router>
  );
}
