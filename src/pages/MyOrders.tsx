import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthProvider';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { Order } from '../types';
import { Package, Truck, CheckCircle2, Clock, Inbox } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

export function MyOrders() {
  const { user, login, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'orders'),
      where('customerEmail', '==', user.email),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  if (authLoading) return <div className="py-20 text-center">AUTHENTICATING...</div>;

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-8 text-center max-w-xl mx-auto border border-black bg-white p-12 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
        <div className="bg-black p-6 border-2 border-black">
          <Inbox className="w-16 h-16 text-white" />
        </div>
        <div className="space-y-6">
          <h2 className="text-6xl font-black uppercase tracking-tighter">RESTRICTED</h2>
          <p className="text-neutral-500 font-medium text-lg leading-relaxed uppercase">
            Sign in to access your order history and tracking.
          </p>
        </div>
        <button onClick={login} className="btn-brutal w-full text-xl uppercase">
          Sign In with Google
        </button>
      </div>
    );
  }

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'delivered': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'shipped': return <Truck className="w-5 h-5 text-blue-500" />;
      case 'pending': return <Clock className="w-5 h-5 text-amber-500" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-12 pb-20">
      <div className="flex justify-between items-end">
        <h1 className="text-7xl font-black tracking-tighter uppercase leading-none">Archives</h1>
        <p className="text-neutral-400 font-mono text-xs uppercase tracking-widest">{user.email}</p>
      </div>

      <div className="grid gap-0 border border-black divide-y divide-black bg-white">
        {loading ? (
          <div className="p-20 text-center font-black uppercase text-neutral-300">Searching Registry...</div>
        ) : orders.length === 0 ? (
          <div className="p-20 text-center space-y-6">
            <p className="text-neutral-300 font-black uppercase text-xl">No orders found in archives</p>
            <Link to="/" className="btn-brutal inline-block">Explore Drops</Link>
          </div>
        ) : (
          orders.map(order => (
            <motion.div 
              key={order.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-12 space-y-10 group hover:bg-neutral-50 transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-6">
                    <h3 className="text-2xl font-black uppercase tabular-nums tracking-tighter">ORDER #{order.id?.slice(-8).toUpperCase()}</h3>
                    <span className="flex items-center gap-2 px-3 py-1 font-black text-[10px] uppercase tracking-widest border border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      {getStatusIcon(order.status)}
                      {order.status}
                    </span>
                  </div>
                  <p className="text-neutral-400 font-bold uppercase text-[10px] tracking-widest">
                    PLACED ON {order.createdAt?.toDate?.()?.toLocaleDateString()} AT {order.createdAt?.toDate?.()?.toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Total Net</p>
                  <p className="text-5xl font-black tracking-tighter">{order.totalAmount} DH</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-12 pt-10 border-t border-black/5">
                <div className="space-y-6">
                  <p className="text-[10px] font-black tracking-[0.3em] uppercase text-neutral-400">Bill of Lading</p>
                  <div className="space-y-2">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between items-center bg-white p-4 border border-black/10">
                        <span className="font-black uppercase text-xs tracking-tight">{item.quantity}× {item.productName}</span>
                        <span className="font-black tabular-nums">{item.price * item.quantity} DH</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-neutral-100 p-8 border border-black flex flex-col justify-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-4">Shipping Destination</p>
                  <p className="font-black uppercase text-lg">{order.customerName}</p>
                  <p className="font-medium text-neutral-600 italic mt-1">{order.customerAddress}, {order.customerCity}</p>
                  <p className="font-black mt-4 tabular-nums">{order.customerPhone}</p>
                </div>
              </div>
            </motion.div>
          )
        ))}
      </div>
    </div>
  );
}
