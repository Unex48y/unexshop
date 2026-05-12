import React from 'react';
import { Truck, Clock, Package, MapPin } from 'lucide-react';

export function Shipping() {
  return (
    <div className="max-w-4xl mx-auto space-y-16 py-12">
      <div className="space-y-4 border-b-4 border-black pb-8">
        <h1 className="text-7xl font-black uppercase tracking-tighter leading-none">Shipping Logistics</h1>
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-600">Dispatch Network: active</p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="space-y-8">
          <div className="flex gap-6 items-start">
            <div className="bg-black text-white p-4 shadow-[4px_4px_0px_0px_rgba(79,70,229,1)] flex-shrink-0">
              <Clock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="font-black uppercase italic text-xl">Rapid Sync</h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-medium">Orders are processed within 24 hours. Delivery across Morocco takes 24 to 48 hours depending on your sector.</p>
            </div>
          </div>

          <div className="flex gap-6 items-start">
            <div className="bg-black text-white p-4 shadow-[4px_4px_0px_0px_rgba(79,70,229,1)] flex-shrink-0">
              <MapPin className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="font-black uppercase italic text-xl">Nationwide Coverage</h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-medium">From Tangier to Lagouira. Our couriers navigate every archive route in the Kingdom.</p>
            </div>
          </div>
        </div>

        <div className="bg-indigo-600 text-white p-12 border-4 border-black shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-center space-y-6">
          <Package className="w-16 h-16" />
          <h2 className="text-4xl font-black uppercase tracking-tighter italic">COD Protocol</h2>
          <p className="font-bold uppercase text-xs tracking-widest leading-loose">We operate primarily via Cash on Delivery. Inspect your asset upon arrival. Pay only when the sync is complete.</p>
          <div className="pt-6 border-t border-white/20">
            <p className="text-[10px] font-black uppercase tracking-[0.3em]">Operational Security Level 10</p>
          </div>
        </div>
      </div>

      <div className="bg-white border-2 border-black p-12">
        <h2 className="text-2xl font-black uppercase italic mb-8">Exchange Protocol</h2>
        <p className="font-medium text-neutral-600 leading-relaxed mb-6">
          If the asset is defective or sizing is misaligned with your frame, you have 7 days to initiate an exchange cycle. Items must be in original condition with all tags intact.
        </p>
        <div className="bg-neutral-100 p-6 border-l-4 border-indigo-600">
          <p className="text-xs font-black uppercase tracking-widest text-neutral-500">Note: Return shipping is handled by our courier network at a fixed rate of 25 DH.</p>
        </div>
      </div>
    </div>
  );
}
