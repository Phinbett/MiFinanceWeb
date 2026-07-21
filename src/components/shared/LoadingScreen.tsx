export function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
      <div className="flex flex-col items-center gap-4">
        {/* Using the SVG image instead of the "M" letter */}
        <div className="w-12 h-12 rounded-2xl bg-[var(--primary)] flex items-center justify-center p-2">
          <img 
            src="/jump.svg" 
            alt="Loading" 
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce"></div>
          <div className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}