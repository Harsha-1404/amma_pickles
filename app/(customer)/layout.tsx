import CustomerHeader from "@/components/CustomerHeader";
import ClientAnimatePresence from "@/components/ClientAnimatePresence";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F2F1E8] text-zinc-900 font-sans relative pb-24">
      <CustomerHeader />
      <main className="flex flex-col min-h-[calc(100vh-80px)]">
        <ClientAnimatePresence>
          {children}
        </ClientAnimatePresence>
      </main>
    </div>
  );
}
