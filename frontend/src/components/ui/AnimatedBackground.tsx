export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
      <div className="absolute inset-0 bg-gradient-to-br from-warm-950 via-warm-900 to-[#1a1614]" />
      <div className="absolute top-[15%] left-[20%] w-[400px] h-[400px] rounded-full bg-primary-dark/10 blur-[120px] animate-pulse-soft" />
      <div className="absolute bottom-[10%] right-[15%] w-[350px] h-[350px] rounded-full bg-blue-500/8 blur-[100px] animate-float" />
      <div className="absolute top-[50%] right-[30%] w-[250px] h-[250px] rounded-full bg-emerald-500/5 blur-[80px] animate-float-delayed" />
    </div>
  )
}




