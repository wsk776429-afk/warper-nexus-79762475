import { Heart } from "lucide-react";

const WarperFooter = () => {
  return (
    <footer className="border-t border-border bg-card/50 backdrop-blur-xl mt-auto">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="text-sm text-muted-foreground flex items-center gap-1 justify-center md:justify-start">
              Built with <Heart className="w-4 h-4 text-destructive inline" /> by the Warper Team
            </p>
          </div>
          
          <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Founder</p>
              <p className="text-sm font-semibold text-primary glow-text">SHAIK WAHEED BABU</p>
            </div>
            <div className="hidden md:block w-px h-8 bg-border" />
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Co-Founder</p>
              <p className="text-sm font-semibold text-accent">Arjun</p>
            </div>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Warper AI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default WarperFooter;
