import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product, Category } from '../types';
import { ProductCard } from '../components/ProductCard';
import { motion, AnimatePresence } from 'motion/react';
import { Shirt, Truck, ShieldCheck, Clock, Layers, Footprints, Search, SlidersHorizontal, X } from 'lucide-react';

export function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsSnap, categoriesSnap] = await Promise.all([
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'categories'))
        ]);
        
        const productsList = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
        const categoriesList = categoriesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
        
        setProducts(productsList);
        setCategories(categoriesList);
        
        // Find max price for initial range
        const maxPrice = Math.max(...productsList.map(p => p.price), 0);
        setPriceRange([0, maxPrice || 50000]);
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPrice = p.price >= priceRange[0] && p.price <= priceRange[1];
    return matchesCategory && matchesSearch && matchesPrice;
  });

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative h-[500px] flex items-center rounded-none border border-black bg-white text-black overflow-hidden group">
        <div className="absolute top-0 right-0 w-1/3 h-full border-l border-black overflow-hidden hidden md:block">
          <img 
            src="https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&q=80&w=2000" 
            alt="Hero Fashion"
            className="w-full h-full object-cover grayscale transition-all duration-700 group-hover:grayscale-0 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="relative z-10 p-10 space-y-8 flex-1">
          <motion.h1 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-6xl md:text-8xl font-black leading-[0.8] uppercase tracking-tighter"
          >
            STREET<br/>ARCHIVES
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl max-w-sm font-medium text-neutral-600 uppercase text-[12px] font-black tracking-widest"
          >
            Exclusive drops. Premium garments. Urban culture redefined for the streets.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <a href="#shop" className="btn-brutal inline-block">
              Shop Now
            </a>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="grid sm:grid-cols-2 md:grid-cols-4 gap-0 border border-black">
        {[
          { icon: Truck, title: "Morocco Wide", desc: "Fast 24/48h delivery" },
          { icon: ShieldCheck, title: "Pay in Cash", desc: "POD available" },
          { icon: Clock, title: "Exclusive Drops", desc: "Limited Edition" },
          { icon: Layers, title: "Premium Fabric", desc: "High Grade Materials" },
        ].map((f, i) => (
          <div key={i} className={`flex flex-col p-8 space-y-4 bg-white ${i % 4 !== 3 ? 'md:border-r border-black' : ''} border-b md:border-b-0 border-black`}>
            <f.icon className="w-8 h-8 text-black" />
            <div className="space-y-1">
              <h3 className="font-black uppercase text-sm tracking-widest">{f.title}</h3>
              <p className="text-neutral-500 text-xs font-medium uppercase">{f.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Discovery Section */}
      <section id="shop" className="space-y-12">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b-2 border-black pb-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Layers className="w-6 h-6" />
                <h2 className="text-5xl font-black uppercase tracking-tighter italic">The Collection</h2>
              </div>
              <p className="text-neutral-500 font-mono text-[10px] uppercase tracking-widest leading-loose max-w-sm">
                Premium garments, exclusive accessories, and seasonal collections.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 group-focus-within:text-black transition-colors" />
                <input 
                  type="text" 
                  placeholder="SEARCH ARCHIVE..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-white border-2 border-black px-10 py-3 font-black uppercase text-[10px] tracking-widest outline-none focus:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all min-w-[250px]"
                />
              </div>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-6 py-3 font-black uppercase text-[10px] tracking-widest border-2 border-black transition-all ${showFilters ? 'bg-black text-white' : 'bg-white hover:bg-neutral-50'}`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {showFilters ? 'Apply Filters' : 'Filters'}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden space-y-8 bg-neutral-100 p-8 border-l-8 border-black"
              >
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 font-mono">Category Taxonomy</p>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => setSelectedCategory('All')}
                        className={`px-6 py-2 font-black uppercase text-[10px] tracking-widest border border-black transition-all ${selectedCategory === 'All' ? 'bg-black text-white' : 'bg-white hover:bg-neutral-50'}`}
                      >
                        All Drops
                      </button>
                      {categories.map(cat => (
                        <button 
                          key={cat.id}
                          onClick={() => setSelectedCategory(cat.name)}
                          className={`px-6 py-2 font-black uppercase text-[10px] tracking-widest border border-black transition-all ${selectedCategory === cat.name ? 'bg-black text-white' : 'bg-white hover:bg-neutral-50'}`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 font-mono">Investment Range</p>
                      <p className="text-xs font-black uppercase tracking-tight">{priceRange[0]} DH — {priceRange[1]} DH</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <input 
                        type="range"
                        min="0"
                        max={Math.max(...products.map(p => p.price), 50000)}
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                        className="flex-1 accent-black"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      const maxPrice = Math.max(...products.map(p => p.price), 50000);
                      setPriceRange([0, maxPrice]);
                    }}
                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest hover:underline"
                  >
                    <X className="w-3 h-3" /> Reset Parameters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {loading ? (
          <div className="flex justify-center py-40">
            <div className="bg-black text-white p-8 animate-pulse font-black uppercase tracking-[0.5em] text-xs">
              Curating Dispatch...
            </div>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0 border border-black overflow-hidden bg-black">
            {filteredProducts.map((product) => (
              <div key={product.id} className="bg-white border-r border-b border-black">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-40 bg-white border border-black flex flex-col items-center gap-6">
            <Shirt className="w-12 h-12 text-neutral-200" />
            <div className="space-y-2">
              <p className="text-neutral-400 font-black uppercase text-2xl tracking-tighter">Zero matches detected</p>
              <p className="text-neutral-300 font-bold uppercase text-[10px] tracking-widest">Adjust filters to re-scan the archive</p>
            </div>
            <button 
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                const maxPrice = Math.max(...products.map(p => p.price), 50000);
                setPriceRange([0, maxPrice]);
              }}
              className="btn-brutal text-xs"
            >
              Reset Search
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
