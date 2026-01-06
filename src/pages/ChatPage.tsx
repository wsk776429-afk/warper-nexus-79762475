import WarperHeader from "@/components/WarperHeader";
import WarperFooter from "@/components/WarperFooter";
import ChatPanel from "@/components/ChatPanel";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Image, ArrowLeft, LogIn } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const ChatPage = () => {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <WarperHeader />
      
      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </Link>
            <h2 className="text-2xl font-bold">
              <span className="text-foreground">Warper AI – </span>
              <span className="text-primary glow-text">Multi-Agent Chat</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!loading && !user && (
              <Link to="/auth">
                <Button variant="default" size="sm" className="gap-2">
                  <LogIn className="w-4 h-4" />
                  Login
                </Button>
              </Link>
            )}
            <Link to="/image">
              <Button variant="outline" size="sm" className="gap-2">
                <Image className="w-4 h-4" />
                Image Generator
              </Button>
            </Link>
          </div>
        </div>

        <div className="h-[calc(100vh-220px)]">
          <ChatPanel />
        </div>
      </main>

      <WarperFooter />
    </div>
  );
};

export default ChatPage;
