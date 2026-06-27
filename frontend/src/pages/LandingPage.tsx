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
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple/20 rounded-full blur-[120px]" />

      <main className="z-10 flex flex-col items-center text-center max-w-4xl mx-auto space-y-12">
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", duration: 1 }}
          className="p-4 glass-panel rounded-full mb-4 inline-block"
        >
          <Gavel className="w-12 h-12 text-[#00f3ff]" />
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-6">
            CStar Tech <span className="text-gradient">Auction</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 font-light max-w-2xl mx-auto">
            Experience the ultimate IPL-style bidding war for modern technology stacks. Build your arsenal. Win the hackathon.
          </p>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-6"
        >
          <button
            onClick={() => navigate('/login')}
            className="group relative px-8 py-4 bg-white text-black font-bold rounded-2xl overflow-hidden transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
          >
            <span className="relative z-10 flex items-center gap-2 text-lg">
              Enter Auction <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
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
                  opacity: [0, 0.4, 0.4, 0],
                }}
                transition={{ 
                  duration: 12 + Math.random() * 8,
                  repeat: Infinity,
                  delay: Item.delay,
                  ease: "linear"
                }}
                className={`absolute text-gray-500/20 ${isLeft ? 'left-8 md:left-24' : 'right-8 md:right-24'}`}
                style={{
                  top: 0
                }}
              >
                <Item.icon className="w-20 h-20 md:w-32 md:h-32" />
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
