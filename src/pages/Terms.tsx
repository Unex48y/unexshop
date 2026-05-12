import React from 'react';

export function Terms() {
  return (
    <div className="max-w-4xl mx-auto space-y-16 py-12">
      <div className="space-y-4 border-b-4 border-black pb-8">
        <h1 className="text-7xl font-black uppercase tracking-tighter leading-none">Terms of Service</h1>
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-600">Operational Guidelines v4.0</p>
      </div>

      <div className="space-y-12 bg-white border-2 border-black p-12 shadow-[16px_16px_0px_0px_rgba(0,0,0,1)]">
        <div className="bg-black text-white p-4 font-mono text-[10px] uppercase tracking-widest">
          SYSTEM_MSG: By accessing the UNEX archives, you agree to the following protocols.
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase italic">01. Acquisition Rights</h2>
          <p className="font-medium text-neutral-600 leading-relaxed">
            All orders placed through the platform are binding agreements. You represent you have the liquidity (DH) and the authority (Phone/Address) to receive the assets.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase italic">02. Pricing & Currency</h2>
          <p className="font-medium text-neutral-600 leading-relaxed">
            All prices are in Moroccan Dirhams (DH). We reserve the right to recalibrate prices based on supply chain fluctuations in the archives.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase italic">03. Property Rights</h2>
          <p className="font-medium text-neutral-600 leading-relaxed">
            Designs, brand assets, and archive imagery are property of UNEX SHOP. Unauthorized replication is a breach of service protocol.
          </p>
        </section>

        <section className="space-y-4 text-center border-t-2 border-black/10 pt-12">
          <p className="text-[10px] font-black uppercase tracking-widest">Full Protocol Acceptance Required</p>
        </section>
      </div>
    </div>
  );
}
