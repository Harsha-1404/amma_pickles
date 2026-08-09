"use client";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-zinc-200 rounded-3xl bg-zinc-50/50"
    >
      <div className="w-16 h-16 bg-white border border-zinc-200 shadow-sm rounded-2xl flex items-center justify-center text-zinc-400 mb-5">
        <Icon strokeWidth={1.5} size={32} />
      </div>
      <h3 className="text-xl font-bold text-zinc-900 tracking-tight mb-2">{title}</h3>
      <p className="text-zinc-500 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-2.5 bg-zinc-900 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors active:scale-95 shadow-sm"
        >
          {action.label}
        </button>
      )}
    </motion.div>
  );
}
