import { motion } from 'framer-motion';
import { Gavel, ArrowRight, Code, Cpu, Database, Cloud } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const floatingIcons = [
  { icon: Code, delay: 0 },
  { icon: Cpu, delay: 0.2 },
  { icon: Database, delay: 0.4 },
  { icon: Cloud, delay: 0.6 },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center p-6">
      {/* Background decorations */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#22D3EE]/5 rounded-full blur-[150px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#A78BFA]/5 rounded-full blur-[150px]" />

      <main className="z-10 flex flex-col items-center text-center max-w-3xl mx-auto space-y-10">
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", duration: 1 }}
          className="p-3 bg-[#1A1D24] border border-[#2A2F3A] rounded-xl mb-2 inline-block"
        >
          <Gavel className="w-10 h-10 text-[#22D3EE]" />
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-4">
            CStar Tech <span className="text-[#22D3EE]">Auction</span>
          </h1>
          <p className="text-base md:text-lg text-[#A3AAB8] font-normal max-w-xl mx-auto leading-relaxed">
            Experience the ultimate IPL-style bidding war for modern technology stacks. Build your arsenal. Win the hackathon.
          </p>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <button
            onClick={() => navigate('/login')}
            className="group relative px-6 py-3 bg-[#22D3EE] text-[#111318] font-semibold rounded-lg overflow-hidden transition-all hover:bg-[#06B6D4] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <span className="relative z-10 flex items-center gap-2 text-sm">
              Enter Auction <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        </motion.div>

        <div className="absolute inset-0 pointer-events-none w-screen h-screen">
          {floatingIcons.map((Item, idx) => {
            const isLeft = idx % 2 === 0;
            return (
              <motion.div
                key={idx}
                initial={{ y: "100vh", opacity: 0 }}
                animate={{ 
                  y: ["100vh", "-20vh"], 
                  opacity: [0, 0.15, 0.15, 0],
                }}
                transition={{ 
                  duration: 12 + Math.random() * 8,
                  repeat: Infinity,
                  delay: Item.delay,
                  ease: "linear"
                }}
                className={`absolute text-[#A3AAB8]/10 ${isLeft ? 'left-8 md:left-24' : 'right-8 md:right-24'}`}
                style={{
                  top: 0
                }}
              >
                <Item.icon className="w-16 h-16 md:w-24 md:h-24" />
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
